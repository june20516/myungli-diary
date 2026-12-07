package httpapi

import (
	"bytes"
	"html/template"
	"log/slog"
	"net/http"
	"net/url"
	"strings"

	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/legal"
)

// 법적 문서와 지원 페이지(404 준비 중 안내 포함)가 함께 쓰는 틀입니다(design 명세 web/legal, V145).
// 머리 띠(랜딩으로 가는 이름), 본문, 아래쪽(문서 사이 링크와 언어 바꾸기) 순서이고 스크립트, 외부 파일, 글꼴이 없습니다.

// landingOrigin은 머리 띠 이름이 가리키는 랜딩(web, V137)의 주소입니다. 언어 경로 /<lang>/를 붙입니다.
const landingOrigin = "https://myungli-diary.app"

// pageSecurityPolicy는 이 틀로 내는 페이지의 CSP입니다. 스타일은 인라인 하나뿐이고 그 밖의 출처는 없습니다.
const pageSecurityPolicy = "default-src 'none'; style-src 'unsafe-inline'"

// pageLanguages는 언어 바꾸기 링크의 순서와 이름입니다. 언어 이름은 그 언어로 쓰고 번역하지 않습니다(명세 "글 자리").
var pageLanguages = []struct{ code, name string }{
	{"ko", "한국어"},
	{"en", "English"},
	{"ja", "日本語"},
}

// pageTemplate은 공용 틀입니다. Style은 design의 legal.css를 그대로 넣은 신뢰하는 값이고(legal.PageStyle),
// Body는 원문 변환 결과나 이스케이프한 문구로 만든 조각입니다. 나머지 글자는 html/template이 이스케이프합니다.
var pageTemplate = template.Must(template.New("page").Parse(`<!doctype html>
<html lang="{{.Lang}}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>{{.Title}}</title>
<style>
{{.Style}}</style>
</head>
<body>
<header class="band"><div class="col">{{if .Brand}}<a class="brand" href="{{.BrandHref}}">{{.Brand}}</a>{{end}}</div></header>
<main class="col doc">
{{.Body}}</main>
<footer class="foot"><div class="col">{{if .Nav}}<nav>{{range .Nav}}<a href="{{.Href}}"{{if .Current}} aria-current="page"{{end}}>{{.Text}}</a>{{end}}</nav>{{end}}<p>{{range .Languages}}<a href="{{.Href}}" lang="{{.Lang}}" hreflang="{{.Lang}}"{{if .Current}} aria-current="true"{{end}}>{{.Text}}</a>{{end}}</p></div></footer>
</body>
</html>
`))

// pageTemplateData는 pageTemplate의 값입니다.
type pageTemplateData struct {
	Lang, Title, BrandHref string
	Style                  template.CSS
	Brand, Body            template.HTML
	Nav, Languages         []pageLink
}

// pageLink는 아래쪽 링크 하나입니다. Lang은 언어 바꾸기 링크에만 씁니다.
type pageLink struct {
	Href, Text, Lang string
	Current          bool
}

// pageChromeTexts는 머리 띠와 아래쪽의 글자입니다(writing system.support). 원고를 렌더하지 못하면 nil로 두고,
// 그때는 아래쪽 문서 링크와 en, ja의 이름을 빼고 본문과 언어 바꾸기만 냅니다. 법적 문서는 원고가 없어도 읽혀야 하기 때문입니다.
type pageChromeTexts struct {
	Brand, Terms, Privacy, Support string
}

// pageSupport는 아래쪽 문서 링크에서 지원 페이지를 가리키는 이름입니다. 법적 문서는 legal.Terms, legal.Privacy를 씁니다.
const pageSupport = "support"

// page는 틀에 넣을 페이지 하나입니다.
type page struct {
	// Path는 언어 바꾸기 링크가 쓰는 이 페이지의 경로입니다(query 없이).
	Path string
	// Current는 아래쪽 문서 링크에서 aria-current를 붙일 이름입니다. 모르는 이름이면 어디에도 붙이지 않습니다.
	Current     string
	Lang, Title string
	Body        template.HTML
	Status      int
	Chrome      *pageChromeTexts
}

// writePage는 p를 틀에 넣어 내줍니다. 200은 한 시간 공개 캐시이고, 그 밖의 상태(준비 중 404)는 캐시하지 않습니다.
func writePage(logger *slog.Logger, w http.ResponseWriter, r *http.Request, p page) {
	var body bytes.Buffer
	if err := pageTemplate.Execute(&body, p.templateData()); err != nil {
		logHandlerError(r.Context(), logger, err)
		problem.Write(w, r, problem.Internal.Problem("Internal server error"))
		return
	}
	header := w.Header()
	header.Set("Content-Type", "text/html; charset=utf-8")
	if p.Status == http.StatusOK {
		header.Set("Cache-Control", "public, max-age=3600")
	} else {
		header.Set("Cache-Control", "no-store")
	}
	header.Set("X-Content-Type-Options", "nosniff")
	header.Set("Content-Security-Policy", pageSecurityPolicy)
	w.WriteHeader(p.Status)
	writeBody(logger, w, r, body.Bytes())
}

// templateData는 p의 머리 띠, 아래쪽 링크를 채운 template 값입니다.
func (p page) templateData() pageTemplateData {
	data := pageTemplateData{
		Lang:      p.Lang,
		Title:     p.Title,
		BrandHref: landingOrigin + "/" + p.Lang + "/",
		Style:     template.CSS(legal.PageStyle), //nolint:gosec // design이 만든 저장소 안 스타일을 그대로 넣습니다(V145).
		Brand:     pageBrand(p.Lang, p.Chrome),
		Body:      p.Body,
	}
	if p.Chrome != nil {
		data.Nav = []pageLink{
			{Href: pageURL(legalPath(legal.Terms), p.Lang), Text: p.Chrome.Terms, Current: p.Current == legal.Terms},
			{Href: pageURL(legalPath(legal.Privacy), p.Lang), Text: p.Chrome.Privacy, Current: p.Current == legal.Privacy},
			{Href: pageURL(supportPath, p.Lang), Text: p.Chrome.Support, Current: p.Current == pageSupport},
		}
	}
	for _, language := range pageLanguages {
		data.Languages = append(data.Languages, pageLink{
			Href: pageURL(p.Path, language.code), Text: language.name, Lang: language.code, Current: language.code == p.Lang,
		})
	}
	return data
}

// pageBrand는 머리 띠 이름입니다. ko는 워드마크 그림(이름을 aria-label로), en과 ja는 앱 이름 글자입니다.
// 워드마크가 한글뿐이라 나눕니다(명세 "페이지 틀"). 원고가 없으면 ko는 워드마크 안 <title>이 이름이 되고, en과 ja는 비웁니다.
func pageBrand(lang string, chrome *pageChromeTexts) template.HTML {
	if lang == "ko" {
		attributes := `role="img"`
		if chrome != nil {
			attributes += ` aria-label="` + template.HTMLEscapeString(chrome.Brand) + `"`
		}
		return template.HTML(strings.Replace(legal.PageWordmark, "<svg ", "<svg "+attributes+" ", 1)) //nolint:gosec // 저장소 워드마크에 이스케이프한 이름만 넣습니다.
	}
	if chrome == nil {
		return ""
	}
	return template.HTML("<span>" + template.HTMLEscapeString(chrome.Brand) + "</span>") //nolint:gosec // 이스케이프한 이름입니다.
}

// pageURL은 같은 출처의 path에 lang query를 붙인 주소입니다.
func pageURL(path, lang string) string {
	return path + "?" + url.Values{"lang": {lang}}.Encode()
}
