package convert

import (
	"bytes"
	"fmt"
	"regexp"
)

// wordmarkFill은 design 워드마크 원본의 글자 색입니다. 페이지에서는 글자 색(currentColor)을 따르게 바꿉니다.
const wordmarkFill = `fill="#2b2b2a"`

// svgSizeAttribute는 워드마크 뿌리 요소의 고정 크기 속성입니다. 크기는 페이지 스타일이 정합니다.
var svgSizeAttribute = regexp.MustCompile(`\s(width|height)="[^"]*"`)

// PageWordmark는 design 워드마크(docs/identity/design/logo/wordmark.svg)를 법적 문서 페이지 머리 띠에 넣을 모양으로 바꿉니다(V145).
// 뿌리 요소의 width와 height를 지우고 글자 색을 currentColor로 바꿉니다. role과 aria-label은 언어별 이름이라 페이지가 붙입니다.
// 원본 모양이 바뀌어 고칠 자리를 찾지 못하면 오류입니다. 조용히 지나가면 색이나 크기가 어긋난 채로 나가기 때문입니다.
func PageWordmark(svg []byte) ([]byte, error) {
	start := bytes.Index(svg, []byte("<svg "))
	if start < 0 {
		return nil, fmt.Errorf("워드마크에 <svg 요소가 없습니다")
	}
	end := bytes.IndexByte(svg[start:], '>')
	if end < 0 {
		return nil, fmt.Errorf("워드마크 <svg 요소가 닫히지 않았습니다")
	}
	root := svg[start : start+end]
	if len(svgSizeAttribute.FindAll(root, -1)) != 2 {
		return nil, fmt.Errorf("워드마크 <svg에 width와 height가 하나씩 있어야 합니다")
	}
	if count := bytes.Count(svg, []byte(wordmarkFill)); count != 1 {
		return nil, fmt.Errorf("워드마크의 %s가 %d개입니다(하나여야 함)", wordmarkFill, count)
	}

	var out bytes.Buffer
	out.Write(svg[:start])
	out.Write(svgSizeAttribute.ReplaceAll(root, nil))
	out.Write(svg[start+end:])
	result := bytes.Replace(out.Bytes(), []byte(wordmarkFill), []byte(`fill="currentColor"`), 1)
	return bytes.TrimSpace(result), nil
}
