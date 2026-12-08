package httpapi_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/content"
	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/legal"
)

// mainOf는 페이지의 <main> 안쪽입니다. 머리 띠와 아래쪽 링크를 빼고 본문만 볼 때 씁니다.
func mainOf(t *testing.T, body string) string {
	t.Helper()
	start := strings.Index(body, "<main")
	end := strings.Index(body, "</main>")
	require.True(t, start >= 0 && end > start, "main이 없음:\n%s", body)
	return body[start:end]
}

// footerOf는 페이지의 아래쪽입니다.
func footerOf(t *testing.T, body string) string {
	t.Helper()
	start := strings.Index(body, `<footer class="foot">`)
	require.GreaterOrEqual(t, start, 0, "footer가 없음:\n%s", body)
	return body[start:]
}

// getPage는 ko 이용약관, en 처리방침 원문과 contents(nil이면 콘텐츠 저장소 없음)를 쓰는 server에 target을 요청합니다.
func getPage(t *testing.T, contents *fakeContents, target string) *httptest.ResponseRecorder {
	t.Helper()
	docs, err := legal.New([]legal.Document{
		{Lang: "ko", Name: legal.Terms, Title: "이용약관", HTML: "<h1>이용약관</h1>\n<p>제1조</p>\n"},
		{Lang: "en", Name: legal.Privacy, Title: "Privacy Policy", HTML: "<h1>Privacy Policy</h1>\n"},
	})
	require.NoError(t, err)
	api := &httpapi.API{Legal: docs}
	if contents != nil {
		api.Contents = contents
	}
	handler, _ := newHandlerAPI(t, api)
	return serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
}

// 법적 문서는 design 스타일 그대로, 랜딩으로 가는 머리 띠와 문서 사이 링크, 언어 바꾸기를 가진 틀에 들어갑니다(V145).
func TestPage_LegalDocumentFrame(t *testing.T) {
	rec := getPage(t, supportContents(), "/legal/terms?lang=ko")

	require.Equal(t, http.StatusOK, rec.Code, rec.Body.String())
	body := rec.Body.String()
	assert.Contains(t, body, `<meta name="color-scheme" content="light dark">`)
	assert.Contains(t, body, "<style>\n"+legal.PageStyle+"</style>", "design 스타일을 바꾸지 않고 넣음")
	assert.Contains(t, body, `<header class="band"><div class="col"><a class="brand" href="https://myungli-diary.app/ko/"><svg role="img" aria-label="가 support.brand" `)
	assert.Contains(t, body, `fill="currentColor"`)
	assert.Contains(t, mainOf(t, body), `<main class="col doc">`+"\n<h1>이용약관</h1>\n<p>제1조</p>\n")

	footer := footerOf(t, body)
	assert.Contains(t, footer, `<nav><a href="/legal/terms?lang=ko" aria-current="page">가 support.legal.terms</a>`+
		`<a href="/legal/privacy?lang=ko">가 support.legal.privacy</a>`+
		`<a href="/support?lang=ko">가 support.nav.support</a></nav>`)
	assert.Contains(t, footer, `<p><a href="/legal/terms?lang=ko" lang="ko" hreflang="ko" aria-current="true">한국어</a>`+
		`<a href="/legal/terms?lang=en" lang="en" hreflang="en">English</a>`+
		`<a href="/legal/terms?lang=ja" lang="ja" hreflang="ja">日本語</a></p>`)
	assert.NotContains(t, body, "<script")
}

// en과 ja의 이름은 워드마크 대신 앱 이름 글자이고, 이스케이프합니다.
func TestPage_BrandTextOutsideKorean(t *testing.T) {
	contents := supportContents()
	tpl := contents.templates["en"].(fakeTemplates)
	tpl.bodies["system.support/support.brand"] = `Myungli "Diary" <b>`
	contents.templates["en"] = tpl

	rec := getPage(t, contents, "/legal/privacy?lang=en")

	require.Equal(t, http.StatusOK, rec.Code)
	body := rec.Body.String()
	assert.Contains(t, body, `<a class="brand" href="https://myungli-diary.app/en/"><span>Myungli &#34;Diary&#34; &lt;b&gt;</span></a>`)
	assert.NotContains(t, body, "<svg")
	assert.Contains(t, footerOf(t, body), `<a href="/legal/privacy?lang=en" aria-current="page">`)
}

// 원고를 렌더하지 못해도 법적 문서는 그대로 읽혀야 합니다. 아래쪽 문서 링크와 en, ja 이름만 빠집니다.
func TestPage_LegalDocumentWithoutScript(t *testing.T) {
	cases := map[string]*fakeContents{
		"콘텐츠 저장소 없음": nil,
		"새 키 없음":     {active: "v1", templates: map[string]content.Templates{"ko": supportTemplates("ko", "가", "support.brand"), "en": supportTemplates("en", "A", "support.nav.support")}},
	}
	for name, contents := range cases {
		t.Run(name, func(t *testing.T) {
			ko := getPage(t, contents, "/legal/terms?lang=ko")
			require.Equal(t, http.StatusOK, ko.Code)
			assert.Contains(t, ko.Body.String(), "<p>제1조</p>")
			assert.Contains(t, ko.Body.String(), `<a class="brand" href="https://myungli-diary.app/ko/"><svg role="img" xmlns=`, "워드마크 안 title이 이름")
			assert.NotContains(t, ko.Body.String(), "<nav>")
			assert.Contains(t, footerOf(t, ko.Body.String()), `hreflang="ja"`, "언어 바꾸기는 남음")

			en := getPage(t, contents, "/legal/privacy?lang=en")
			require.Equal(t, http.StatusOK, en.Code)
			assert.Contains(t, en.Body.String(), `<header class="band"><div class="col"></div></header>`)
		})
	}
}

// 지원 페이지와 준비 중 안내도 같은 틀이고, 언어 바꾸기는 그 페이지 경로를 씁니다.
func TestPage_SupportAndPendingUseFrame(t *testing.T) {
	support := getPage(t, supportContents(), "/support?lang=en").Body.String()
	assert.Contains(t, support, `<a href="/support?lang=en" aria-current="page">A support.nav.support</a>`)
	assert.Contains(t, support, `<a href="/support?lang=ja" lang="ja" hreflang="ja">日本語</a>`)
	assert.Contains(t, support, "<style>\n"+legal.PageStyle+"</style>")

	pending := getPage(t, supportContents(), "/legal/privacy?lang=ko")
	require.Equal(t, http.StatusNotFound, pending.Code)
	body := pending.Body.String()
	assert.Contains(t, mainOf(t, body), "<h1>준비 중</h1>\n<p>문서를 준비하고 있어요. 잠시 뒤 다시 확인해 주세요.</p>")
	assert.Contains(t, footerOf(t, body), `<a href="/legal/privacy?lang=ko" aria-current="page">`)
	assert.Contains(t, footerOf(t, body), `<a href="/legal/privacy?lang=en" lang="en" hreflang="en">English</a>`)

	missing := getPage(t, supportContents(), "/support?lang=ja")
	require.Equal(t, http.StatusNotFound, missing.Code)
	assert.Contains(t, footerOf(t, missing.Body.String()), `<a href="/support?lang=ko" lang="ko" hreflang="ko">한국어</a>`)
}
