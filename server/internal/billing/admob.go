package billing

import (
	"context"
	"crypto/ecdsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
)

const (
	// defaultAdMobKeysURL은 AdMob SSV 공개 키 목록 주소입니다.
	defaultAdMobKeysURL = "https://www.gstatic.com/admob/reward/verifier-keys.json"
	// adMobKeysTTL은 받은 키를 쓰는 최대 시간입니다(문서가 24시간을 넘기지 말라고 권함, P7-11).
	adMobKeysTTL = 24 * time.Hour
	// adMobUnknownKeyRefetch는 모르는 key_id 때문에 키 서버를 다시 부르는 최소 간격입니다.
	adMobUnknownKeyRefetch = time.Minute
	// rewardTimestampTolerance는 콜백 timestamp와 현재 시각의 허용 차이입니다(과거·미래 모두).
	rewardTimestampTolerance = time.Hour
	// adMobFailedRetryDelay는 키 조회가 실패한 뒤 캐시 없이는 다시 부르지 않는 시간입니다.
	// 키 서버 장애 중에 요청마다 키 서버를 부르거나 mutex 안에서 줄 서는 일을 막습니다.
	adMobFailedRetryDelay = 10 * time.Second
	// rewardSignatureParam과 rewardKeyIDParam은 서명 대상에서 빼는 쿼리 이름입니다.
	rewardSignatureParam = "signature"
	rewardKeyIDParam     = "key_id"
)

var (
	// ErrRewardSignature는 서명 또는 콜백 형식이 올바르지 않다는 뜻입니다(알 수 없는 key_id 포함).
	ErrRewardSignature = errors.New("보상 콜백 서명이 올바르지 않습니다")
	// ErrRewardExpired는 콜백 timestamp가 현재 시각에서 1시간 넘게 벗어났다는 뜻입니다.
	ErrRewardExpired = errors.New("보상 콜백이 만료되었습니다")
	// ErrRewardKeysUnavailable은 AdMob 공개 키 목록을 받지 못했다는 뜻입니다.
	ErrRewardKeysUnavailable = errors.New("AdMob 공개 키를 받을 수 없습니다")
)

// RewardAdUnitError는 서명이 맞은 콜백의 ad_unit이 허용 목록 밖이라는 뜻입니다.
// 서명이 맞은 값만 담으므로 AdUnit(공개 값)은 로그에 남겨도 됩니다.
type RewardAdUnitError struct {
	AdUnit string
}

func (e RewardAdUnitError) Error() string {
	return "보상 콜백의 광고 단위가 허용 목록에 없습니다"
}

// RewardCallback은 서명이 검증된 보상형 광고 콜백의 값입니다.
type RewardCallback struct {
	TransactionID string
	// UserID는 없을 수 있습니다(빈 문자열).
	UserID     string
	AdUnit     string
	RewardItem string
	Timestamp  time.Time
}

// RewardVerifierConfig는 RewardVerifier 설정입니다.
type RewardVerifierConfig struct {
	// KeysURL이 비면 운영 주소입니다(테스트에서 바꿉니다).
	KeysURL string
	// HTTPClient가 nil이면 http.DefaultClient입니다.
	HTTPClient *http.Client
	// Clock이 nil이면 clock.System을 씁니다.
	Clock clock.Clock
	// AdUnits는 보상을 줄 광고 단위 id(숫자 부분) 허용 목록입니다. 비어 있으면 모든 콜백을 거부합니다.
	AdUnits []string
}

// RewardVerifier는 AdMob 보상형 광고 SSV 콜백의 서명을 검증합니다.
type RewardVerifier struct {
	keysURL string
	client  *http.Client
	clk     clock.Clock
	adUnits map[string]struct{}

	mu        sync.Mutex
	keys      map[uint64]*ecdsa.PublicKey
	fetchedAt time.Time // keys를 마지막으로 받은 시각. 0이면 아직 받지 않음
	// lastAttemptAt은 성공·실패와 무관하게 키 서버를 마지막으로 부른 시각이고,
	// lastAttemptFailed는 그 시도가 실패했는지 나타냅니다. 둘 다 호출 억제에 씁니다.
	lastAttemptAt     time.Time
	lastAttemptFailed bool
}

// NewRewardVerifier는 검증기를 만듭니다.
func NewRewardVerifier(cfg RewardVerifierConfig) *RewardVerifier {
	client := cfg.HTTPClient
	if client == nil {
		client = http.DefaultClient
	}
	keysURL := cfg.KeysURL
	if keysURL == "" {
		keysURL = defaultAdMobKeysURL
	}
	clk := cfg.Clock
	if clk == nil {
		clk = clock.System{}
	}
	adUnits := make(map[string]struct{}, len(cfg.AdUnits))
	for _, adUnit := range cfg.AdUnits {
		adUnits[adUnit] = struct{}{}
	}
	return &RewardVerifier{keysURL: keysURL, client: client, clk: clk, adUnits: adUnits}
}

// Verify는 원본 쿼리 문자열의 서명을 검증하고 콜백 값을 돌려줍니다. 서명이 맞은 뒤에 timestamp와 광고 단위를 검사합니다.
//
// 서명 대상은 signature와 key_id를 뺀 나머지 쌍을 받은 순서대로 "&"로 이어 URL 디코딩("+"는 공백)한
// 문자열입니다(Google Tink RewardedAdsVerifier와 같은 디코딩). 실제 광고 콜백은 두 값이 맨 뒤에 오지만
// 콘솔의 콜백 URL 확인 요청은 쿼리가 알파벳 순이라 key_id가 signature 앞에 옵니다(#703, S126).
func (v *RewardVerifier) Verify(ctx context.Context, rawQuery string) (RewardCallback, error) {
	query, err := splitRewardQuery(rawQuery)
	if err != nil {
		return RewardCallback{}, err
	}
	signature, err := decodeRewardSignature(query.signature)
	if err != nil {
		return RewardCallback{}, ErrRewardSignature
	}
	keyID, err := strconv.ParseUint(query.keyID, 10, 64)
	if err != nil {
		return RewardCallback{}, ErrRewardSignature
	}

	key, err := v.publicKey(ctx, keyID)
	if err != nil {
		return RewardCallback{}, err
	}
	digest := sha256.Sum256([]byte(query.message))
	if !ecdsa.VerifyASN1(key, digest[:], signature) {
		return RewardCallback{}, ErrRewardSignature
	}

	// 서명이 맞은 쌍에서만 값을 꺼냅니다.
	values := query.values
	transactionID := values.Get("transaction_id")
	if transactionID == "" {
		return RewardCallback{}, ErrRewardSignature
	}
	timestamp, err := parseRewardTimestamp(values.Get("timestamp"))
	if err != nil {
		return RewardCallback{}, ErrRewardSignature
	}
	if diff := v.clk.Now().Sub(timestamp); diff > rewardTimestampTolerance || diff < -rewardTimestampTolerance {
		return RewardCallback{}, ErrRewardExpired
	}
	adUnit := values.Get("ad_unit")
	if _, ok := v.adUnits[adUnit]; !ok {
		return RewardCallback{}, RewardAdUnitError{AdUnit: adUnit}
	}
	return RewardCallback{
		TransactionID: transactionID,
		UserID:        values.Get("user_id"),
		AdUnit:        adUnit,
		RewardItem:    values.Get("reward_item"),
		Timestamp:     timestamp,
	}, nil
}

// rewardQuery는 보상 콜백 쿼리를 서명 검증에 쓰는 부분으로 나눈 것입니다.
type rewardQuery struct {
	// message는 서명 대상(signature, key_id를 뺀 쌍을 받은 순서대로 이어 디코딩한 문자열)입니다.
	message string
	// values는 message를 이루는 쌍의 디코딩한 값입니다.
	values    url.Values
	signature string
	keyID     string
}

// splitRewardQuery는 원본 쿼리를 서명 대상과 signature, key_id로 나눕니다.
// signature와 key_id는 정확히 하나씩 있어야 합니다. 디코딩한 키나 값에 "&"가 있거나 키에 "="가 있으면
// 디코딩한 서명 대상에서 쌍 경계가 달라지므로(서명된 문자열을 두고 값을 숨길 수 있음) 거부합니다.
func splitRewardQuery(rawQuery string) (rewardQuery, error) {
	result := rewardQuery{values: url.Values{}}
	var signatureCount, keyIDCount int
	var messagePairs []string
	for _, pair := range strings.Split(rawQuery, "&") {
		rawKey, rawValue, _ := strings.Cut(pair, "=")
		key, err := url.QueryUnescape(rawKey)
		if err != nil {
			return rewardQuery{}, ErrRewardSignature
		}
		value, err := url.QueryUnescape(rawValue)
		if err != nil {
			return rewardQuery{}, ErrRewardSignature
		}
		switch key {
		case rewardSignatureParam:
			signatureCount++
			result.signature = value
			continue
		case rewardKeyIDParam:
			keyIDCount++
			result.keyID = value
			continue
		}
		if strings.ContainsAny(key, "&=") || strings.Contains(value, "&") {
			return rewardQuery{}, ErrRewardSignature
		}
		decodedPair := key
		if strings.Contains(pair, "=") {
			decodedPair += "=" + value
		}
		messagePairs = append(messagePairs, decodedPair)
		result.values.Add(key, value)
	}
	if signatureCount != 1 || keyIDCount != 1 || len(messagePairs) == 0 {
		return rewardQuery{}, ErrRewardSignature
	}
	result.message = strings.Join(messagePairs, "&")
	return result, nil
}

// decodeRewardSignature는 base64url 서명을 풉니다. 패딩은 있어도 없어도 받습니다(P7-12).
func decodeRewardSignature(value string) ([]byte, error) {
	if value == "" {
		return nil, ErrRewardSignature
	}
	trimmed := strings.TrimRight(value, "=")
	if len(value)-len(trimmed) > 2 {
		return nil, ErrRewardSignature
	}
	return base64.RawURLEncoding.DecodeString(trimmed)
}

// parseRewardTimestamp는 숫자 13자리 이하를 ms, 16자리를 µs로 읽습니다(P7-13). 그 밖의 형식은 오류입니다.
func parseRewardTimestamp(value string) (time.Time, error) {
	if value == "" || len(value) > 16 || (len(value) > 13 && len(value) != 16) {
		return time.Time{}, ErrRewardSignature
	}
	for _, r := range value {
		if r < '0' || r > '9' {
			return time.Time{}, ErrRewardSignature
		}
	}
	number, err := strconv.ParseInt(value, 10, 64)
	if err != nil {
		return time.Time{}, ErrRewardSignature
	}
	if len(value) == 16 {
		return time.UnixMicro(number).UTC(), nil
	}
	return time.UnixMilli(number).UTC(), nil
}

// publicKey는 key_id의 공개 키를 돌려줍니다. 캐시는 24시간 유지하고, 모르는 key_id는
// 마지막으로 받은 지 1분이 지났을 때만 다시 받습니다. 만료된 캐시를 다시 받지 못하면 오래된 키를 쓰지 않습니다(P7-11).
func (v *RewardVerifier) publicKey(ctx context.Context, keyID uint64) (*ecdsa.PublicKey, error) {
	v.mu.Lock()
	defer v.mu.Unlock()

	now := v.clk.Now()
	if v.keys == nil || now.Sub(v.fetchedAt) >= adMobKeysTTL {
		if v.lastAttemptFailed && now.Sub(v.lastAttemptAt) < adMobFailedRetryDelay {
			return nil, ErrRewardKeysUnavailable
		}
		if err := v.refreshLocked(ctx, now); err != nil {
			return nil, err
		}
	}
	if key, ok := v.keys[keyID]; ok {
		return key, nil
	}
	if now.Sub(v.lastAttemptAt) < adMobUnknownKeyRefetch {
		return nil, ErrRewardSignature
	}
	if err := v.refreshLocked(ctx, now); err != nil {
		return nil, err
	}
	if key, ok := v.keys[keyID]; ok {
		return key, nil
	}
	return nil, ErrRewardSignature
}

// adMobKeysResponse는 키 목록 응답에서 쓰는 필드입니다. keyId는 int32를 넘는 JSON 숫자입니다.
type adMobKeysResponse struct {
	Keys []struct {
		KeyID  uint64 `json:"keyId"`
		Base64 string `json:"base64"`
	} `json:"keys"`
}

// refreshLocked는 키 서버에서 키를 받아 캐시를 바꿉니다. 실패하면 캐시를 건드리지 않습니다.
// 호출자가 v.mu를 잡고 있어야 합니다.
func (v *RewardVerifier) refreshLocked(ctx context.Context, now time.Time) error {
	v.lastAttemptAt = now
	v.lastAttemptFailed = true
	ctx, cancel := context.WithTimeout(ctx, requestTimeout)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, v.keysURL, nil)
	if err != nil {
		return fmt.Errorf("%w: 요청 생성 실패: %w", ErrRewardKeysUnavailable, err)
	}
	req.Header.Set("Accept", "application/json")
	resp, err := v.client.Do(req)
	if err != nil {
		return fmt.Errorf("%w: 요청 실패: %w", ErrRewardKeysUnavailable, err)
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%w: 상태 %d", ErrRewardKeysUnavailable, resp.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxResponseBytes))
	if err != nil {
		return fmt.Errorf("%w: 응답 읽기 실패: %w", ErrRewardKeysUnavailable, err)
	}
	var parsed adMobKeysResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return fmt.Errorf("%w: 응답 형식이 올바르지 않습니다", ErrRewardKeysUnavailable)
	}

	keys := make(map[uint64]*ecdsa.PublicKey, len(parsed.Keys))
	for _, entry := range parsed.Keys {
		der, err := base64.StdEncoding.DecodeString(entry.Base64)
		if err != nil {
			continue
		}
		parsedKey, err := x509.ParsePKIXPublicKey(der)
		if err != nil {
			continue
		}
		// EC 키만 씁니다. 다른 종류의 키 항목은 버립니다.
		if ecKey, ok := parsedKey.(*ecdsa.PublicKey); ok {
			keys[entry.KeyID] = ecKey
		}
	}
	v.keys = keys
	v.fetchedAt = now
	v.lastAttemptFailed = false
	return nil
}
