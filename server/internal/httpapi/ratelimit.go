package httpapi

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"net/netip"
	"time"

	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
)

// Limiter는 키별 요청 수를 세어 허용 여부를 알려 줍니다. *ratelimit.Limiter가 만족합니다.
type Limiter interface {
	// Allow는 key의 요청 수를 하나 올리고 window 안에서 limit 이내인지 돌려줍니다.
	// 거부되면 retryAfter는 다시 시도할 수 있을 때까지의 시간입니다.
	Allow(ctx context.Context, key string, limit int, window time.Duration) (allowed bool, retryAfter time.Duration, err error)
}

// LimitRule은 operation 묶음 하나의 요청 한도입니다. Operations의 각 operation은 따로 셉니다.
type LimitRule struct {
	Limit      int
	Window     time.Duration
	Operations []string
}

// RateLimit은 Routes.RateLimit에 넣을 함수를 만듭니다. op.ID가 rules 중 하나에 있는 operation만 감싸고,
// 나머지는 next를 그대로 돌려줍니다. 같은 operation이 두 규칙에 있으면 조립 실수이므로 panic합니다.
// 키는 "<operation>:<HMAC-SHA256(hashKey, 클라이언트 IP 묶음) hex>"라 IP 원문을 저장·로그하지 않고,
// 키 없이는 IP 전수 대입으로 되돌릴 수 없습니다. 한도를 넘으면 429 rate_limited와 Retry-After(초, 올림)로 답합니다.
// App Check가 있는 operation은 그 안쪽이라 App Check를 통과하지 못한 요청은 한도를 쓰지 않고,
// 로그인은 가장 바깥(본문 검증보다 앞)이라 본문이 틀린 요청도 한도를 씁니다.
//
// 저장소 오류는 panic으로 올려 recoverPanic이 로그(본문 제외)와 500으로 처리하게 합니다.
func RateLimit(l Limiter, hashKey []byte, rules ...LimitRule) func(op Operation, next http.Handler) http.Handler {
	ruleByOperation := map[string]LimitRule{}
	for _, rule := range rules {
		for _, operationID := range rule.Operations {
			if _, exists := ruleByOperation[operationID]; exists {
				panic(fmt.Sprintf("요청 한도 규칙에 %s가 두 번 있습니다", operationID))
			}
			ruleByOperation[operationID] = rule
		}
	}
	return func(op Operation, next http.Handler) http.Handler {
		rule, ok := ruleByOperation[op.ID]
		if !ok {
			return next
		}
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			mac := hmac.New(sha256.New, hashKey)
			mac.Write([]byte(limitGroup(ResolveClientIP(r).IP)))
			key := op.ID + ":" + hex.EncodeToString(mac.Sum(nil))
			allowed, retryAfter, err := l.Allow(r.Context(), key, rule.Limit, rule.Window)
			if err != nil {
				if errors.Is(err, context.Canceled) {
					// 클라이언트가 끊었습니다. 경보가 되지 않게 조용히 연결을 닫습니다.
					panic(http.ErrAbortHandler)
				}
				panic(fmt.Errorf("요청 한도 확인: %w", err))
			}
			if !allowed {
				writeProblem(w, r, problem.RateLimited.Problem("Too many requests"), false, ceilSeconds(retryAfter))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// ceilSeconds는 d를 초 단위로 올리고 최소 1초로 맞춥니다(Retry-After가 0이면 헤더가 빠지므로).
func ceilSeconds(d time.Duration) time.Duration {
	return max(time.Second, (d+time.Second-1)/time.Second*time.Second)
}

// limitGroup은 한도를 함께 세는 주소 묶음의 대표 문자열입니다. IPv6는 한 사용자가 /64 대역을 통째로 받으므로
// 앞 64비트만 남겨(나머지 0) 주소를 바꿔 한도를 피하지 못하게 합니다. IPv4와 IPv4-mapped는 주소 그대로입니다.
func limitGroup(ip string) string {
	addr, err := netip.ParseAddr(ip)
	if err != nil || addr.Is4() || addr.Is4In6() {
		return ip
	}
	return netip.PrefixFrom(addr, 64).Masked().Addr().String()
}
