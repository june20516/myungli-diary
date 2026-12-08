package quiz

// 내장 허용 목록(data/results.json)을 web 계약 파일에서 다시 만듭니다. server 디렉터리에서 `go generate ./quiz/`로 실행합니다. web #1550 뒤 `quiz-results.json`, 키 `quizzes`로 바꿉니다.
//go:generate go run ./cmd/convert -in ../../web/social/contracts/self-test-results.json -out data/results.json
