package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/auth/token"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
)

// BuyerTokenVerifier는 콘텐츠 구매자 토큰을 검증합니다. *token.AccessIssuer가 만족합니다.
type BuyerTokenVerifier interface {
	VerifyBuyer(raw string) (uuid.UUID, error)
}

type buyerContextKey struct{}

// BuyerAuth는 Routes.AuthenticateBuyer에 넣을 middleware입니다. 앱 계정의 토큰은 받지 않습니다.
func BuyerAuth(tokens BuyerTokenVerifier) func(op Operation, next http.Handler) http.Handler {
	return func(_ Operation, next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw, ok := bearerToken(r.Header.Get("Authorization"))
			if !ok {
				writeTokenInvalid(w, r)
				return
			}
			buyerID, err := tokens.VerifyBuyer(raw)
			if errors.Is(err, token.ErrAccessExpired) {
				problem.WriteBearerChallenge(w, r, problem.AuthTokenExpired.Problem("Token expired"))
				return
			}
			if err != nil {
				writeTokenInvalid(w, r)
				return
			}
			next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), buyerContextKey{}, buyerID)))
		})
	}
}

// buyerFrom은 BuyerAuth가 확인한 구매자 id를 꺼냅니다.
func buyerFrom(ctx context.Context) (uuid.UUID, bool) {
	id, ok := ctx.Value(buyerContextKey{}).(uuid.UUID)
	return id, ok
}
