package token_test

import (
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/auth/token"
	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
)

func TestBuyer_IssueThenVerify(t *testing.T) {
	issuer := mustIssuer(t, newKey(t, "k1"), nil, clocktest.New(testNow))
	buyer := uuid.Must(uuid.NewV7())

	raw, expiresAt, err := issuer.IssueBuyer(buyer)
	require.NoError(t, err)
	assert.Equal(t, testNow.Add(time.Hour), expiresAt)

	got, err := issuer.VerifyBuyer(raw)
	require.NoError(t, err)
	assert.Equal(t, buyer, got)
}

func TestBuyer_ExpiresAfterOneHour(t *testing.T) {
	key := newKey(t, "k1")
	raw, _, err := mustIssuer(t, key, nil, clocktest.New(testNow)).IssueBuyer(uuid.Must(uuid.NewV7()))
	require.NoError(t, err)

	later := mustIssuer(t, key, nil, clocktest.New(testNow.Add(token.BuyerTTL+time.Second)))
	_, err = later.VerifyBuyer(raw)

	assert.ErrorIs(t, err, token.ErrAccessExpired)
}

// 앱 계정 토큰과 구매자 토큰은 같은 키로 서명하지만 서로의 자리에서 통하지 않습니다.
func TestBuyer_TokensDoNotCross(t *testing.T) {
	issuer := mustIssuer(t, newKey(t, "k1"), nil, clocktest.New(testNow))
	id := uuid.Must(uuid.NewV7())
	buyerToken, _, err := issuer.IssueBuyer(id)
	require.NoError(t, err)
	accountToken, _, err := issuer.Issue(id, uuid.Must(uuid.NewV7()))
	require.NoError(t, err)

	_, err = issuer.Verify(buyerToken)
	assert.ErrorIs(t, err, token.ErrAccessInvalid)
	_, err = issuer.VerifyBuyer(accountToken)
	assert.ErrorIs(t, err, token.ErrAccessInvalid)
}
