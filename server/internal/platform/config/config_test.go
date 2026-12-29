package config

import (
	"log/slog"
	"reflect"
	"slices"
	"strings"
	"testing"
)

// fakeEnv는 주어진 맵을 환경 변수처럼 돌려주는 getenv를 만듭니다.
func fakeEnv(vars map[string]string) func(string) string {
	return func(key string) string { return vars[key] }
}

func TestLoad_Defaults(t *testing.T) {
	cfg, err := Load(fakeEnv(nil))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.Env != "local" {
		t.Errorf("Env = %q, want %q", cfg.Env, "local")
	}
	if cfg.Port != 8080 {
		t.Errorf("Port = %d, want 8080", cfg.Port)
	}
	if cfg.LogLevel != slog.LevelInfo {
		t.Errorf("LogLevel = %v, want %v", cfg.LogLevel, slog.LevelInfo)
	}
	if cfg.DatabaseURL != "" {
		t.Errorf("DatabaseURL = %q, want empty", cfg.DatabaseURL)
	}
	if cfg.GCPProjectID != "" {
		t.Errorf("GCPProjectID = %q, want empty", cfg.GCPProjectID)
	}
}

func TestLoad_ReadsAllValues(t *testing.T) {
	cfg, err := Load(fakeEnv(map[string]string{
		"APP_ENV":              "prod",
		"PORT":                 "9090",
		"DATABASE_URL":         "postgres://db",
		"LOG_LEVEL":            "debug",
		"GOOGLE_CLOUD_PROJECT": "myungli-prod",
	}))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.Env != "prod" || cfg.Port != 9090 || cfg.DatabaseURL != "postgres://db" ||
		cfg.LogLevel != slog.LevelDebug || cfg.GCPProjectID != "myungli-prod" {
		t.Errorf("Load() = %+v, want values from environment", cfg)
	}
}

func TestLoad_InvalidEnv(t *testing.T) {
	_, err := Load(fakeEnv(map[string]string{"APP_ENV": "dev"}))
	if err == nil || !strings.Contains(err.Error(), "APP_ENV") {
		t.Fatalf("Load() error = %v, want error mentioning APP_ENV", err)
	}
}

func TestLoad_InvalidPort(t *testing.T) {
	for _, port := range []string{"0", "65536", "-1", "abc", "80.5"} {
		_, err := Load(fakeEnv(map[string]string{"PORT": port}))
		if err == nil || !strings.Contains(err.Error(), "PORT") {
			t.Errorf("PORT=%q: Load() error = %v, want error mentioning PORT", port, err)
		}
	}
}

func TestLoad_ValidPortBoundaries(t *testing.T) {
	for _, port := range []struct {
		raw  string
		want int
	}{{"1", 1}, {"65535", 65535}} {
		cfg, err := Load(fakeEnv(map[string]string{"PORT": port.raw}))
		if err != nil {
			t.Fatalf("PORT=%q: Load() error = %v, want nil", port.raw, err)
		}
		if cfg.Port != port.want {
			t.Errorf("PORT=%q: Port = %d, want %d", port.raw, cfg.Port, port.want)
		}
	}
}

func TestLoad_InvalidLogLevel(t *testing.T) {
	_, err := Load(fakeEnv(map[string]string{"LOG_LEVEL": "verbose"}))
	if err == nil || !strings.Contains(err.Error(), "LOG_LEVEL") {
		t.Fatalf("Load() error = %v, want error mentioning LOG_LEVEL", err)
	}
}

func TestLoad_LogLevelIsCaseSensitive(t *testing.T) {
	_, err := Load(fakeEnv(map[string]string{"LOG_LEVEL": "INFO"}))
	if err == nil || !strings.Contains(err.Error(), "LOG_LEVEL") {
		t.Fatalf("Load() error = %v, want error for uppercase LOG_LEVEL", err)
	}
}

func TestLoad_EmptyPortUsesDefault(t *testing.T) {
	cfg, err := Load(fakeEnv(map[string]string{"PORT": ""}))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.Port != 8080 {
		t.Errorf("Port = %d, want 8080", cfg.Port)
	}
}

func TestLoad_CollectsAllErrors(t *testing.T) {
	_, err := Load(fakeEnv(map[string]string{"APP_ENV": "dev", "PORT": "0", "LOG_LEVEL": "verbose"}))
	if err == nil {
		t.Fatal("Load() error = nil, want joined error")
	}
	for _, name := range []string{"APP_ENV", "PORT", "LOG_LEVEL"} {
		if !strings.Contains(err.Error(), name) {
			t.Errorf("Load() error = %q, want it to mention %s", err, name)
		}
	}
}

func TestLoad_RequiresAppEnvOnCloudRun(t *testing.T) {
	tests := []struct {
		name    string
		vars    map[string]string
		wantErr bool
	}{
		{name: "서비스에서 APP_ENV 없음", vars: map[string]string{"K_SERVICE": "server"}, wantErr: true},
		{name: "Job에서 APP_ENV 없음", vars: map[string]string{"CLOUD_RUN_JOB": "server-notify"}, wantErr: true},
		{name: "공백뿐인 APP_ENV", vars: map[string]string{"K_SERVICE": "server", "APP_ENV": "  "}, wantErr: true},
		{name: "서비스에서 APP_ENV 있음", vars: map[string]string{"K_SERVICE": "server", "APP_ENV": "prod"}},
		{name: "Cloud Run 밖에서는 local 기본값", vars: map[string]string{}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg, err := Load(fakeEnv(tt.vars))
			if tt.wantErr {
				if err == nil || !strings.Contains(err.Error(), "APP_ENV가 필요합니다(Cloud Run에서 실행 중)") {
					t.Fatalf("Load() error = %v, want APP_ENV required error", err)
				}
				return
			}
			if err != nil {
				t.Fatalf("Load() error = %v", err)
			}
			if tt.vars["APP_ENV"] == "" && cfg.Env != "local" {
				t.Errorf("Env = %q, want local", cfg.Env)
			}
		})
	}
}

func TestRequireDatabase(t *testing.T) {
	if err := (Config{}).RequireDatabase(); err == nil {
		t.Error("RequireDatabase() with empty DatabaseURL error = nil, want error")
	}
	if err := (Config{DatabaseURL: "postgres://db"}).RequireDatabase(); err != nil {
		t.Errorf("RequireDatabase() with DatabaseURL error = %v, want nil", err)
	}
}

// requiredAuthVars는 LoadAuth가 반드시 요구하는 환경 변수 이름입니다.
var requiredAuthVars = []string{
	"JWT_SIGNING_KEY_ID", "JWT_SIGNING_KEY",
	"TOKEN_ENCRYPTION_KEY_ID", "TOKEN_ENCRYPTION_KEY",
	"KAKAO_APP_KEY", "KAKAO_ADMIN_KEY",
	"LINE_CHANNEL_ID", "GOOGLE_CLIENT_IDS",
	"APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APPLE_BUNDLE_ID",
	"APPLE_SERVICES_ID", "APPLE_WEB_REDIRECT_URI",
	"APP_LINK_BASE", "ANDROID_APP_PACKAGE", "ANDROID_CERT_SHA256", "ANDROID_STORE_URL",
	"WEB_ORIGIN",
}

// completeAuthEnv는 필수 변수를 모두 채운 환경을 만듭니다. 값은 "v-<이름>"입니다.
func completeAuthEnv() map[string]string {
	env := make(map[string]string, len(requiredAuthVars))
	for _, name := range requiredAuthVars {
		env[name] = "v-" + name
	}
	return env
}

func TestLoadAuth_ReadsAllValues(t *testing.T) {
	env := completeAuthEnv()
	env["JWT_PREVIOUS_KEY_ID"] = "jwt-prev-id"
	env["JWT_PREVIOUS_KEY"] = "jwt-prev"
	env["TOKEN_PREVIOUS_KEY_ID"] = "tok-prev-id"
	env["TOKEN_PREVIOUS_KEY"] = "tok-prev"

	cfg, err := LoadAuth(fakeEnv(env))
	if err != nil {
		t.Fatalf("LoadAuth() error = %v, want nil", err)
	}
	//nolint:gosec // 환경 변수 이름을 흉내 낸 테스트 값이며 실제 자격 증명이 아닙니다
	want := AuthConfig{
		JWTKeyID: "v-JWT_SIGNING_KEY_ID", JWTKeyPEM: "v-JWT_SIGNING_KEY",
		JWTPreviousKeyID: "jwt-prev-id", JWTPreviousKeyPEM: "jwt-prev",
		TokenKeyID: "v-TOKEN_ENCRYPTION_KEY_ID", TokenKey: "v-TOKEN_ENCRYPTION_KEY",
		TokenPreviousKeyID: "tok-prev-id", TokenPreviousKey: "tok-prev",
		KakaoAppKey: "v-KAKAO_APP_KEY", KakaoAdminKey: "v-KAKAO_ADMIN_KEY",
		LineChannelID: "v-LINE_CHANNEL_ID", GoogleClientIDs: []string{"v-GOOGLE_CLIENT_IDS"},
		AppleTeamID: "v-APPLE_TEAM_ID", AppleKeyID: "v-APPLE_KEY_ID",
		ApplePrivateKeyPEM: "v-APPLE_PRIVATE_KEY", AppleBundleID: "v-APPLE_BUNDLE_ID",
		AppleServicesID:     "v-APPLE_SERVICES_ID",
		AppleWebRedirectURI: "v-APPLE_WEB_REDIRECT_URI",
		AppLinkBase:         "v-APP_LINK_BASE",
		AndroidAppPackage:   "v-ANDROID_APP_PACKAGE",
		AndroidCertSHA256:   "v-ANDROID_CERT_SHA256",
		AndroidStoreURL:     "v-ANDROID_STORE_URL",
		WebOrigin:           "v-WEB_ORIGIN",
	}
	if !reflect.DeepEqual(cfg, want) {
		t.Errorf("LoadAuth() = %+v, want %+v", cfg, want)
	}
}

func TestLoadAuth_ReportsAllMissingRequired(t *testing.T) {
	if len(requiredAuthVars) != 19 {
		t.Fatalf("필수 변수 표 = %d개, want 19", len(requiredAuthVars))
	}
	_, err := LoadAuth(fakeEnv(nil))
	if err == nil {
		t.Fatal("LoadAuth() error = nil, want error")
	}
	for _, name := range requiredAuthVars {
		if !strings.Contains(err.Error(), name) {
			t.Errorf("오류에 %s가 없습니다: %v", name, err)
		}
	}
	// 대체된 옛 변수는 더 이상 요구하지 않습니다.
	if strings.Contains(err.Error(), "APPLE_CALLBACK_DEEPLINK") {
		t.Errorf("오류에 쓰지 않는 APPLE_CALLBACK_DEEPLINK가 있습니다: %v", err)
	}
}

func TestLoadAuth_WhitespaceOnlyIsMissing(t *testing.T) {
	env := completeAuthEnv()
	env["KAKAO_APP_KEY"] = " \n\t "
	env["JWT_PREVIOUS_KEY_ID"] = "  "
	env["JWT_PREVIOUS_KEY"] = "k"

	_, err := LoadAuth(fakeEnv(env))
	if err == nil {
		t.Fatal("LoadAuth() error = nil, want error")
	}
	for _, name := range []string{"KAKAO_APP_KEY", "JWT_PREVIOUS_KEY_ID"} {
		if !strings.Contains(err.Error(), name) {
			t.Errorf("오류에 %s가 없습니다: %v", name, err)
		}
	}
}

func TestLoadAuth_TrimsValues(t *testing.T) {
	env := completeAuthEnv()
	env["APPLE_TEAM_ID"] = "  TEAM01\n"

	cfg, err := LoadAuth(fakeEnv(env))
	if err != nil {
		t.Fatalf("LoadAuth() error = %v, want nil", err)
	}
	if cfg.AppleTeamID != "TEAM01" {
		t.Errorf("AppleTeamID = %q, want %q", cfg.AppleTeamID, "TEAM01")
	}
}

func TestLoadAuth_PreviousKeyNeedsBothIDAndValue(t *testing.T) {
	tests := []struct {
		name string
		set  map[string]string
		want string
	}{
		{"JWT 값만", map[string]string{"JWT_PREVIOUS_KEY": "k"}, "JWT_PREVIOUS_KEY_ID"},
		{"JWT ID만", map[string]string{"JWT_PREVIOUS_KEY_ID": "id"}, "JWT_PREVIOUS_KEY"},
		{"TOKEN 값만", map[string]string{"TOKEN_PREVIOUS_KEY": "k"}, "TOKEN_PREVIOUS_KEY_ID"},
		{"TOKEN ID만", map[string]string{"TOKEN_PREVIOUS_KEY_ID": "id"}, "TOKEN_PREVIOUS_KEY"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			env := completeAuthEnv()
			for k, v := range tt.set {
				env[k] = v
			}
			_, err := LoadAuth(fakeEnv(env))
			if err == nil || !strings.Contains(err.Error(), tt.want) {
				t.Errorf("LoadAuth() error = %v, want %s 언급", err, tt.want)
			}
		})
	}
}

func TestLoadAuth_SplitsGoogleClientIDs(t *testing.T) {
	env := completeAuthEnv()
	env["GOOGLE_CLIENT_IDS"] = " a , b ,"

	cfg, err := LoadAuth(fakeEnv(env))
	if err != nil {
		t.Fatalf("LoadAuth() error = %v, want nil", err)
	}
	if want := []string{"a", "b"}; !reflect.DeepEqual(cfg.GoogleClientIDs, want) {
		t.Errorf("GoogleClientIDs = %q, want %q", cfg.GoogleClientIDs, want)
	}
}

func TestLoadAuth_GoogleClientIDsWithoutItemsIsMissing(t *testing.T) {
	env := completeAuthEnv()
	env["GOOGLE_CLIENT_IDS"] = " , "

	_, err := LoadAuth(fakeEnv(env))
	if err == nil || !strings.Contains(err.Error(), "GOOGLE_CLIENT_IDS") {
		t.Errorf("LoadAuth() error = %v, want GOOGLE_CLIENT_IDS 언급", err)
	}
}

func TestLoadAuth_MissingLineChannelID(t *testing.T) {
	env := completeAuthEnv()
	delete(env, "LINE_CHANNEL_ID")

	_, err := LoadAuth(fakeEnv(env))
	if err == nil || !strings.Contains(err.Error(), "LINE_CHANNEL_ID") {
		t.Errorf("LoadAuth() error = %v, want LINE_CHANNEL_ID 언급", err)
	}
}

func TestLoadAuth_ErrorDoesNotContainValues(t *testing.T) {
	env := completeAuthEnv()
	env["JWT_PREVIOUS_KEY"] = "secret-value-xyz"
	delete(env, "KAKAO_APP_KEY")
	_, err := LoadAuth(fakeEnv(env))
	if err == nil {
		t.Fatal("LoadAuth() error = nil, want error")
	}
	if strings.Contains(err.Error(), "secret-value-xyz") || strings.Contains(err.Error(), "v-APPLE") {
		t.Errorf("오류에 환경 변수 값이 들어 있습니다: %v", err)
	}
}

func TestLoadEngine(t *testing.T) {
	t.Run("ENGINE_ADDR가 없으면 오류", func(t *testing.T) {
		_, err := LoadEngine(fakeEnv(nil))
		if err == nil || !strings.Contains(err.Error(), "ENGINE_ADDR가 필요합니다") {
			t.Fatalf("LoadEngine() error = %v, want ENGINE_ADDR 오류", err)
		}
	})
	t.Run("ENGINE_AUDIENCE가 https가 아니면 오류이고 값은 담지 않음", func(t *testing.T) {
		_, err := LoadEngine(fakeEnv(map[string]string{"ENGINE_ADDR": "h:443", "ENGINE_AUDIENCE": "http://x"}))
		if err == nil || !strings.Contains(err.Error(), "ENGINE_AUDIENCE") {
			t.Fatalf("LoadEngine() error = %v, want ENGINE_AUDIENCE 오류", err)
		}
		if strings.Contains(err.Error(), "http://x") {
			t.Errorf("오류 문구에 값이 들어 있습니다: %v", err)
		}
	})
	t.Run("ENGINE_AUDIENCE에 host가 없으면 오류", func(t *testing.T) {
		for _, audience := range []string{"https://", "https:///path", "engine.run.app"} {
			_, err := LoadEngine(fakeEnv(map[string]string{"ENGINE_ADDR": "h:443", "ENGINE_AUDIENCE": audience}))
			if err == nil || !strings.Contains(err.Error(), "ENGINE_AUDIENCE") {
				t.Errorf("LoadEngine(audience=%q) error = %v, want ENGINE_AUDIENCE 오류", audience, err)
			}
		}
	})
	t.Run("정상 값은 그대로", func(t *testing.T) {
		cfg, err := LoadEngine(fakeEnv(map[string]string{"ENGINE_ADDR": "engine.run.app:443", "ENGINE_AUDIENCE": "https://engine.run.app"}))
		if err != nil {
			t.Fatalf("LoadEngine() error = %v, want nil", err)
		}
		if cfg != (EngineConfig{Addr: "engine.run.app:443", Audience: "https://engine.run.app"}) {
			t.Errorf("LoadEngine() = %+v", cfg)
		}
	})
	t.Run("APP_ENV가 local이 아니면 ENGINE_AUDIENCE가 필요함", func(t *testing.T) {
		for _, env := range []string{"staging", "prod"} {
			_, err := LoadEngine(fakeEnv(map[string]string{"APP_ENV": env, "ENGINE_ADDR": "engine.run.app:443"}))
			if err == nil || !strings.Contains(err.Error(), "ENGINE_AUDIENCE가 필요합니다") {
				t.Errorf("LoadEngine(APP_ENV=%s) error = %v, want ENGINE_AUDIENCE 필수 오류", env, err)
			}
		}
	})
	t.Run("APP_ENV가 local이면 audience 없이도 정상", func(t *testing.T) {
		_, err := LoadEngine(fakeEnv(map[string]string{"APP_ENV": "local", "ENGINE_ADDR": "localhost:50051"}))
		if err != nil {
			t.Errorf("LoadEngine() error = %v, want nil", err)
		}
	})
	t.Run("audience 없이도 정상", func(t *testing.T) {
		cfg, err := LoadEngine(fakeEnv(map[string]string{"ENGINE_ADDR": "localhost:50051"}))
		if err != nil || cfg.Audience != "" || cfg.Addr != "localhost:50051" {
			t.Errorf("LoadEngine() = %+v, %v", cfg, err)
		}
	})
}

func TestLoadAppCheck(t *testing.T) {
	t.Run("APP_ENV가 local이면 비어 있어도 됨", func(t *testing.T) {
		for _, env := range []map[string]string{nil, {"APP_ENV": "local"}} {
			cfg, err := LoadAppCheck(fakeEnv(env))
			if err != nil || cfg.ProjectNumber != "" {
				t.Errorf("LoadAppCheck(%v) = %+v, %v, want 빈 값과 nil 오류", env, cfg, err)
			}
		}
	})
	t.Run("staging·prod에서 비면 오류", func(t *testing.T) {
		for _, appEnv := range []string{"staging", "prod"} {
			_, err := LoadAppCheck(fakeEnv(map[string]string{"APP_ENV": appEnv}))
			if err == nil || !strings.Contains(err.Error(), "FIREBASE_PROJECT_NUMBER") {
				t.Errorf("LoadAppCheck(APP_ENV=%s) error = %v, want FIREBASE_PROJECT_NUMBER 오류", appEnv, err)
			}
		}
	})
	t.Run("숫자만이 아니면 오류이고 값은 담지 않음", func(t *testing.T) {
		for _, number := range []string{"12ab", "projects/123", "-1", "1 2"} {
			_, err := LoadAppCheck(fakeEnv(map[string]string{"APP_ENV": "prod", "FIREBASE_PROJECT_NUMBER": number}))
			if err == nil || !strings.Contains(err.Error(), "FIREBASE_PROJECT_NUMBER") {
				t.Errorf("LoadAppCheck(%q) error = %v, want FIREBASE_PROJECT_NUMBER 오류", number, err)
				continue
			}
			if strings.Contains(err.Error(), number) {
				t.Errorf("오류 문구에 값이 들어 있습니다: %v", err)
			}
		}
	})
	t.Run("local에서도 값이 있으면 숫자만이어야 함", func(t *testing.T) {
		_, err := LoadAppCheck(fakeEnv(map[string]string{"FIREBASE_PROJECT_NUMBER": "abc"}))
		if err == nil {
			t.Error("LoadAppCheck() error = nil, want 오류")
		}
	})
	t.Run("정상 값은 공백을 지워 그대로", func(t *testing.T) {
		cfg, err := LoadAppCheck(fakeEnv(map[string]string{"APP_ENV": "prod", "FIREBASE_PROJECT_NUMBER": " 123456789012\n"}))
		if err != nil || cfg.ProjectNumber != "123456789012" {
			t.Errorf("LoadAppCheck() = %+v, %v", cfg, err)
		}
	})
	t.Run("APP_CHECK_APP_IDS는 쉼표 목록으로 읽고 비면 빈 목록", func(t *testing.T) {
		cfg, err := LoadAppCheck(fakeEnv(map[string]string{"APP_CHECK_APP_IDS": " a , b ,"}))
		if err != nil || !slices.Equal(cfg.AppIDs, []string{"a", "b"}) {
			t.Errorf("LoadAppCheck() = %+v, %v, want AppIDs [a b]", cfg, err)
		}
		cfg, err = LoadAppCheck(fakeEnv(nil))
		if err != nil || len(cfg.AppIDs) != 0 {
			t.Errorf("LoadAppCheck() = %+v, %v, want 빈 AppIDs", cfg, err)
		}
	})
}

func TestLoadRateLimit(t *testing.T) {
	t.Run("APP_ENV가 local이면 비었을 때 개발용 고정 키", func(t *testing.T) {
		for _, env := range []map[string]string{nil, {"APP_ENV": "local"}} {
			cfg, err := LoadRateLimit(fakeEnv(env))
			if err != nil || string(cfg.HashKey) != localRateLimitHashKey {
				t.Errorf("LoadRateLimit(%v) = %v, want 개발용 고정 키와 nil 오류", env, err)
			}
		}
		if len(localRateLimitHashKey) < 32 {
			t.Errorf("개발용 고정 키 길이 = %d, want 32 이상", len(localRateLimitHashKey))
		}
	})
	t.Run("staging·prod에서 비면 오류", func(t *testing.T) {
		for _, appEnv := range []string{"staging", "prod"} {
			_, err := LoadRateLimit(fakeEnv(map[string]string{"APP_ENV": appEnv}))
			if err == nil || !strings.Contains(err.Error(), "RATE_LIMIT_HASH_KEY") {
				t.Errorf("LoadRateLimit(APP_ENV=%s) error = %v, want RATE_LIMIT_HASH_KEY 오류", appEnv, err)
			}
		}
	})
	t.Run("31바이트면 오류이고 값은 담지 않음", func(t *testing.T) {
		short := strings.Repeat("k", 31)
		for _, appEnv := range []string{"local", "staging"} {
			_, err := LoadRateLimit(fakeEnv(map[string]string{"APP_ENV": appEnv, "RATE_LIMIT_HASH_KEY": short}))
			if err == nil || err.Error() != "RATE_LIMIT_HASH_KEY는 32바이트 이상이어야 합니다" {
				t.Errorf("LoadRateLimit(APP_ENV=%s, 31바이트) error = %v", appEnv, err)
				continue
			}
			if strings.Contains(err.Error(), short) {
				t.Errorf("오류 문구에 값이 들어 있습니다: %v", err)
			}
		}
	})
	t.Run("32바이트면 그대로", func(t *testing.T) {
		key := strings.Repeat("k", 32)
		cfg, err := LoadRateLimit(fakeEnv(map[string]string{"APP_ENV": "prod", "RATE_LIMIT_HASH_KEY": key}))
		if err != nil || string(cfg.HashKey) != key {
			t.Errorf("LoadRateLimit(32바이트) = %v, want 그 값과 nil 오류", err)
		}
	})
}

func TestLoadAppVersions(t *testing.T) {
	t.Run("비어 있으면 둘 다 0.0.0", func(t *testing.T) {
		cfg, err := LoadAppVersions(fakeEnv(nil))
		want := AppVersionConfig{MinIOS: "0.0.0", MinAndroid: "0.0.0", RecommendedIOS: "0.0.0", RecommendedAndroid: "0.0.0"}
		if err != nil || cfg != want {
			t.Errorf("LoadAppVersions() = %+v, %v, want 모두 0.0.0, nil", cfg, err)
		}
	})
	t.Run("권장 버전은 최소 버전과 따로 읽고, 최소보다 낮아도 오류가 아님", func(t *testing.T) {
		cfg, err := LoadAppVersions(fakeEnv(map[string]string{
			"APP_MIN_VERSION_IOS": "1.0.1", "APP_RECOMMENDED_VERSION_IOS": "1.0.0", "APP_RECOMMENDED_VERSION_ANDROID": " 1.2.0\n",
		}))
		want := AppVersionConfig{MinIOS: "1.0.1", MinAndroid: "0.0.0", RecommendedIOS: "1.0.0", RecommendedAndroid: "1.2.0"}
		if err != nil || cfg != want {
			t.Errorf("LoadAppVersions() = %+v, %v, want %+v, nil", cfg, err, want)
		}
	})
	t.Run("semver는 그대로이고 공백은 지움", func(t *testing.T) {
		cfg, err := LoadAppVersions(fakeEnv(map[string]string{"APP_MIN_VERSION_IOS": " 1.2.3\n", "APP_MIN_VERSION_ANDROID": "10.0.12"}))
		if err != nil || cfg.MinIOS != "1.2.3" || cfg.MinAndroid != "10.0.12" {
			t.Errorf("LoadAppVersions() = %+v, %v, want 1.2.3·10.0.12, nil", cfg, err)
		}
	})
	t.Run("semver가 아니면 변수 이름만 담은 오류", func(t *testing.T) {
		for _, raw := range []string{"1.2", "1.2.3.4", "v1.2.3", "1.2.x", "1.2.3-beta", "01.2.3", "-1.0.0"} {
			for _, name := range []string{"APP_MIN_VERSION_ANDROID", "APP_RECOMMENDED_VERSION_IOS"} {
				_, err := LoadAppVersions(fakeEnv(map[string]string{name: raw}))
				if err == nil || !strings.Contains(err.Error(), name) || strings.Contains(err.Error(), raw) {
					t.Errorf("LoadAppVersions(%s=%q) error = %v, want 변수 이름만 담은 오류", name, raw, err)
				}
			}
		}
	})
	t.Run("둘 다 틀리면 모두 알림", func(t *testing.T) {
		_, err := LoadAppVersions(fakeEnv(map[string]string{"APP_MIN_VERSION_IOS": "x", "APP_MIN_VERSION_ANDROID": "y"}))
		if err == nil || !strings.Contains(err.Error(), "APP_MIN_VERSION_IOS") || !strings.Contains(err.Error(), "APP_MIN_VERSION_ANDROID") {
			t.Errorf("error = %v, want 두 변수 이름", err)
		}
	})
}

func TestLoadBilling_RewardedAdUnits(t *testing.T) {
	t.Run("쉼표 목록을 나눠 공백과 빈 항목을 뺀다", func(t *testing.T) {
		cfg, err := LoadBilling(fakeEnv(map[string]string{"ADMOB_REWARDED_AD_UNITS": "5621087138, 8889414159,"}))
		if err != nil {
			t.Fatalf("LoadBilling 오류: %v", err)
		}
		if want := []string{"5621087138", "8889414159"}; !slices.Equal(cfg.RewardedAdUnits, want) {
			t.Errorf("RewardedAdUnits = %v, want %v", cfg.RewardedAdUnits, want)
		}
	})
	t.Run("비어 있어도 통과한다(결제 필수 값이 아님)", func(t *testing.T) {
		cfg, err := LoadBilling(fakeEnv(map[string]string{"APP_ENV": "staging"}))
		if err != nil || len(cfg.RewardedAdUnits) != 0 {
			t.Errorf("LoadBilling = %+v, %v, want 빈 목록과 nil 오류", cfg, err)
		}
	})
	t.Run("숫자가 아닌 항목은 값 없이 오류", func(t *testing.T) {
		_, err := LoadBilling(fakeEnv(map[string]string{"ADMOB_REWARDED_AD_UNITS": "5621087138,56a"}))
		want := "ADMOB_REWARDED_AD_UNITS는 숫자 광고 단위 id 목록이어야 합니다"
		if err == nil || err.Error() != want {
			t.Errorf("error = %v, want %q", err, want)
		}
	})
}

func TestLoadBilling(t *testing.T) {
	full := map[string]string{
		"APP_ENV":                 "staging",
		"REVENUECAT_PROJECT_ID":   "proj_test",
		"REVENUECAT_API_KEY":      "sk_test_secret",
		"REVENUECAT_WEBHOOK_AUTH": "Bearer webhook_secret",
		"AD_FREE_PRODUCT_IDS":     " test.ad_free.month=ad_free_1m , test.ad_free.android = ad_free_1m ,",
	}
	with := func(overrides map[string]string) map[string]string {
		vars := map[string]string{}
		for k, v := range full {
			vars[k] = v
		}
		for k, v := range overrides {
			vars[k] = v
		}
		return vars
	}

	t.Run("local에서 모두 비면 통과하고 Configured는 false", func(t *testing.T) {
		for _, env := range []map[string]string{nil, {"APP_ENV": "local"}} {
			cfg, err := LoadBilling(fakeEnv(env))
			if err != nil || cfg.Configured() {
				t.Errorf("LoadBilling(%v) = %+v, %v, want 미설정과 nil 오류", env, cfg, err)
			}
		}
	})
	t.Run("staging에서 넷 다 비면 통과하고 Configured는 false(결제 꺼짐, #654)", func(t *testing.T) {
		cfg, err := LoadBilling(fakeEnv(map[string]string{"APP_ENV": "staging"}))
		if err != nil || cfg.Configured() {
			t.Errorf("LoadBilling(staging, 모두 빔) = %+v, %v, want 미설정과 nil 오류", cfg, err)
		}
	})
	t.Run("prod에서 넷 다 비면 오류", func(t *testing.T) {
		_, err := LoadBilling(fakeEnv(map[string]string{"APP_ENV": "prod"}))
		if err == nil || !strings.Contains(err.Error(), "REVENUECAT_PROJECT_ID") {
			t.Errorf("LoadBilling(prod, 모두 빔) error = %v, want 변수 이름을 담은 오류", err)
		}
	})
	t.Run("staging에서 하나라도 비면 오류이고 변수 이름만 담음", func(t *testing.T) {
		for _, name := range []string{"REVENUECAT_PROJECT_ID", "REVENUECAT_API_KEY", "REVENUECAT_WEBHOOK_AUTH", "AD_FREE_PRODUCT_IDS"} {
			_, err := LoadBilling(fakeEnv(with(map[string]string{name: " "})))
			if err == nil || !strings.Contains(err.Error(), name) {
				t.Errorf("LoadBilling(%s 비움) error = %v, want 변수 이름을 담은 오류", name, err)
				continue
			}
			for _, secret := range []string{"sk_test_secret", "webhook_secret", "proj_test", "test.ad_free.month"} {
				if strings.Contains(err.Error(), secret) {
					t.Errorf("오류 문구에 값이 들어 있습니다: %v", err)
				}
			}
		}
	})
	t.Run("쉼표 목록은 공백과 빈 항목을 지움", func(t *testing.T) {
		cfg, err := LoadBilling(fakeEnv(full))
		want := map[string]string{"test.ad_free.month": "ad_free_1m", "test.ad_free.android": "ad_free_1m"}
		if err != nil || !reflect.DeepEqual(cfg.AdFreeProducts, want) {
			t.Errorf("LoadBilling() = %+v, %v, want 상품 %v", cfg, err, want)
		}
		if !cfg.Configured() || cfg.RevenueCatAPIKey != "sk_test_secret" || cfg.RevenueCatWebhookAuth != "Bearer webhook_secret" || cfg.RevenueCatProjectID != "proj_test" {
			t.Errorf("LoadBilling() = %+v, want 값이 채워지고 Configured true", cfg)
		}
	})
	t.Run("쉼표뿐인 목록은 비어 있는 것으로 봄", func(t *testing.T) {
		_, err := LoadBilling(fakeEnv(with(map[string]string{"AD_FREE_PRODUCT_IDS": " , ,"})))
		if err == nil || !strings.Contains(err.Error(), "AD_FREE_PRODUCT_IDS") {
			t.Errorf("error = %v, want AD_FREE_PRODUCT_IDS 오류", err)
		}
	})
	t.Run("상품 항목은 RevenueCat id=스토어 상품 식별자 쌍이고 틀리면 값 없이 오류(S166)", func(t *testing.T) {
		for _, raw := range []string{"test.ad_free.month", "test.ad_free.month=", "=ad_free_1m", "a=b=c", "a b=ad_free_1m", "a=x,a=y"} {
			_, err := LoadBilling(fakeEnv(with(map[string]string{"AD_FREE_PRODUCT_IDS": raw})))
			if err == nil || !strings.Contains(err.Error(), "AD_FREE_PRODUCT_IDS") {
				t.Errorf("LoadBilling(%q) error = %v, want AD_FREE_PRODUCT_IDS 형식 오류", raw, err)
				continue
			}
			if strings.Contains(err.Error(), "ad_free_1m") || strings.Contains(err.Error(), "test.ad_free.month") {
				t.Errorf("오류 문구에 값이 들어 있습니다: %v", err)
			}
		}
		cfg, err := LoadBilling(fakeEnv(with(map[string]string{"AD_FREE_PRODUCT_IDS": "prod2559315a97=ad_free_1m,prod083797223e=sub.monthly:base-plan"})))
		if err != nil || cfg.AdFreeProducts["prod083797223e"] != "sub.monthly:base-plan" {
			t.Errorf("LoadBilling(Play 구독 식별자) = %+v, %v, want 쌍점 허용", cfg, err)
		}
	})
}

var revocationEnvNames = []string{
	"TOKEN_ENCRYPTION_KEY_ID", "TOKEN_ENCRYPTION_KEY", "KAKAO_ADMIN_KEY",
	"APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY",
}

func revocationEnv() map[string]string {
	env := map[string]string{}
	for _, name := range revocationEnvNames {
		env[name] = "v-" + name
	}
	return env
}

func getenvOf(env map[string]string) func(string) string {
	return func(name string) string { return env[name] }
}

// JWT 서명 키·카카오 앱 키·LINE 같은 무관한 값이 없어도 성공합니다.
func TestLoadRevocation_ReadsOnlyWhatItNeeds(t *testing.T) {
	cfg, err := LoadRevocation(getenvOf(revocationEnv()))
	if err != nil {
		t.Fatalf("LoadRevocation: %v", err)
	}
	//nolint:gosec // 환경 변수 이름을 흉내 낸 테스트 값이며 실제 자격 증명이 아닙니다
	want := RevocationConfig{
		TokenKeyID: "v-TOKEN_ENCRYPTION_KEY_ID", TokenKey: "v-TOKEN_ENCRYPTION_KEY",
		KakaoAdminKey: "v-KAKAO_ADMIN_KEY",
		AppleTeamID:   "v-APPLE_TEAM_ID", AppleKeyID: "v-APPLE_KEY_ID", ApplePrivateKeyPEM: "v-APPLE_PRIVATE_KEY",
	}
	if cfg != want {
		t.Errorf("cfg = %+v, want %+v", cfg, want)
	}
}

func TestLoadRevocation_ReportsAllMissingRequired(t *testing.T) {
	_, err := LoadRevocation(getenvOf(map[string]string{}))
	if err == nil {
		t.Fatal("오류가 없습니다")
	}
	for _, name := range revocationEnvNames {
		if !strings.Contains(err.Error(), name) {
			t.Errorf("오류에 %s 없음: %v", name, err)
		}
	}
}

func TestLoadRevocation_EachRequiredValueMatters(t *testing.T) {
	for _, name := range revocationEnvNames {
		env := revocationEnv()
		env[name] = "  \n"

		_, err := LoadRevocation(getenvOf(env))

		if err == nil || !strings.Contains(err.Error(), name) {
			t.Errorf("%s가 비었는데 오류 = %v", name, err)
		}
	}
}

func TestLoadRevocation_PreviousKeyNeedsBothIDAndValue(t *testing.T) {
	env := revocationEnv()
	env["TOKEN_PREVIOUS_KEY_ID"] = "old"
	if _, err := LoadRevocation(getenvOf(env)); err == nil {
		t.Fatal("이전 키 ID만 있는데 오류가 없습니다")
	}

	env["TOKEN_PREVIOUS_KEY"] = "old-key"
	cfg, err := LoadRevocation(getenvOf(env))
	if err != nil || cfg.TokenPreviousKeyID != "old" {
		t.Errorf("cfg = %+v, err = %v", cfg, err)
	}
}

func TestLoadRevocation_ErrorDoesNotContainValues(t *testing.T) {
	env := revocationEnv()
	env["KAKAO_ADMIN_KEY"] = ""

	_, err := LoadRevocation(getenvOf(env))

	if err == nil || strings.Contains(err.Error(), "v-TOKEN_ENCRYPTION_KEY") {
		t.Errorf("오류에 값이 들어 있거나 오류가 없습니다: %v", err)
	}
}

func TestLoad_ReadsCloudSQLInstance(t *testing.T) {
	cfg, err := Load(fakeEnv(map[string]string{"CLOUD_SQL_INSTANCE": "myungli-diary:asia-northeast3:myungli-pg"}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.CloudSQLInstance != "myungli-diary:asia-northeast3:myungli-pg" {
		t.Errorf("CloudSQLInstance = %q", cfg.CloudSQLInstance)
	}
}

// 문의 메일 키가 없으면 끈 채 읽고, 받는 주소는 기본값입니다(S134).
func TestLoadSupport_DisabledWithoutKey(t *testing.T) {
	cfg, err := LoadSupport(fakeEnv(map[string]string{"APP_ENV": "prod"}))
	if err != nil {
		t.Fatalf("LoadSupport() error = %v, want nil", err)
	}
	if cfg.Configured() {
		t.Error("Configured() = true, want false")
	}
	if cfg.To != "support@myungli-diary.app" {
		t.Errorf("To = %q, want support@myungli-diary.app", cfg.To)
	}
}

// 키가 있으면 보내는 주소가 필요하고 두 주소를 검사합니다. 오류에 키 값을 담지 않습니다.
func TestLoadSupport_ValidatesAddresses(t *testing.T) {
	ok, err := LoadSupport(fakeEnv(map[string]string{"RESEND_API_KEY": "re_x", "SUPPORT_MAIL_FROM": "명리일기 <noreply@myungli-diary.app>"}))
	if err != nil || !ok.Configured() || ok.From != "명리일기 <noreply@myungli-diary.app>" {
		t.Fatalf("LoadSupport() = %+v, %v", ok.From, err)
	}
	for name, env := range map[string]map[string]string{
		"보내는 주소 없음":   {"RESEND_API_KEY": "re_x"},
		"보내는 주소 형식":   {"RESEND_API_KEY": "re_x", "SUPPORT_MAIL_FROM": "noreply"},
		"받는 주소 표시 이름": {"SUPPORT_MAIL_TO": "Support <support@myungli-diary.app>"},
		"받는 주소 형식":    {"SUPPORT_MAIL_TO": "support"},
	} {
		_, err := LoadSupport(fakeEnv(env))
		if err == nil {
			t.Errorf("%s: error = nil, want error", name)
			continue
		}
		if strings.Contains(err.Error(), "re_x") {
			t.Errorf("%s: 오류에 키 값이 있음: %v", name, err)
		}
	}
}

func TestLoadLegalBusiness(t *testing.T) {
	const valid = `{"ko":{"name":"상호","representative":"대표","address":"주소","registrationNumber":"1","mailOrderNumber":"2"},` +
		`"en":{"name":"Name","representative":"Rep","address":"Addr","registrationNumber":"1","mailOrderNumber":"2"},` +
		`"ja":{"name":"商号","representative":"代表","address":"住所","registrationNumber":"1","mailOrderNumber":"2"}}`

	t.Run("local은 비워 둘 수 있음", func(t *testing.T) {
		business, err := LoadLegalBusiness(fakeEnv(nil))
		if err != nil || business != nil {
			t.Errorf("LoadLegalBusiness() = %v, %v, want nil, nil", business, err)
		}
	})
	t.Run("배포 환경은 필수", func(t *testing.T) {
		_, err := LoadLegalBusiness(fakeEnv(map[string]string{"APP_ENV": "staging"}))
		if err == nil || !strings.Contains(err.Error(), "LEGAL_BUSINESS_INFO가 필요합니다") {
			t.Errorf("LoadLegalBusiness() error = %v, want 필요 오류", err)
		}
	})
	t.Run("값 읽기", func(t *testing.T) {
		business, err := LoadLegalBusiness(fakeEnv(map[string]string{"APP_ENV": "prod", "LEGAL_BUSINESS_INFO": valid}))
		if err != nil {
			t.Fatalf("LoadLegalBusiness() error = %v", err)
		}
		if got := business["ja"].Name; got != "商号" {
			t.Errorf("ja name = %q, want 商号", got)
		}
	})
	t.Run("형식 오류에 값을 담지 않음", func(t *testing.T) {
		_, err := LoadLegalBusiness(fakeEnv(map[string]string{"LEGAL_BUSINESS_INFO": `{"ko":{"name":"비밀상호"}}`}))
		if err == nil || strings.Contains(err.Error(), "비밀상호") {
			t.Errorf("LoadLegalBusiness() error = %v, want 값 없는 오류", err)
		}
	})
}

func TestLoadOps(t *testing.T) {
	const audience = "/projects/1/locations/asia-northeast3/services/server-ops"
	tests := []struct {
		name    string
		env     map[string]string
		wantErr string // 비면 성공
		wantDev string
	}{
		{name: "배포 환경", env: deployedOps(nil)},
		{name: "배포 환경 audience 없음", env: deployedOps(map[string]string{"APP_ENV": "prod", "IAP_AUDIENCE": ""}), wantErr: "IAP_AUDIENCE"},
		{name: "배포 환경 운영자 파일 없음", env: deployedOps(map[string]string{"OPS_OPERATORS_FILE": ""}), wantErr: "OPS_OPERATORS_FILE"},
		{name: "배포 환경에 운영자 환경 변수", env: deployedOps(map[string]string{"OPS_OPERATORS": "a@x.com"}), wantErr: "OPS_OPERATORS"},
		{name: "배포 환경 DB 사용자 하나 빠짐", env: deployedOps(map[string]string{"DB_MIGRATOR_USER": ""}), wantErr: "DB_MIGRATOR_USER"},
		{name: "local 운영자 파일과 환경 변수 둘 다", env: map[string]string{"OPS_DEV_IDENTITY": "d@x.com,sub-1", "OPS_OPERATORS": "a@x.com", "OPS_OPERATORS_FILE": "/x"}, wantErr: "OPS_OPERATORS_FILE"},
		{name: "local DB 사용자 일부만", env: map[string]string{"OPS_DEV_IDENTITY": "d@x.com,sub-1", "DB_RUNTIME_USER": "rt"}, wantErr: "DB_RUNTIME_USER"},
		{name: "Cloud Run(K_SERVICE)에서 고정 신원", env: map[string]string{"K_SERVICE": "server-ops", "OPS_DEV_IDENTITY": "d@x.com,sub-1"}, wantErr: "K_SERVICE"},
		{name: "local 고정 신원", env: map[string]string{"OPS_DEV_IDENTITY": " Dev@X.com , sub-1 "}, wantDev: "dev@x.com"},
		{name: "local 고정 신원도 없고 audience도 없음", env: map[string]string{}, wantErr: "IAP_AUDIENCE"},
		{name: "local이 아닌데 고정 신원", env: map[string]string{"APP_ENV": "staging", "IAP_AUDIENCE": audience, "OPS_DEV_IDENTITY": "d@x.com,s"}, wantErr: "OPS_DEV_IDENTITY"},
		{name: "쉼표 없음", env: map[string]string{"OPS_DEV_IDENTITY": "d@x.com"}, wantErr: "OPS_DEV_IDENTITY"},
		{name: "sub 비어 있음", env: map[string]string{"OPS_DEV_IDENTITY": "d@x.com, "}, wantErr: "OPS_DEV_IDENTITY"},
		{name: "메일 비어 있음", env: map[string]string{"OPS_DEV_IDENTITY": ",sub-9"}, wantErr: "OPS_DEV_IDENTITY"},
		{name: "쉼표 둘", env: map[string]string{"OPS_DEV_IDENTITY": "d@x.com,s,t"}, wantErr: "OPS_DEV_IDENTITY"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg, err := LoadOps(fakeEnv(tt.env))
			if tt.wantErr != "" {
				if err == nil || !strings.Contains(err.Error(), tt.wantErr) {
					t.Fatalf("LoadOps() error = %v, want %q 포함", err, tt.wantErr)
				}
				if v := tt.env["OPS_DEV_IDENTITY"]; v != "" && strings.Contains(err.Error(), v) {
					t.Errorf("오류에 값이 들어 있습니다: %v", err)
				}
				return
			}
			if err != nil {
				t.Fatalf("LoadOps() error = %v", err)
			}
			if tt.wantDev == "" && cfg.DevIdentity != nil {
				t.Errorf("DevIdentity = %+v, want nil", cfg.DevIdentity)
			}
			if tt.wantDev != "" && (cfg.DevIdentity == nil || cfg.DevIdentity.Email != tt.wantDev || cfg.DevIdentity.Subject != "sub-1") {
				t.Errorf("DevIdentity = %+v, want email %q sub sub-1", cfg.DevIdentity, tt.wantDev)
			}
		})
	}
}

// deployedOps는 staging의 올바른 운영 서버 설정에 override를 덮은 값입니다. 빈 문자열은 그 변수를 비웁니다.
func deployedOps(override map[string]string) map[string]string {
	env := map[string]string{
		"APP_ENV":            "staging",
		"IAP_AUDIENCE":       "/projects/1/locations/asia-northeast3/services/server-ops",
		"OPS_OPERATORS_FILE": "/secrets/ops/operators",
		"DB_MIGRATOR_USER":   "migrator",
		"DB_RUNTIME_USER":    "runtime",
		"DB_OPS_USER":        "ops",
	}
	for key, value := range override {
		env[key] = value
	}
	return env
}

func TestLoadOps_FileAndDBUsers(t *testing.T) {
	cfg, err := LoadOps(fakeEnv(deployedOps(map[string]string{"OPS_OPERATORS_FILE": " /secrets/ops/operators\n", "DB_OPS_USER": " ops "})))
	if err != nil {
		t.Fatal(err)
	}
	if cfg.OperatorsFile != "/secrets/ops/operators" {
		t.Errorf("OperatorsFile = %q", cfg.OperatorsFile)
	}
	want := OpsDBUsers{Migrator: "migrator", Runtime: "runtime", Ops: "ops"}
	if cfg.DBUsers != want {
		t.Errorf("DBUsers = %+v, want %+v", cfg.DBUsers, want)
	}
	if !cfg.DBUsers.Set() {
		t.Error("DBUsers.Set() = false")
	}
	local, err := LoadOps(fakeEnv(map[string]string{"OPS_DEV_IDENTITY": "d@x.com,sub-1"}))
	if err != nil {
		t.Fatal(err)
	}
	if local.DBUsers.Set() {
		t.Error("local에서 DB 사용자를 비우면 Set() = false여야 합니다")
	}
}

func TestLoadOps_TrimsOperators(t *testing.T) {
	cfg, err := LoadOps(fakeEnv(map[string]string{"IAP_AUDIENCE": "a", "OPS_OPERATORS": "  a@x.com,b@x.com\n"}))
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Operators != "a@x.com,b@x.com" {
		t.Errorf("Operators = %q", cfg.Operators)
	}
}
