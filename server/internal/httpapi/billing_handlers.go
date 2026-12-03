package httpapi

import (
	"context"
	"errors"
	"fmt"

	"github.com/june20516/myungli-diary/server/internal/billing"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
)

// GetEntitlements는 광고 제거권과 근거 열람 권한의 현재 상태를 돌려줍니다.
// 권한 판정(Entitlements)이 없으면 503 service.unavailable입니다.
func (a *API) GetEntitlements(ctx context.Context, _ gen.GetEntitlementsRequestObject) (gen.GetEntitlementsResponseObject, error) {
	id, _, ok := AccountFrom(ctx)
	if !ok {
		return nil, errNoAccount
	}
	if a.Entitlements == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	status, err := a.Entitlements.Status(ctx, id)
	if err != nil {
		return nil, err
	}
	return gen.GetEntitlements200JSONResponse(toEntitlements(status)), nil
}

// toEntitlements는 판정 결과를 계약 Entitlements로 바꿉니다.
// 유효하지 않은 권한은 expiresAt·source 없이 active false만 담습니다(Status가 그런 상태를 돌려줍니다).
func toEntitlements(s billing.Status) gen.Entitlements {
	out := gen.Entitlements{AdFree: gen.AdFree{Active: s.AdFree.Active}, Insight: gen.Insight{Active: s.Insight.Active}}
	if s.AdFree.Active {
		out.AdFree.ExpiresAt = s.AdFree.ExpiresAt
	}
	if s.Insight.Active {
		out.Insight.ExpiresAt = s.Insight.ExpiresAt
		source := contractSource(s)
		out.Insight.Source = &source
	}
	return out
}

// contractSource는 근거 열람 권한의 출처를 계약 enum으로 바꿉니다.
// staging 테스트 광고 제거 기간(test_grant)은 계약 밖이라 같은 권한인 ad_free_pass로 보냅니다(S125).
// 운영자 부여(operator)도 계약 밖이라, 광고 제거가 켜져 있으면 ad_free_pass, 근거 열람만 있으면 rewarded_ad로 보냅니다(#1321).
// 실제 출처는 DB에만 남습니다.
func contractSource(s billing.Status) gen.InsightSource {
	switch s.Insight.Source {
	case billing.SourceTestGrant:
		return gen.AdFreePass
	case billing.SourceOperator:
		if s.AdFree.Active {
			return gen.AdFreePass
		}
		return gen.RewardedAd
	default:
		return gen.InsightSource(s.Insight.Source)
	}
}

// ListPurchases는 계정이 주인인 구매를 최근 구매 먼저 돌려줍니다(S109).
// 구매 장부 조회(Ledger)가 없으면 503 service.unavailable입니다.
func (a *API) ListPurchases(ctx context.Context, _ gen.ListPurchasesRequestObject) (gen.ListPurchasesResponseObject, error) {
	id, _, ok := AccountFrom(ctx)
	if !ok {
		return nil, errNoAccount
	}
	if a.Ledger == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	purchases, err := a.Ledger.Purchases(ctx, id)
	if err != nil {
		return nil, err
	}
	items := make([]gen.Purchase, 0, len(purchases))
	for _, p := range purchases {
		item := gen.Purchase{ProductId: p.ProductID, PurchasedAt: p.PurchasedAt, Status: gen.PurchaseStatus(p.Status)}
		if p.Period != nil {
			item.Period = &gen.PurchasePeriod{StartsAt: p.Period.StartsAt, EndsAt: p.Period.EndsAt}
		}
		items = append(items, item)
	}
	return gen.ListPurchases200JSONResponse{Items: items}, nil
}

// RestorePurchases는 RevenueCat 구매 목록으로 광고 제거권을 다시 계산하고 권한 상태를 돌려줍니다.
// 결제 설정이 없거나(Purchases가 비어 있음, P7-16) RevenueCat 장애면 503 billing.provider_unavailable입니다. 그 밖의 오류는 500입니다.
func (a *API) RestorePurchases(ctx context.Context, _ gen.RestorePurchasesRequestObject) (gen.RestorePurchasesResponseObject, error) {
	id, _, ok := AccountFrom(ctx)
	if !ok {
		return nil, errNoAccount
	}
	if a.Purchases == nil {
		return nil, newError(problem.BillingUnavailable, "Billing provider unavailable")
	}
	status, err := a.Purchases.Restore(ctx, id)
	if errors.Is(err, billing.ErrProviderUnavailable) {
		a.Logger.WarnContext(ctx, "구매 복원: RevenueCat 장애", "accountId", id, "error", err.Error())
		return nil, newError(problem.BillingUnavailable, "Billing provider unavailable")
	}
	if err != nil {
		return nil, err
	}
	return gen.RestorePurchases200JSONResponse(toEntitlements(status)), nil
}

// RevenuecatWebhook은 RevenueCat webhook을 받습니다(P7-7·P7-8·P7-9).
//
// 응답: 처리됨(기록만 한 경우 포함) 200 본문 없음, Authorization 불일치 401 auth.token_invalid(challenge 없음),
// event.id 형식 오류 400 request.invalid, 저장·동기화 실패 500(RevenueCat이 재전송).
// 동기화 중 RevenueCat 장애도 503이 아니라 500입니다. RevenueCat은 200 밖의 응답을 모두 실패로 보고 재전송합니다.
// 결제 설정이 없으면(Webhooks가 비어 있음, P7-16) 500이고 Error 로그를 남깁니다.
// 로그에 Authorization 값과 본문을 남기지 않습니다.
func (a *API) RevenuecatWebhook(ctx context.Context, request gen.RevenuecatWebhookRequestObject) (gen.RevenuecatWebhookResponseObject, error) {
	if a.Webhooks == nil {
		a.Logger.ErrorContext(ctx, "RevenueCat webhook을 받았지만 결제 설정이 없습니다")
		return nil, newError(problem.Internal, "Internal server error")
	}
	if !a.Webhooks.Authorized(RawRequestFrom(ctx).Authorization) {
		return nil, newError(problem.AuthTokenInvalid, "Webhook authorization invalid")
	}
	var body map[string]any
	if request.Body != nil {
		body = *request.Body
	}
	err := a.Webhooks.Handle(ctx, body)
	if errors.Is(err, billing.ErrWebhookInvalid) {
		return nil, newError(problem.RequestInvalid, "Webhook event invalid")
	}
	if err != nil {
		// 오류에 billing.ErrProviderUnavailable이 감싸여 있어도 계약대로 500으로 답하도록 *Error로 바꿉니다.
		logHandlerError(ctx, a.Logger, err)
		return nil, newError(problem.Internal, "Internal server error")
	}
	return gen.RevenuecatWebhook200Response{}, nil
}

// AdmobRewardCallback은 AdMob 보상형 광고 SSV 콜백을 받습니다(P7-10~P7-14).
//
// 원본 쿼리를 그대로 Verify에 넘겨 서명과 시각을 검증하고, 통과하면 Grant가 검증한 값으로 기록과 권한 부여를 합니다(원본 쿼리는 저장하지 않음, S164).
// 응답: 성공(이미 처리한 transaction_id 포함) 200 본문 없음, 서명·형식 오류 401 reward.invalid_signature,
// 허용 목록 밖 광고 단위 401 reward.invalid_signature, 오래된 timestamp 401 reward.expired, 공개 키 목록을 못 받음 503 service.unavailable, 그 밖의 오류 500.
// RewardVerifier나 Rewards가 비어 있으면 503 service.unavailable입니다. 로그에 signature를 남기지 않습니다.
func (a *API) AdmobRewardCallback(ctx context.Context, _ gen.AdmobRewardCallbackRequestObject) (gen.AdmobRewardCallbackResponseObject, error) {
	if a.RewardVerifier == nil || a.Rewards == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	rawQuery := RawRequestFrom(ctx).RawQuery
	callback, err := a.RewardVerifier.Verify(ctx, rawQuery)
	var adUnitErr billing.RewardAdUnitError
	switch {
	case errors.As(err, &adUnitErr):
		// 서명이 맞은 콜백의 광고 단위(공개 값)만 남깁니다. 응답은 서명 오류와 같습니다.
		a.Logger.WarnContext(ctx, "보상 콜백: 허용 목록 밖 광고 단위", "adUnit", adUnitErr.AdUnit)
		return nil, newError(problem.RewardInvalidSignature, "Reward signature invalid")
	case errors.Is(err, billing.ErrRewardSignature):
		return nil, newError(problem.RewardInvalidSignature, "Reward signature invalid")
	case errors.Is(err, billing.ErrRewardExpired):
		return nil, newError(problem.RewardExpired, "Reward callback expired")
	case errors.Is(err, billing.ErrRewardKeysUnavailable):
		a.Logger.WarnContext(ctx, "보상 콜백: AdMob 공개 키를 받지 못했습니다", "error", err.Error())
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	case err != nil:
		// 오류 문구에 원본 쿼리(signature)가 섞이지 않도록 형식만 남기고 고정 문구로 답합니다.
		a.Logger.ErrorContext(ctx, "보상 콜백 검증 오류", "errorType", fmt.Sprintf("%T", err))
		return nil, newError(problem.Internal, "Internal server error")
	}
	if err := a.Rewards.Grant(ctx, callback); err != nil {
		return nil, err
	}
	return gen.AdmobRewardCallback200Response{}, nil
}
