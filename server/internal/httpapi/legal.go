package httpapi

import (
	"html/template"
	"log/slog"
	"net/http"
	"net/url"

	"github.com/june20516/myungli-diary/server/legal"
)

// legalPathPrefix는 법적 문서 정적 페이지 경로의 앞부분입니다. 경로는 /legal/<문서 이름>입니다(D80).
const legalPathPrefix = "/legal/"

// legalPendingTexts는 원문이 아직 없는 문서의 안내(404 페이지)입니다. 원문을 쓰기 전의 임시 상태라 writing 원고 대신 내장 문구를 씁니다.
var legalPendingTexts = map[string]struct{ title, body string }{
	"ko": {"준비 중", "문서를 준비하고 있어요. 잠시 뒤 다시 확인해 주세요."},
	"en": {"Coming soon", "This document is being prepared. Please check back later."},
	"ja": {"準備中", "この文書は準備中です。しばらくしてからもう一度ご確認ください。"},
}

// legalPath는 문서 이름의 정적 페이지 경로입니다.
func legalPath(name string) string {
	return legalPathPrefix + name
}

// legalURL은 랜딩 사이트 base의 문서 주소입니다. 경로는 server의 옛 페이지와 같습니다(D162). base의 path·query·fragment는 쓰지 않습니다.
func legalURL(base *url.URL, name string) string {
	u := url.URL{Scheme: base.Scheme, Host: base.Host, Path: legalPath(name)}
	return u.String()
}

// legalRoutes는 법적 문서마다 정적 경로 하나입니다.
func (a *API) legalRoutes() []staticRoute {
	logger := a.logger()
	routes := make([]staticRoute, 0, len(legal.Names))
	for _, name := range legal.Names {
		routes = append(routes, staticRoute{
			pattern: http.MethodGet + " " + legalPath(name),
			handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				a.serveLegalPage(name, logger, w, r)
			}),
		})
	}
	return routes
}

// serveLegalPage는 문서 name을 query lang(ko·en·ja, 없거나 모르는 값이면 기본 언어 en)으로 내줍니다.
// 그 언어의 원문이 없으면 404와 준비 중 안내 페이지입니다(다른 언어로 대신하지 않음).
// 머리 띠와 아래쪽 글자는 지원 페이지 원고에서 읽고, 읽지 못하면 그 글자 없이 냅니다(pageChromeTexts).
func (a *API) serveLegalPage(name string, logger *slog.Logger, w http.ResponseWriter, r *http.Request) {
	lang := requestLanguage(r)
	p := page{Path: legalPath(name), Current: name, Lang: lang, Status: http.StatusOK}
	if texts, err := a.renderSupportTexts(r.Context(), lang); err == nil {
		p.Chrome = &texts.chrome
	} else {
		logger.WarnContext(r.Context(), "지원 페이지 원고가 없어 머리 띠와 아래쪽 글자 없이 냅니다", "lang", lang, "error", err.Error())
	}
	if doc, ok := a.Legal.Get(lang, name); ok {
		p.Title = doc.Title
		p.Body = template.HTML(doc.HTML) //nolint:gosec // 저장소 원문을 raw HTML 없이 변환한 조각입니다(legal/convert).
	} else {
		p.Status = http.StatusNotFound
		pending := legalPendingTexts[lang]
		p.Title = pending.title
		p.Body = pendingBody(pending.title, pending.body)
	}
	writePage(logger, w, r, p)
}

// pendingBody는 준비 중 안내의 본문입니다. 다른 페이지처럼 제목(h1)으로 시작합니다.
func pendingBody(title, body string) template.HTML {
	return template.HTML("<h1>" + template.HTMLEscapeString(title) + "</h1>\n<p>" + template.HTMLEscapeString(body) + "</p>\n") //nolint:gosec // 이스케이프한 내장 문구입니다.
}

// requestLanguage는 query lang입니다. 없거나 모르는 값이면 기본 언어입니다.
func requestLanguage(r *http.Request) string {
	lang := r.URL.Query().Get("lang")
	if !supportedLanguages[lang] {
		return defaultLanguage
	}
	return lang
}
