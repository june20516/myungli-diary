package httpapi

import (
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/getkin/kin-openapi/openapi3"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
)

// Routes는 RegisterAPI가 계약 라우트를 감쌀 때 쓰는 계약과 middleware입니다.
type Routes struct {
	// Spec은 계약 문서입니다. 라우트의 operationId와 security 요구를 여기서 찾습니다.
	Spec *openapi3.T
	// Validate는 요청을 계약으로 검증하는 middleware입니다(ValidateRequests의 결과).
	Validate func(http.Handler) http.Handler
	// Authenticate는 security 요구에 bearerAuth가 있는 라우트만 감쌉니다(보통 BearerAuth의 결과).
	Authenticate func(op Operation, next http.Handler) http.Handler
	// AppCheck는 security 요구에 appCheck가 있는 라우트만 감쌉니다(보통 RequireAppCheck의 결과).
	// nil이면 appCheck 라우트는 검증할 수 없으므로 503 service.unavailable로 답합니다.
	AppCheck func(op Operation, next http.Handler) http.Handler
	// AuthenticateBuyer는 security 요구에 buyerAuth가 있는 라우트만 감쌉니다.
	// nil이면 구매자를 확인할 수 없으므로 503 service.unavailable로 답합니다.
	AuthenticateBuyer func(op Operation, next http.Handler) http.Handler
	// Idempotency는 Idempotency-Key를 다루는 operation을 감쌉니다(보통 Idempotency의 결과). nil이면 멱등 처리가 없습니다.
	// 인증 뒤, 계약 검증 뒤에 끼므로 계정을 알고, 검증에 실패한 요청은 멱등 표를 건드리지 않습니다.
	Idempotency func(op Operation, next http.Handler) http.Handler
	// RateLimit은 IP별 요청 한도를 두는 operation을 감쌉니다(보통 RateLimit의 결과). nil이면 한도가 없습니다.
	// App Check 바로 안쪽(인증·계약 검증 바깥)이라 App Check를 통과하지 못한 요청은 한도를 쓰지 않습니다.
	RateLimit func(op Operation, next http.Handler) http.Handler
}

// RegisterAPI는 계약의 모든 operation을 mux에 등록합니다.
// bearer 라우트는 Authenticate(op, Validate(Idempotency(op, handler))), appCheck 라우트는 AppCheck(op, Validate(Idempotency(op, handler))),
// 그 밖의 라우트는 Validate(Idempotency(op, handler))로 감쌉니다(Idempotency가 nil이면 그 층은 없습니다).
// RateLimit이 있으면 이들 바깥에 한 겹 더하되 App Check보다는 안쪽입니다: AppCheck → RateLimit → Authenticate → Validate → ...
// 인증과 App Check이 검증보다 바깥이라 토큰 없는 요청은 본문이 틀려도 400이 아니라 401을 받습니다.
// 라우트가 mux에 직접 등록되므로 접근 로그의 route와 404·405 problem은 다른 라우트와 같게 동작합니다.
//
// impl이 계약 밖 정적 경로(App Link 안내 페이지 GET /auth/apple, GET /.well-known/assetlinks.json)를 내주면
// (*API가 그렇습니다) 인증·계약 검증 없이 mux에 직접 등록합니다. 요청 로그 등 NewHandler의 middleware는 그대로 거칩니다.
//
// 생성 코드가 등록하는 pattern(예 "GET /v1/me")이 routes.Spec에 없거나 routes의 필드가 비어 있으면
// 시작 시점의 조립 버그이므로 panic합니다.
func RegisterAPI(mux *http.ServeMux, impl gen.StrictServerInterface, deps Deps, routes Routes) {
	if routes.Spec == nil || routes.Validate == nil || routes.Authenticate == nil {
		panic("httpapi.RegisterAPI: Routes의 Spec·Validate·Authenticate가 모두 있어야 합니다")
	}
	// webhook·AdMob SSV 핸들러는 Authorization과 원본 쿼리를 직접 읽습니다(P7-10).
	middlewares := []gen.StrictMiddlewareFunc{withRawRequest(operationRevenuecatWebhook, operationAdmobRewardCallback)}
	strict := gen.NewStrictHandlerWithOptions(impl, middlewares, gen.StrictHTTPServerOptions{
		// 검증을 통과한 본문이 생성 타입으로 디코드되지 않는 예외 경로입니다. 날짜·시각 형식은 검증 단계(validate.go의
		// format validator)가 먼저 잡으므로 정상 요청에서는 닿지 않습니다.
		RequestErrorHandlerFunc: func(w http.ResponseWriter, r *http.Request, _ error) {
			problem.Write(w, r, problem.RequestInvalid.Problem("Request does not match the contract"))
		},
		ResponseErrorHandlerFunc: func(w http.ResponseWriter, r *http.Request, err error) {
			writeHandlerError(deps, w, r, err)
		},
	})
	gen.HandlerWithOptions(strict, gen.StdHTTPServerOptions{
		BaseRouter:       contractMux{mux: mux, routes: routes, logger: deps.Logger},
		ErrorHandlerFunc: writeParameterError,
	})
	if router, ok := impl.(staticRouter); ok {
		for _, route := range router.staticRoutes(routes.Authenticate) {
			mux.Handle(route.pattern, route.handler)
		}
	}
}

// contractMux는 생성 코드가 등록하는 라우트마다 계약의 operation을 찾아 인증·검증 middleware를 감싸 mux에 등록합니다.
type contractMux struct {
	mux    *http.ServeMux
	routes Routes
	logger *slog.Logger
}

func (c contractMux) HandleFunc(pattern string, handler func(http.ResponseWriter, *http.Request)) {
	op := operationFor(c.routes.Spec, pattern)
	var wrapped http.Handler = http.HandlerFunc(handler)
	if c.routes.Idempotency != nil {
		wrapped = c.routes.Idempotency(op, wrapped)
	}
	wrapped = c.routes.Validate(wrapped)
	if op.Bearer {
		wrapped = c.routes.Authenticate(op, wrapped)
	}
	if op.Buyer {
		authenticateBuyer := c.routes.AuthenticateBuyer
		if authenticateBuyer == nil {
			authenticateBuyer = buyerAuthUnconfigured
		}
		wrapped = authenticateBuyer(op, wrapped)
	}
	if c.routes.RateLimit != nil {
		wrapped = c.routes.RateLimit(op, wrapped)
	}
	if op.AppCheck {
		appCheck := c.routes.AppCheck
		if appCheck == nil {
			appCheck = appCheckUnconfigured(c.logger)
		}
		wrapped = appCheck(op, wrapped)
	}
	c.mux.Handle(pattern, wrapped)
}

func (c contractMux) ServeHTTP(w http.ResponseWriter, r *http.Request) { c.mux.ServeHTTP(w, r) }

// 원본 요청 값(RawRequest)을 읽는 operation의 계약 표기 operationId입니다.
const (
	operationRevenuecatWebhook   = "revenuecatWebhook"
	operationAdmobRewardCallback = "admobRewardCallback"
)

// securitySchemeBearer는 계약의 bearer 인증 security scheme 이름입니다.
const securitySchemeBearer = "bearerAuth"

// securitySchemeAppCheck는 계약의 App Check security scheme 이름입니다.
const securitySchemeAppCheck = "appCheck"

// securitySchemeBuyer는 계약의 콘텐츠 구매자 인증 security scheme 이름입니다.
const securitySchemeBuyer = "buyerAuth"

// buyerAuthUnconfigured는 구매자 인증이 조립되지 않은 환경에서 구매자 라우트를 503으로 닫습니다.
func buyerAuthUnconfigured(_ Operation, _ http.Handler) http.Handler {
	return http.HandlerFunc(writeServiceUnavailable)
}

// operationFor는 생성 코드의 ServeMux pattern("METHOD /path")에 맞는 계약 operation을 찾습니다.
// 생성 코드의 path는 계약의 path 템플릿({date} 등)을 그대로 쓰므로 문자열로 맞춥니다. 없으면 panic합니다.
// operation에 security가 없으면 문서 전체의 security를 따릅니다(OpenAPI 규칙). security: []는 공개 라우트입니다.
func operationFor(spec *openapi3.T, pattern string) Operation {
	method, path, found := strings.Cut(pattern, " ")
	var operation *openapi3.Operation
	if found && spec.Paths != nil {
		if item := spec.Paths.Value(path); item != nil {
			operation = item.GetOperation(method)
		}
	}
	if operation == nil {
		panic(fmt.Sprintf("httpapi.RegisterAPI: 계약에 없는 라우트 %q", pattern))
	}

	requirements := spec.Security
	if operation.Security != nil {
		requirements = *operation.Security
	}
	// security 대안(OR)은 지원하지 않습니다. Operation은 scheme 하나가 필수라고 가정하고 라우트를 감싸므로,
	// 서로 다른 scheme을 대안으로 두면 어느 쪽만 있어도 통과해야 하는 요청을 막게 됩니다. 조립 버그로 보고 panic합니다.
	if hasSecurityAlternatives(requirements) {
		panic(fmt.Sprintf("httpapi.RegisterAPI: 라우트 %q의 security 대안(OR)은 지원하지 않습니다", pattern))
	}
	op := Operation{ID: contractOperationID(operation.OperationID)}
	for _, requirement := range requirements {
		for scheme := range requirement {
			switch scheme {
			case securitySchemeBearer:
				op.Bearer = true
			case securitySchemeAppCheck:
				op.AppCheck = true
			case securitySchemeBuyer:
				op.Buyer = true
			default:
				// 모르는 scheme을 건너뛰면 인증이 필요한 라우트가 공개로 등록됩니다.
				panic(fmt.Sprintf("httpapi.RegisterAPI: 라우트 %q의 security scheme %q를 모릅니다", pattern, scheme))
			}
		}
	}
	return op
}

// hasSecurityAlternatives는 requirement가 둘 이상이고 서로 다른 scheme을 요구하는지 판별합니다.
// 빈 requirement(`{}`, 선택적 인증)도 하나의 대안으로 셉니다(`[{}, {bearerAuth}]`).
func hasSecurityAlternatives(requirements openapi3.SecurityRequirements) bool {
	if len(requirements) < 2 {
		return false
	}
	schemes := map[string]bool{}
	for _, requirement := range requirements {
		if len(requirement) == 0 {
			schemes[""] = true
		}
		for name := range requirement {
			schemes[name] = true
		}
	}
	return len(schemes) > 1
}

// contractOperationID는 operationId를 계약의 표기(lowerCamelCase, 예 "getMe")로 맞춥니다.
// gen.GetSpec의 내장 spec은 oapi-codegen이 operationId를 Go 이름(예 "GetMe")으로 바꿔 둔 사본이라
// 첫 글자만 소문자로 되돌립니다. 계약의 operationId 목록은 api/contract_test.go가 고정합니다.
func contractOperationID(id string) string {
	first, size := utf8.DecodeRuneInString(id)
	if first == utf8.RuneError {
		return id
	}
	return string(unicode.ToLower(first)) + id[size:]
}

// writeParameterError는 생성 코드가 parameter를 Go 타입으로 바꾸지 못한 경우를 400 request.invalid로 씁니다.
// 날짜 형식은 검증 단계가 먼저 format 위반으로 잡으므로, 이 경로는 검증을 통과한 값이 생성 타입으로
// 바뀌지 않는 예외 상황에서만 닿습니다.
func writeParameterError(w http.ResponseWriter, r *http.Request, err error) {
	p := problem.RequestInvalid.Problem("Request does not match the contract")
	if fieldError, ok := parameterFieldError(err); ok {
		p.Errors = []problem.FieldError{fieldError}
	}
	problem.Write(w, r, p)
}

// parameterFieldError는 생성 코드의 parameter 오류에서 parameter 이름과 오류 코드를 꺼냅니다.
func parameterFieldError(err error) (problem.FieldError, bool) {
	var (
		requiredParam  *gen.RequiredParamError
		requiredHeader *gen.RequiredHeaderError
		invalidFormat  *gen.InvalidParamFormatError
		unmarshaling   *gen.UnmarshalingParamError
		tooManyValues  *gen.TooManyValuesForParamError
		cookie         *gen.UnescapedCookieParamError
	)
	switch {
	case errors.As(err, &requiredParam):
		return problem.FieldError{Field: requiredParam.ParamName, Code: "required"}, true
	case errors.As(err, &requiredHeader):
		return problem.FieldError{Field: requiredHeader.ParamName, Code: "required"}, true
	case errors.As(err, &invalidFormat):
		return problem.FieldError{Field: invalidFormat.ParamName, Code: "type"}, true
	case errors.As(err, &unmarshaling):
		return problem.FieldError{Field: unmarshaling.ParamName, Code: "type"}, true
	case errors.As(err, &tooManyValues):
		return problem.FieldError{Field: tooManyValues.ParamName, Code: "invalid"}, true
	case errors.As(err, &cookie):
		return problem.FieldError{Field: cookie.ParamName, Code: "invalid"}, true
	default:
		return problem.FieldError{}, false
	}
}
