package token

import (
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

// BuyerTTL은 콘텐츠 구매자 토큰의 유효 기간입니다. refresh token은 없고, 화면이 인증 코드를 새로 받아 다시 확인합니다.
const BuyerTTL = time.Hour

// buyerAudience는 구매자 토큰의 aud입니다. 앱 계정의 access token에는 aud가 없어 둘이 갈립니다.
const buyerAudience = "content"

// IssueBuyer는 콘텐츠 구매자 토큰을 발급합니다. 앱 계정의 access token과 서로 통하지 않습니다.
func (i *AccessIssuer) IssueBuyer(buyerID uuid.UUID) (string, time.Time, error) {
	now := i.clk.Now()
	expiresAt := now.Add(BuyerTTL).Truncate(time.Second)
	raw, err := i.sign(jwt.RegisteredClaims{
		Subject:   buyerID.String(),
		Audience:  jwt.ClaimStrings{buyerAudience},
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(expiresAt),
	})
	if err != nil {
		return "", time.Time{}, fmt.Errorf("구매자 토큰 서명: %w", err)
	}
	return raw, expiresAt, nil
}

// VerifyBuyer는 구매자 토큰을 검증하고 구매자 id를 돌려줍니다.
// 오류는 ErrAccessExpired 또는 ErrAccessInvalid 중 하나로 판별됩니다.
func (i *AccessIssuer) VerifyBuyer(raw string) (uuid.UUID, error) {
	claims := &jwt.RegisteredClaims{}
	if err := i.parse(raw, claims, jwt.WithAudience(buyerAudience)); err != nil {
		return uuid.Nil, err
	}
	id, err := uuid.Parse(claims.Subject)
	if err != nil || id == uuid.Nil {
		return uuid.Nil, ErrAccessInvalid
	}
	return id, nil
}

// sign은 claims를 current 키로 서명합니다.
func (i *AccessIssuer) sign(claims jwt.Claims) (string, error) {
	tok := jwt.NewWithClaims(jwt.SigningMethodES256, claims)
	tok.Header["kid"] = i.current.ID
	return tok.SignedString(i.current.Private)
}

// parse는 서명, 알고리즘, 만료를 보고 claims를 채웁니다. 오류는 ErrAccessExpired 또는 ErrAccessInvalid입니다.
func (i *AccessIssuer) parse(raw string, claims jwt.Claims, extra ...jwt.ParserOption) error {
	options := append([]jwt.ParserOption{
		jwt.WithValidMethods([]string{jwt.SigningMethodES256.Alg()}),
		jwt.WithTimeFunc(i.clk.Now),
		jwt.WithExpirationRequired(),
	}, extra...)
	if _, err := jwt.ParseWithClaims(raw, claims, i.keyFunc, options...); err != nil {
		if errors.Is(err, jwt.ErrTokenExpired) && !errors.Is(err, jwt.ErrTokenInvalidAudience) {
			return ErrAccessExpired
		}
		return ErrAccessInvalid
	}
	return nil
}
