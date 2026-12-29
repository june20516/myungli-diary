package config

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"math/big"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func tossPEM(t *testing.T) string {
	t.Helper()
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	require.NoError(t, err)
	template := &x509.Certificate{SerialNumber: big.NewInt(1), NotAfter: time.Now().Add(time.Hour)}
	der, err := x509.CreateCertificate(rand.Reader, template, template, &key.PublicKey, key)
	require.NoError(t, err)
	keyDER, err := x509.MarshalPKCS8PrivateKey(key)
	require.NoError(t, err)
	return string(pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})) +
		string(pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: keyDER}))
}

func TestLoadToss(t *testing.T) {
	valid := map[string]string{
		"TOSS_MTLS_PEM":     tossPEM(t),
		"TOSS_APP_ORIGINS":  "https://app.apps.tossmini.com, https://app.private-apps.tossmini.com",
		"TOSS_CONTENT_SKUS": "ait.1=new-year-2027",
	}
	load := func(change map[string]string) (TossConfig, error) {
		return LoadToss(func(name string) string {
			if value, ok := change[name]; ok {
				return value
			}
			return valid[name]
		})
	}

	cfg, err := load(nil)
	require.NoError(t, err)
	assert.True(t, cfg.Configured())
	assert.NotNil(t, cfg.Certificate.Leaf, "만료를 보려면 Leaf가 있어야 합니다")
	assert.Equal(t, []string{"https://app.apps.tossmini.com", "https://app.private-apps.tossmini.com"}, cfg.Origins)
	assert.Equal(t, map[string]string{"ait.1": "new-year-2027"}, cfg.Products)

	cfg, err = load(map[string]string{"TOSS_MTLS_PEM": "", "TOSS_APP_ORIGINS": "", "TOSS_CONTENT_SKUS": ""})
	require.NoError(t, err)
	assert.False(t, cfg.Configured())

	for name, change := range map[string]map[string]string{
		"일부만 있음":   {"TOSS_CONTENT_SKUS": ""},
		"틀린 PEM":   {"TOSS_MTLS_PEM": "secret-value"},
		"http 주소":  {"TOSS_APP_ORIGINS": "http://app.apps.tossmini.com"},
		"끝 슬래시":    {"TOSS_APP_ORIGINS": "https://app.apps.tossmini.com/"},
		"짝이 없는 상품": {"TOSS_CONTENT_SKUS": "ait.1"},
	} {
		_, err := load(change)
		require.Error(t, err, name)
		assert.NotContains(t, err.Error(), "secret-value")
	}
}
