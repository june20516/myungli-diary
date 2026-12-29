package config

import (
	"crypto/tls"
	"errors"
	"fmt"
	"net/url"
	"regexp"
	"strings"
)

// tossSKUPattern은 토스 인앱결제 상품 id의 모양입니다.
var tossSKUPattern = regexp.MustCompile(`^[A-Za-z0-9._-]+$`)

// TossConfig는 토스 미니앱의 콘텐츠 판매 설정입니다(D164). 비어 있으면 콘텐츠 판매를 끈 채 시작합니다.
type TossConfig struct {
	// Certificate는 앱인토스 파트너 API의 mTLS 인증서와 개인 키입니다. 로그와 오류에 남기지 않습니다.
	Certificate tls.Certificate
	// Origins는 미니앱 화면의 주소(CORS)입니다.
	Origins []string
	// Products는 토스 상품 id(sku)에서 콘텐츠 id로 가는 표입니다.
	Products map[string]string
}

// Configured는 토스 설정이 있는지 알려 줍니다.
func (c TossConfig) Configured() bool { return len(c.Certificate.Certificate) > 0 }

// LoadToss는 getenv로 TOSS_MTLS_PEM(인증서와 개인 키를 이어 붙인 PEM), TOSS_APP_ORIGINS(쉼표로 나눈 https 주소),
// TOSS_CONTENT_SKUS(쉼표로 나눈 <상품 id>=<콘텐츠 id>)를 읽습니다. 셋 다 비면 꺼짐이고, 일부만 있으면 오류입니다.
// 오류에는 값을 담지 않습니다.
func LoadToss(getenv func(string) string) (TossConfig, error) {
	getenv = trimmedEnv(getenv)
	pem, origins, skus := getenv("TOSS_MTLS_PEM"), getenv("TOSS_APP_ORIGINS"), getenv("TOSS_CONTENT_SKUS")
	if pem == "" && origins == "" && skus == "" {
		return TossConfig{}, nil
	}
	if pem == "" || origins == "" || skus == "" {
		return TossConfig{}, errors.New("TOSS_MTLS_PEM, TOSS_APP_ORIGINS, TOSS_CONTENT_SKUS는 함께 있거나 함께 비어 있어야 합니다")
	}
	certificate, err := tls.X509KeyPair([]byte(pem), []byte(pem))
	if err != nil {
		return TossConfig{}, errors.New("TOSS_MTLS_PEM은 짝이 맞는 인증서와 개인 키의 PEM이어야 합니다")
	}
	cfg := TossConfig{Certificate: certificate, Origins: splitList(origins), Products: map[string]string{}}
	for _, origin := range cfg.Origins {
		if u, err := url.Parse(origin); err != nil || u.Scheme != "https" || origin != "https://"+u.Hostname() {
			return TossConfig{}, errors.New("TOSS_APP_ORIGINS는 path와 끝 슬래시가 없는 https 주소 목록이어야 합니다")
		}
	}
	for i, item := range splitList(skus) {
		sku, contentID, ok := strings.Cut(item, "=")
		if !ok || !tossSKUPattern.MatchString(sku) || contentID == "" {
			return TossConfig{}, fmt.Errorf("TOSS_CONTENT_SKUS의 %d번째 항목은 <상품 id>=<콘텐츠 id> 형식이어야 합니다", i+1)
		}
		cfg.Products[sku] = contentID
	}
	return cfg, nil
}
