// 생성 코드: npm run gen:api. 손으로 고치지 않습니다.

import type { UnknownEnumValue } from '../open-enum';

export interface paths {
  '/v1/auth/kakao': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 카카오 로그인
     * @description 카카오 OIDC `id_token`과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 처음 보는 계정이면 새로 만듭니다. 클라이언트 IP별 분당 60회를 넘으면 429 `rate_limited`입니다.
     */
    post: operations['loginKakao'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/apple': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Apple 로그인
     * @description Apple `identity_token`(`idToken`), `authorization_code`, nonce 원문을 검증하고 자체 토큰을 발급합니다.
     *     iOS 전용입니다. Android는 `appleCallback`과 `completeAppleWebLogin`을 씁니다.
     *     클라이언트 IP별 분당 60회를 넘으면 429 `rate_limited`입니다.
     */
    post: operations['loginApple'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/apple/callback': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Apple 웹 로그인 콜백 (Android)
     * @description Android의 Apple 웹 흐름에서 Apple이 form_post로 부르는 주소입니다. app이 직접 부르지 않습니다.
     *     server는 Apple의 값을 직접 검증하고 일회용 교환 코드를 만든 뒤 app link로 303 이동시킵니다. app은 그 교환 코드로 `completeAppleWebLogin`을 부릅니다.
     *     form 필드 이름은 Apple이 정한 그대로입니다.
     *     Apple의 `code`·`id_token`·`user`는 Location에 넘기지 않습니다. `state`가 없거나 비어 있으면 400입니다.
     */
    post: operations['appleCallback'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/apple/web': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Apple 웹 로그인 완료 (Android)
     * @description `appleCallback`이 app link로 넘긴 교환 코드와 nonce 원문으로 자체 토큰을 발급합니다.
     *     교환 코드는 일회용이고 수명이 2분입니다. nonce가 틀려도 교환 코드는 소진되지 않습니다.
     *     교환 코드가 없거나 만료됐거나 이미 썼거나 nonce가 맞지 않으면 401 `auth.exchange_invalid`이며, 이 경우들을 구분하지 않습니다.
     *     클라이언트 IP별 분당 60회를 넘으면 429 `rate_limited`입니다.
     */
    post: operations['completeAppleWebLogin'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/line': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * LINE 로그인
     * @description LINE OIDC `id_token`과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 흐름은 `loginKakao`와 같습니다. 처음 보는 인증 계정이면 유저 계정을 새로 만듭니다. 삭제한 유저 계정의 인증 계정은 남지 않으므로 같은 인증 계정으로 다시 로그인하면 새 유저 계정입니다. 클라이언트 IP별 분당 60회를 넘으면 429 `rate_limited`입니다.
     */
    post: operations['loginLine'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/google': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Google 로그인
     * @description Google OIDC `id_token`과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 흐름은 `loginKakao`와 같습니다. 처음 보는 인증 계정이면 유저 계정을 새로 만듭니다. 삭제한 유저 계정의 인증 계정은 남지 않으므로 같은 인증 계정으로 다시 로그인하면 새 유저 계정입니다. 클라이언트 IP별 분당 60회를 넘으면 429 `rate_limited`입니다.
     */
    post: operations['loginGoogle'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/refresh': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 토큰 갱신
     * @description refresh token을 새 토큰 쌍으로 바꿉니다. 이미 쓴 refresh token이 첫 사용 뒤 30초 안에 다시 오고 그 다음 token이 아직 쓰이지 않았으면 응답 유실 재시도로 보고 새 토큰 쌍을 줍니다(앞서 준 토큰은 폐기). 이렇게 대체된 토큰이 다시 오거나 그 밖의 재사용이면 탈취로 보고 family 전체를 폐기합니다(401 `auth.refresh_reused`).
     */
    post: operations['refreshToken'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/auth/logout': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 로그아웃
     * @description 보낸 refresh token의 family를 폐기합니다. 모르는 refresh token이나 다른 계정의 refresh token이면 아무것도 하지 않고 204입니다.
     *     폐기한 로그인 세션이 등록한 알림 기기는 비활성으로 바뀌어 알림이 멈춥니다(D157 ④). 고른 알림 설정은 기기에 남습니다.
     *     `deleteDevice`를 먼저 부르지 않아도 되고, 옛 앱처럼 부르면 그 기기가 먼저 비활성으로 바뀝니다.
     */
    post: operations['logout'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 내 정보
     * @description 유저 계정 id, 동의 필요 여부와 동의할 문서, 프로필 유무, 권한(광고 제거·근거 열람) 상태를 돌려줍니다. 약관 동의 전에도 부를 수 있습니다.
     */
    get: operations['getMe'];
    put?: never;
    post?: never;
    /**
     * 계정 삭제 요청
     * @description 유저 계정을 바로 삭제합니다. 삭제 대기 기간이 없고 되돌릴 수 없습니다. 그 유저 계정의 프로필, 기록(일기·일정·날짜 기록·반응), 인증 계정 연결, 세션을 지웁니다. 구매와 결제 기록은 법정 보관을 위해 지운 유저 계정 앞으로 남고, 반응은 지우기 전에 유저 계정과 끊긴 문장별 집계에 더합니다.
     *     카카오·Apple 제공자 허가는 server가 취소를 시도하며, 실패해도 삭제는 성공입니다. LINE·Google 제공자 허가는 server도 app도 취소하지 않습니다(D95).
     *     같은 인증 계정으로 다시 로그인하면 새 유저 계정이 만들어집니다. 이미 삭제된 유저 계정의 access token은 401입니다.
     */
    delete: operations['deleteMe'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/identities': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 연결된 로그인 제공자 목록
     * @description 현재 계정에 붙은 로그인 제공자를 붙인 순서로 돌려줍니다. 제공자 사용자 id(`subject`)는 내보내지 않습니다.
     */
    get: operations['listIdentities'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/identities/{provider}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        provider: components['schemas']['LoginProvider'];
      };
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 로그인 제공자 붙이기
     * @description 현재 계정에 로그인 제공자 하나를 붙입니다. 본문은 그 제공자의 로그인 증명과 같습니다.
     *     * kakao·line·google: `idToken`과 `nonce`
     *     * apple(iOS): `idToken`, `authorizationCode`, `nonce`. 로그인과 같이 code를 교환해 refresh token을 받아 새 연결에 저장합니다.
     *     * apple(Android 웹 흐름): `exchangeCode`와 `nonce`. `appleCallback`이 만든 교환 코드를 `completeAppleWebLogin`과 같은 규칙(일회용, 2분, nonce가 틀려도 소진하지 않음)으로 씁니다.
     *     경로의 제공자와 본문 조합이 맞지 않으면 400 `request.invalid`입니다(`LinkIdentityRequest` 참고).
     *
     *     응답
     *     * 201: 연결이 어디에도 없어 현재 계정에 만들었습니다.
     *     * 200: 그 연결이 이미 현재 계정에 있어 바꾸지 않았습니다(apple이면 refresh token만 새 값으로).
     *     * 401 `auth.provider_token_invalid`·`auth.exchange_invalid`: 붙이려는 증명이 틀림. 현재 세션은 유효하니 다시 로그인시키지 않고 붙이기를 다시 시도합니다.
     *     * 409 `auth.provider_taken`: 현재 계정에 같은 제공자의 다른 사용자 연결이 있습니다.
     *     * 409 `auth.identity_in_use`: 그 인증 계정이 다른 유저 계정에 연결돼 있습니다. 본문은 일반 `Problem`이고 합치기 토큰은 없습니다. 두 유저 계정을 합치려면 app이 그 인증 계정으로 `previewMerge`를 부릅니다.
     *
     *     409가 나면 새로 받은 Apple 승인은 저장하지 않고 버립니다. 취소(revoke)하지도 않습니다. Apple revoke는 그 사용자의 앱 승인 전체를 끊어 다른 계정에 저장된 연결까지 무효로 만들기 때문입니다.
     */
    post: operations['linkIdentity'];
    /**
     * 로그인 제공자 떼기
     * @description 현재 계정에서 로그인 제공자 연결을 지웁니다. 떼면 그 제공자로는 이 계정에 들어오지 못합니다.
     *     마지막 연결이면 409 `auth.last_identity`, 현재 계정에 그 제공자 연결이 없으면 404 `auth.identity_not_found`입니다.
     *     카카오·Apple 제공자 허가는 server가 취소를 시도하며, 실패해도 떼기는 성공입니다. LINE·Google 제공자 허가는 server도 app도 취소하지 않습니다(D95).
     */
    delete: operations['unlinkIdentity'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/merge/preview': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 계정 합치기 요약
     * @description 합칠 다른 유저 계정(B)의 로그인 증명을 받아, 현재 유저 계정(A)과 B를 합칠 때 옮겨질 것을 요약하고 합치기 토큰을 발급합니다.
     *     본문은 `linkIdentity`의 본문에 `provider`를 더한 것이고 검증도 같습니다(`MergePreviewRequest` 참고). Apple은 소유 확인에 id_token만 씁니다.
     *     Android 웹 흐름의 code 교환으로 받은 refresh token은 저장하지 않습니다.
     *
     *     응답
     *     * 200: 증명한 인증 계정이 B에 연결돼 있습니다. 합치기 토큰(`mergeToken`, `expiresAt`)과 요약(`summary`)을 줍니다. 옮길 기록이 없어도 줍니다.
     *       토큰은 일회용이고 10분 동안 현재 유저 계정(A)의 bearer만 쓸 수 있으며, 증명한 인증 계정을 B에서 떼면 무효가 됩니다. URL에 넣지 않습니다.
     *     * 400 `request.invalid`: `provider`와 본문 조합이 맞지 않음.
     *     * 401 `auth.provider_token_invalid`·`auth.exchange_invalid`: 증명이 틀림. 현재 세션은 유효합니다.
     *     * 422 `merge.same_account`: 증명한 인증 계정이 현재 유저 계정에 이미 연결돼 있습니다.
     *     * 422 `merge.no_account`: 증명한 인증 계정이 어느 유저 계정에도 연결돼 있지 않습니다. 이 응답은 인증 계정을 연결하지 않으니 app은 `linkIdentity`를 부릅니다.
     */
    post: operations['previewMerge'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/merge': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 계정 합치기
     * @description `previewMerge`가 준 합치기 토큰으로 다른 유저 계정(B)을 현재 유저 계정(A)에 합칩니다. 남는 유저 계정은 언제나 A입니다.
     *     B의 일기(지운 일기 포함, 하루 10편 상한은 검사하지 않음)·일정·날짜 기록·오늘 문장 선택 기록·반응과 구매를 A로 옮기고, B는 삭제합니다(`deleteMe`와 같이 즉시, 되돌릴 수 없음).
     *     `profile`은 합친 뒤 쓸 프로필(사주 정보·호칭)입니다. `current`는 A의 것을 그대로 두고, `other`는 B의 것으로 A의 프로필을 바꿉니다.
     *     같은 날짜에 양쪽 모두 날짜 기록(태그·가이드 질문)이 있으면 고른 프로필 쪽을 남기고, 다른 쪽 일기는 모두 남긴 날짜 기록 아래로 옮깁니다. 일기는 지우지 않습니다.
     *     고른 쪽 프로필이 없으면(`status`가 `none`) 합친 뒤 A는 프로필이 없습니다.
     *     인증 계정 연결, 세션, 약관 동의는 옮기지 않습니다. B의 인증 계정 연결은 B와 함께 사라지고 A의 세션은 그대로입니다.
     *     B의 카카오·Apple 제공자 허가는 server가 취소를 시도합니다. B의 LINE·Google 제공자 허가는 증명에 쓴 것을 포함해 server도 app도 취소하지 않습니다(D95).
     *
     *     응답은 A의 `Me`입니다. 새 세션을 주지 않으므로 app은 토큰을 바꾸지 않고, 합친 유저 계정 기준으로 캐시·초안을 지운 뒤 `getMe`부터 다시 읽습니다.
     *     `Idempotency-Key`를 받습니다. 같은 키로 다시 보내면 24시간 동안 처음 응답을 돌려줍니다.
     *     같은 키의 요청이 처리 중이면 409 `idempotency.in_progress`이고, 잠시 뒤 같은 키로 다시 보냅니다.
     *     합치기가 끝난 토큰을 같은 유저 계정이 24시간 안에 다시 보내면, 키 없이 보내거나 다른 키로 보내도 다시 합치지 않고 200 `Me`입니다(1.1.0).
     *     이때 `profile`이 처음과 달라도 처음 합친 결과를 그대로 둡니다. 같은 키에 본문(`profile`)이 다르면 422 `idempotency.mismatch`입니다.
     *     그래서 응답을 받지 못했으면 같은 토큰과 본문으로 다시 보내고, 200이면 합쳐진 것입니다.
     *     토큰이 없거나, 만료됐거나, 이미 썼거나, 현재 유저 계정의 토큰이 아니거나, 확인 시점에 조건이 바뀌었으면(B가 이미 없어짐, 증명한 인증 계정이 B에서 떨어짐) 422 `merge.token_invalid`이고 이 경우들은 구분하지 않습니다.
     */
    post: operations['mergeAccounts'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/consents': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 약관 동의
     * @description 현재 버전 문서에 동의합니다. 동의 전에는 `getMe`, 동의, 로그아웃, 계정 삭제, 알림 기기 해제(`deleteDevice`) 말고는 403 `consent.required`입니다.
     */
    post: operations['agreeConsents'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/profile': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 프로필 읽기
     * @description 저장된 프로필을 돌려줍니다. 새 기기·재설치에서 현재 값을 받는 데 씁니다(#141). 프로필이 없으면 409 `profile.required`입니다.
     */
    get: operations['getProfile'];
    /**
     * 프로필 첫 등록
     * @description 프로필을 처음 등록합니다. 출생 정보는 저장 전에 엔진으로 검증합니다(422 `birth.invalid`·`birth.out_of_range`).
     *     호칭 경고(`name.suffix_stripped`·`name.suffix_warning`)는 오류가 아니며 200 응답의 `warnings`에 담깁니다.
     *     `currentTimezone`이나 `birth.timezone`이 IANA 이름이 아니면 422 `timezone.invalid`, `birth.place.cityId`가 도시 목록에 없으면 422 `city.not_found`입니다.
     */
    put: operations['createProfile'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * 프로필 수정
     * @description 보낸 필드만 바꿉니다(JSON Merge Patch). `birth`와 `notification`은 통째로 바꿉니다.
     *     기기 시간대가 바뀌면 app이 `currentTimezone`을 보내 알립니다. 프로필이 없으면 409 `profile.required`입니다.
     *     `currentTimezone`이나 `birth.timezone`이 IANA 이름이 아니면 422 `timezone.invalid`, `birth.place.cityId`가 도시 목록에 없으면 422 `city.not_found`입니다.
     */
    patch: operations['updateProfile'];
    trace?: never;
  };
  '/v1/daily/{date}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        date: components['parameters']['Date'];
      };
      cookie?: never;
    };
    /**
     * 하루 운세
     * @description 그날의 데일리(일진, 총운, 가이드 질문, 카드, 태그, 관계)를 돌려줍니다. 세 깊이(surface·explain·evidence)를 한 번에 담습니다.
     *     형식이 틀리거나 달력에 없는 날짜(예 `2026-02-30`)는 400 `request.invalid`, 형식은 맞지만 D41 지원 범위 밖이면 422 `date.out_of_range`입니다. 프로필이 없으면 409 `profile.required`입니다.
     */
    get: operations['getDaily'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/chart': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 나의 사주
     * @description 원국, 십성, 지장간, 십이운성, 신살, 오행 비중, 신강약, 용신, 대운, 세운을 돌려줍니다. 프로필이 없으면 409 `profile.required`입니다.
     */
    get: operations['getChart'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/calendar/{year}/{month}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        year: number;
        month: number;
      };
      cookie?: never;
    };
    /**
     * 달력
     * @description 한 달의 날짜별 일진, 음력, 절기, 길흉 수준을 돌려줍니다. `year`·`month`가 정수가 아니거나 스키마 범위(1900~2099, 1~12) 밖이면 400 `request.invalid`, 스키마 범위 안이지만 D41 지원 범위(양력 1900-01-31 ~ 2099-12-31)를 벗어나면 422 `date.out_of_range`입니다. 프로필이 없으면 409 `profile.required`입니다.
     *
     *     달력은 한 달 전체가 지원 범위 안인 달만 줍니다. 그래서 첫 달은 1900-02, 마지막 달은 2099-12이고, 1900-01은 1900-01-31이 지원 범위 안이어도 422 `date.out_of_range`입니다(#248).
     *
     *     캐시: `ETag`는 없습니다. 응답은 출생 정보·언어·`rulesetVersion`·문장 시드로 정해지므로 app은 달마다 캐시해도 됩니다.
     *     프로필(출생 정보·언어)이나 `rulesetVersion`이 바뀌면 캐시를 버립니다. 문장 개선(시드 갱신)은 다음 무효화 때 반영됩니다.
     */
    get: operations['getCalendar'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/daily/{date}/slots/{slot}/reaction': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        date: components['parameters']['Date'];
        /** @description writing 슬롯 id(예 `daily.fortune.head`) */
        slot: string;
      };
      cookie?: never;
    };
    get?: never;
    /**
     * 문장 반응 남기기
     * @description 그날 그 슬롯에 보인 문장에 반응을 남깁니다. 같은 요청을 다시 보내도 결과가 같습니다. 그날 그 슬롯에 반응할 선택 기록이 없거나 반응할 수 없는 슬롯이면 404 `reaction.not_found`입니다. 프로필이 없으면 409 `profile.required`입니다.
     */
    put: operations['putReaction'];
    post?: never;
    /**
     * 문장 반응 지우기
     * @description 남긴 반응을 지웁니다. 그날 그 슬롯에 반응할 선택 기록이 없거나 반응할 수 없는 슬롯이면 404 `reaction.not_found`입니다. 프로필이 없으면 409 `profile.required`입니다.
     */
    delete: operations['deleteReaction'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/glossary': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 용어 이름 사전
     * @description enum 값(오행·십성·태그 등)의 언어별 이름 사전입니다. 응답마다 이름을 싣는 대신 한 번 받아 둡니다(`ETag`). `lang`을 생략했는데 프로필이 없으면 409 `profile.required`입니다.
     */
    get: operations['getGlossary'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/preview': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 비로그인 미리보기
     * @description 출생 정보와 현재 시간대로 오늘 데일리의 surface만 돌려줍니다. 입력은 저장하지 않습니다.
     *     App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 `rate_limited`).
     *     설치(`installationId`)마다 1번이며, 두 번째는 403 `preview.used`입니다. 재설치로 값이 바뀔 수 있어 1회 제한은 최선 노력입니다.
     *     언어는 `Accept-Language`를 씁니다.
     *     총운 문장은 계정이 없어 순환 기록이 없으므로 `advice` 유형을 쓰고, 호칭은 없습니다.
     */
    post: operations['createPreview'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/birth-hour': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 시진 확인
     * @description 출생 날짜·시각을 받아 시진과 그 벽시계 범위를 돌려줍니다. 입력은 저장하지 않습니다.
     *     App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 `rate_limited`).
     *     출생 시간대와 출생지를 받지 않으므로 `Asia/Seoul`과 시간대별 대표 경도(한국 127.5°, D29)로 계산합니다. `start`·`end`는 그 시간대의 벽시계 시각입니다.
     *     422는 `request.inconsistent`(양력인데 `isLeapMonth` true), `date.invalid`(달력에 없는 날짜, 없는 음력 날짜 포함), `date.out_of_range`(D41 범위 밖)입니다.
     */
    post: operations['getBirthHour'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/lunar-date': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 음력 날짜를 양력으로 변환
     * @description 음력 연·월·일을 양력 날짜로 바꾸고, 그해 그 음력 달에 윤달이 있는지 알려줍니다. 입력은 저장하지 않습니다.
     *     app은 윤달 선택을 보일지 정하려고 `day: 1`, `isLeapMonth: false`로 먼저 물을 수 있습니다.
     *     App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 `rate_limited`).
     *     없는 음력 날짜(윤달이 없는 달의 윤달, 그 달에 없는 30일)는 422 `date.invalid`(`errors[].field`는 `/date` 또는 `/isLeapMonth`),
     *     D41 지원 범위 밖이면 422 `date.out_of_range`입니다.
     */
    post: operations['convertLunarDate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/diaries': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 일기 목록
     * @description 날짜 범위와 태그로 일기를 찾습니다. 날짜 내림차순이고, 같은 날짜 안에서는 작성 순(`createdAt` 오름차순)입니다.
     *     `limit`은 일기 편수라 한 날짜의 일기가 두 쪽에 나뉠 수 있습니다. 날짜 하나의 일기는 `from`과 `to`에 같은 날짜를 넣어 받습니다.
     *     합친 유저 계정은 한 날짜에 10편을 넘을 수 있으니(D83 ④) 날짜 하나를 받을 때도 `nextCursor`를 따라갑니다.
     *     `from`이 `to`보다 늦으면 빈 목록입니다.
     */
    get: operations['listDiaries'];
    put?: never;
    /**
     * 일기 쓰기
     * @description 일기를 한 편 씁니다. 하루에 살아 있는 일기는 10편까지입니다. 그날 첫 편이면 날짜 기록(태그·`rulesetVersion`·가이드 질문)을 함께 만듭니다.
     *     `guideQuestion`에 그날 오늘의 질문 후보(`Daily.guideCandidates`) 하나의 `messageKey`와 `variant`를 보내면, server가 그 질문을 다시 렌더해 이 편의 `Diary.guideQuestion`으로 남깁니다(1.6.0에서 더함).
     *     보내지 않으면 지금처럼 그날 기본 질문입니다. 그날 후보에 없는 조합이면 422 `diary.guide_invalid`(field `guideQuestion`)입니다.
     *     `withoutGuideQuestion`을 true로 보내면 질문을 뗀 편이라 이 편의 `Diary.guideQuestion`이 없습니다(D116, 1.10.0에서 더함).
     *     `guideQuestion`과 `withoutGuideQuestion: true`를 함께 보내면 400 `request.invalid`(field `withoutGuideQuestion`)입니다.
     *     질문은 쓸 때만 정하고 `updateDiary`로는 바꾸지 않습니다(질문 고르기, 떼기 모두).
     *     같은 `Idempotency-Key`로 다시 보내면 24시간 동안 같은 응답입니다.
     *     그날 살아 있는 일기가 이미 10편이면 422 `diary.day_full`, 오늘 이후 날짜는 422 `diary.future_date`, 지원 범위(D41) 밖 날짜는 422 `date.out_of_range`입니다.
     *     프로필이 없으면 409 `profile.required`입니다.
     */
    post: operations['createDiary'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/diaries/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    /**
     * 일기 읽기
     * @description 일기 한 편을 돌려줍니다. 없거나 지운 일기(남의 일기 포함)는 404 `diary.not_found`입니다.
     */
    get: operations['getDiary'];
    /**
     * 일기 고치기
     * @description 일기 본문을 바꿉니다(전체 교체, 멱등). 날짜 기록(태그·`rulesetVersion`·가이드 질문)은 처음 쓸 때 기록한 값 그대로입니다.
     *     엔진을 부르지 않습니다. 없거나 지운 일기(남의 일기 포함)는 404 `diary.not_found`입니다.
     */
    put: operations['updateDiary'];
    post?: never;
    /**
     * 일기 지우기
     * @description 일기를 지웁니다. 지운 일기는 `restoreDiary`로 되살릴 수 있습니다. 없거나 이미 지운 일기(남의 일기 포함)는 404 `diary.not_found`입니다.
     */
    delete: operations['deleteDiary'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/diaries/{id}/restore': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 지운 일기 되살리기
     * @description 지운 일기를 되살립니다. 이미 살아 있는 일기면 그대로 200입니다.
     *     내용을 비운 일기와 없는 일기(남의 일기 포함)는 404 `diary.not_found`, 그 날짜에 살아 있는 일기가 이미 10편이면 422 `diary.day_full`입니다.
     */
    post: operations['restoreDiary'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/diary-stats': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 일기 회고 집계
     * @description 나 탭 "명리일기 회고"에 쓰는 계정 전체의 일기 집계입니다(#862, 1.9.0에서 더함). 지운 일기는 세지 않습니다.
     *     `entryCount`는 살아 있는 일기 편수입니다. `dayKinds`와 `topTags`는 날짜 단위로, 살아 있는 일기가 한 편 이상 있는 날짜를 셉니다.
     *     같은 날 여러 편을 써도 그날은 한 번입니다. 그래서 `dayKinds`의 합은 `entryCount`보다 작을 수 있습니다.
     *     일기가 없으면 `entryCount` 0, `dayKinds`의 수는 모두 0, `topTags`는 빈 목록입니다.
     */
    get: operations['getDiaryStats'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/schedules': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 일정 목록
     * @description `from`부터 `to`까지(둘 다 포함) 일정을 돌려줍니다. 범위는 62일 이내이고, 넘으면 422 `range.too_long`입니다.
     *     `from`이 `to`보다 늦으면 400 `request.invalid`(field `from`), 62일을 넘으면 field는 `to`입니다.
     *     정렬은 날짜, 같은 날이면 종일 일정 먼저, 그다음 시각, 만든 시각 순입니다.
     */
    get: operations['listSchedules'];
    put?: never;
    /** 일정 만들기 */
    post: operations['createSchedule'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/schedules/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 일정 지우기
     * @description 일정을 지웁니다. 지운 일정은 `restoreSchedule`로 되살릴 수 있습니다. 없는 일정(남의 일정 포함)은 404 `schedule.not_found`입니다.
     */
    delete: operations['deleteSchedule'];
    options?: never;
    head?: never;
    /**
     * 일정 수정
     * @description 보낸 필드만 바꿉니다(JSON Merge Patch).
     *     `allDay`를 true로 바꾸면 `time`이 지워집니다. 짝 위반(`allDay`·`time`)은 422 `request.inconsistent`입니다(`SchedulePatch` 참고).
     *     `memo`는 빈 문자열을 보내 지웁니다.
     *     없는 일정(남의 일정 포함)은 404 `schedule.not_found`입니다.
     */
    patch: operations['updateSchedule'];
    trace?: never;
  };
  '/v1/schedules/{id}/restore': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 지운 일정 되살리기
     * @description 지운 일정을 되살립니다. 이미 살아 있는 일정이면 그대로 200입니다(같은 요청을 다시 보내도 같은 결과).
     *     없는 일정(남의 일정 포함)은 404 `schedule.not_found`입니다.
     */
    post: operations['restoreSchedule'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/devices': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 알림 기기 등록
     * @description 이 설치본을 요청한 계정의 기기로 등록하고 기기와 그 알림 설정(`notification`)을 돌려줍니다(D157 ③).
     *     app은 실행할 때와 FCM 토큰이 바뀔 때 부릅니다. 프로필과 알림 권한은 요구하지 않습니다. 권한이 없어 토큰이 없어도 `installationId`로 먼저 등록합니다.
     *     * 기기는 `installationId`로 찾습니다. app이 설치본마다 만든 값이라 재설치와 새 기기에서는 새 기기입니다.
     *       `installationId`가 없으면(1.17.0 전 앱) FCM 토큰으로 찾고, 그때 `fcmToken`은 필수입니다(없으면 400 `request.invalid`, field `/fcmToken`, code `required`).
     *       `installationId`를 처음 보내는 설치본은 같은 토큰으로 등록됐던 기기(설치 id 없음)를 이어받아 `id`와 알림 설정을 그대로 씁니다.
     *     * 처음 보는 기기면 만들고 201입니다. 알림 설정은 `not_asked`입니다.
     *     * 이미 있는 기기면 같은 `id`로 200입니다. 토큰과 platform을 보낸 값으로 바꾸고(`fcmToken`을 생략하면 토큰은 그대로), 비활성이었으면 다시 활성으로 바꿉니다.
     *       FCM 토큰은 기기의 속성이라 토큰이 바뀌어도 같은 기기입니다. 그 토큰을 다른 기기가 갖고 있었으면 그 기기에서 토큰을 뗍니다.
     *     * 다른 계정의 기기였으면 요청한 계정으로 옮기고 알림 설정을 `not_asked`로 되돌립니다(D157 ④). 같은 계정이면 알림 설정을 그대로 둡니다.
     *     * 기기는 이 요청을 보낸 로그인 세션에 묶입니다. 그 세션이 로그아웃, 만료, 폐기되면 알림이 멈추고, 다시 로그인해 등록하면 새 세션에 묶입니다.
     *     * 한 계정의 활성 기기는 10대까지입니다. 넘으면 가장 오래 등록·갱신하지 않은 기기를 비활성으로 바꿉니다.
     *     * 알림을 받을지와 시각은 기기의 알림 설정이 정하고 `updateDeviceNotification`으로 고칩니다. 1.17.0 전 앱은 프로필의 `notification`으로 고칩니다.
     *     * `Idempotency-Key`를 보내면 24시간 안의 같은 키에는 처음 응답(201 포함)을 그대로 돌려줍니다. 키 없이 다시 보내면 위 규칙대로 200입니다.
     */
    post: operations['registerDevice'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/devices/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 알림 기기 해제
     * @description 기기를 비활성으로 바꿔 알림을 멈춥니다. 알림 설정은 남고, 다시 등록하면 같은 설정으로 활성이 됩니다.
     *     app은 로그아웃할 때 부르고, 로그아웃 때 부르지 못했으면 다음 실행 때 먼저 부릅니다(D157 ④). 1.17.0 전 앱은 FCM 토큰이 바뀌어 새 토큰을 등록한 뒤 이전 `id`에도 부릅니다.
     *     이미 비활성인 자기 기기도 204입니다. 없는 기기(남의 기기 포함)는 404 `device.not_found`입니다.
     *     계정 삭제(`deleteMe`)는 그 계정의 기기를 모두 비활성으로 바꾸므로 따로 부르지 않아도 됩니다.
     */
    delete: operations['deleteDevice'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/devices/{id}/notification': {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    get?: never;
    /**
     * 기기 알림 고치기
     * @description 이 기기의 아침 알림 설정을 통째로 바꾸고 기기를 돌려줍니다(D157 ③). 같은 계정의 다른 기기 설정은 바뀌지 않습니다.
     *     * 시각은 계정의 현재 시간대(프로필 `currentTimezone`) 기준입니다.
     *     * 자기 기기면 비활성이어도 바꿉니다. 없는 기기(남의 기기 포함)는 404 `device.not_found`입니다.
     *     * `status`와 `time`의 짝이 어긋나면 422 `request.inconsistent`입니다(프로필 `notification`과 같은 규칙).
     *     * 알림은 기기 알림이 `enabled`이고, 그 기기가 활성이며 등록한 로그인 세션이 살아 있고, 계정이 정상(삭제 진행 아님, 프로필 있음, 남은 필수 동의 없음)일 때만 보냅니다(D157 ④).
     */
    put: operations['updateDeviceNotification'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/entitlements': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** 이용권 상태 */
    get: operations['getEntitlements'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/me/purchases': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 구매 목록
     * @description 이 유저 계정의 구매 장부를 최근 구매 먼저 돌려줍니다. 상품 이름은 app이 `productId`로 자기 문구나 스토어 이름에서 찾습니다.
     *     기간 상품이면 `period`에 이 유저 계정의 사용 구간이 있습니다. 합친 구매는 현재 유저 계정의 구간만 담습니다. 산 유저 계정과 합치기 출처는 주지 않습니다.
     *     production이 아닌 구매는 `BILLING_PRODUCTION_ONLY`가 꺼진 환경에서만 보입니다. 페이지 나누기는 필요해지면 선택 필드로 더하고, 그 뒤에도 그 필드 없이 부르면 전부 돌려줍니다.
     */
    get: operations['listPurchases'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/billing/restore': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 구매 복원
     * @description 이 유저 계정의 RevenueCat 구매 목록으로 구매 장부를 다시 맞추고 광고 제거권을 처음부터 다시 계산합니다. 환불된 구매는 빼고 계산합니다.
     *     장부에 없는 구매는 이 유저 계정의 것으로 적습니다. 다른 유저 계정이 주인인 구매는 주인을 바꾸거나 가져오지 않습니다(환불 사실만 장부에 맞춥니다).
     *     장부에 있는데 이 유저 계정의 RevenueCat 목록에 없는 구매는 취소하지 않습니다.
     *     app은 RevenueCat `Purchases.logIn`에 `Me.accountId` 문자열(소문자 표준 UUID 표기)을 그대로 넘깁니다. 다른 표기면 server가 구매를 찾지 못합니다.
     *     RevenueCat 장애는 503 `billing.provider_unavailable`입니다.
     */
    post: operations['restorePurchases'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/webhooks/revenuecat': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * RevenueCat webhook
     * @description RevenueCat이 부르는 주소입니다. app은 부르지 않습니다.
     *     Authorization 헤더는 RevenueCat에 설정한 값과 같은지 핸들러가 검증합니다(다르면 401 `auth.token_invalid`). 그래서 security와 parameter로 적지 않습니다.
     *     webhook은 신호로만 씁니다. 이벤트에서 계정을 찾아 RevenueCat 구매 목록으로 이용권을 다시 계산하며, 같은 `event.id`는 한 번만 처리합니다.
     *     이벤트에서 계정 id를 찾지 못하거나 모르는 계정이면 기록만 하고 200입니다(재시도를 막음). `type`이 `TEST`인 이벤트도 기록만 하고 200입니다.
     *     저장·동기화에 실패하면 500을 돌려주고 RevenueCat의 재전송에 맡깁니다.
     */
    post: operations['revenuecatWebhook'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/webhooks/admob-ssv': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * AdMob 보상형 광고 SSV 콜백
     * @description AdMob이 보상형 광고 시청 뒤 부르는 서버 측 확인(SSV) 주소입니다. app은 부르지 않습니다.
     *     서명은 핸들러가 AdMob 공개 키(`key_id`로 고름)로 ECDSA 검증합니다. 서명 대상은 쿼리에서 `signature`, `key_id`를 뺀 나머지 쌍을 받은 순서대로 `&`로 이어 URL 디코딩(`+`는 공백)한 문자열입니다.
     *     실제 광고 콜백은 `signature`, `key_id`가 맨 뒤에 오지만 콘솔의 콜백 URL 확인 요청은 쿼리가 알파벳 순이라 `key_id`가 `signature` 앞에 옵니다. 둘 다 받습니다.
     *     `signature`나 `key_id`가 없거나 둘 이상이면, 또는 디코딩한 이름에 `&`, `=`가 있거나 값에 `&`가 있으면 서명 검증 실패입니다.
     *     `user_id`는 계정 id이며, app이 SSV 옵션에 넣습니다. 같은 `transaction_id`는 한 번만 처리하고, 다시 오면 아무것도 하지 않고 200입니다.
     *     서명이 맞아도 `user_id`가 없거나 없는 계정이면 기록만 하고 200입니다(재시도를 막음).
     *     검증되면 근거 열람 권한(`insight`)을 출처 `rewarded_ad`로 처리한 시각부터 2시간 부여합니다(1.13.2에서 고침, 전에는 그 계정 현재 시간대의 다음 자정까지).
     *     서명 검증 실패는 401 `reward.invalid_signature`, 현재와 1시간 넘게 어긋난(오래됐거나 미래) `timestamp`는 401 `reward.expired`입니다. 검증 키 목록을 받지 못하면 503입니다.
     */
    get: operations['admobRewardCallback'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/cities': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 도시 검색
     * @description 출생지 도시를 이름으로 찾습니다(`ETag`). 언어는 `lang`, 생략하면 `Accept-Language`입니다.
     *     `q`는 한국어·영어·일본어 이름 중 하나의 앞부분과 같은 도시를 찾습니다(대소문자 무시).
     *     요청 언어 이름이 앞부분과 같은 도시가 먼저, 그다음은 요청 언어 이름 순입니다. `limit`개까지 돌려줍니다.
     *     `If-None-Match`가 현재 `ETag`와 같으면 304를 돌려줍니다.
     */
    get: operations['listCities'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/support/inquiries': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 문의 접수
     * @description 앱 안 문의 화면(`contact`, D102)의 문의를 받아 운영 메일함(`support@myungli-diary.app`)으로 보냅니다. 1.4.0에서 더했습니다.
     *     * 답은 `replyEmail`로 메일로만 갑니다(받은 메일의 Reply-To가 이 주소). 계정 id는 토큰의 계정이고 본문으로 받지 않습니다.
     *     * 메일에는 계정 id, 앱 버전, 기기 정보, 요청 언어(`Accept-Language`로 고른 언어), 접수 시각이 함께 담깁니다.
     *     * server는 문의 내용을 저장하지 않습니다. 메일 발송 서비스가 메일을 받았으면 204입니다.
     *     * 한 계정은 1시간에 5번까지 보낼 수 있습니다. 넘으면 429 `rate_limited`이고 `Retry-After`를 따릅니다.
     *     * 메일을 보낼 수 없으면(발송 서비스 설정이 없거나 응답하지 않음) 503 `service.unavailable`입니다. app은 화면의 주소 안내(`contact.address.note`)로 이어 줍니다.
     *     * `Idempotency-Key`를 보내면 24시간 안의 같은 키에는 처음 응답을 그대로 돌려주고 메일을 다시 보내지 않습니다. 보내기 버튼을 두 번 누르거나 응답을 못 받아 다시 보낼 때 씁니다.
     */
    post: operations['createInquiry'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/app-config': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 앱 설정
     * @description 플랫폼별 최소 앱 버전, 권장 앱 버전, 법적 문서 주소입니다. `recommendedVersion`은 1.16.0에서 더했습니다.
     */
    get: operations['getAppConfig'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/quizzes/{quizId}/participations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 셀프 테스트 참여 기록
     * @description WB2 셀프 테스트(social 사이트)의 결과 하나를 참여 집계에 더합니다. app이 부르는 경로가 아니라 social 사이트가 같은 출처 rewrite
     *     (`/v1/quizzes/**`, web `firebase.json`)로 부릅니다. 로그인과 App Check가 없습니다. 1.15.0에서 더했습니다.
     *     * `quizId` 형식이 틀리면 400 `request.invalid`입니다. 형식이 맞아도 서버의 허용 목록에 없으면 404 `quiz.not_found`입니다.
     *     * 본문이 없거나 `resultId`가 빠지거나 문자열이 아니면 400 `request.invalid`, 본문이 깨진 JSON이면 400 `request.malformed`입니다.
     *       `resultId`가 그 테스트의 결과 목록에 없거나 형식이 틀려도 400 `request.invalid`입니다.
     *     * 집계기가 조립되지 않았으면 503 `service.unavailable`입니다.
     *     * 클라이언트 IP별 분당 10회를 넘으면 429 `rate_limited`이고 `Retry-After`를 따릅니다. 한도는 형식과 허용 목록 검사보다 먼저 셉니다.
     */
    post: operations['recordQuizParticipation'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/quizzes/{quizId}/stats': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 셀프 테스트 참여 집계 조회
     * @description 테스트의 결과별 참여 수와 합계입니다. 서버 메모리 스냅샷이라 DB를 거의 건드리지 않습니다. social 사이트가 같은 출처 rewrite
     *     (`/v1/quizzes/**`, web `firebase.json`)로 부릅니다. 로그인과 App Check가 없고, 읽기에는 IP 한도가 없습니다. 1.15.0에서 더했습니다.
     *     * `results`는 허용 목록의 결과 전부이고 목록 순서입니다(0 포함). `total`은 그 합입니다.
     *     * `displayThreshold`는 숫자를 보여 줄 최소 `total`입니다. server가 정하는 값이라 바뀔 수 있고, 호출하는 쪽은 상수로 박지 않고 이 값을 읽습니다.
     *     * 응답은 `Cache-Control: public, max-age=60`입니다.
     *     * `quizId` 형식이 틀리면 400 `request.invalid`, 형식이 맞아도 허용 목록에 없으면 404 `quiz.not_found`입니다. 집계를 아직 읽지 못했으면 503 `service.unavailable`입니다.
     */
    get: operations['getQuizStats'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/toss/session': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 토스 사용자 확인
     * @description 토스 미니앱이 SDK로 받은 인증 코드(300초, 한 번)를 보내면 server가 토스에서 사용자를 확인하고 구매자 토큰을 줍니다(D164, 1.18.0에서 더함).
     *     앱 계정과 따로이고 refresh token은 없습니다. 토큰이 만료되거나 이 응답을 잃으면 화면이 인증 코드를 새로 받아 다시 부릅니다.
     *     * 코드가 틀렸거나 만료됐거나 이미 썼으면 401 `toss.code_invalid`입니다.
     *     * 토스가 답하지 않거나 토스 연결을 켜지 않은 환경이면 503 `service.unavailable`입니다.
     *     * 클라이언트 IP별 요청 한도를 넘으면 429 `rate_limited`이고 `Retry-After`를 따릅니다.
     */
    post: operations['createTossContentSession'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/orders': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 주문 확인과 티켓 지급
     * @description 결제한 주문을 토스에서 확인하고 티켓을 지급합니다. 지급 콜백과 덜 끝난 주문 복원에서 같은 호출을 씁니다. 12초 안에 답합니다(1.18.0에서 더함).
     *     같은 주문을 여러 번 불러도 티켓은 한 장이고 같은 응답입니다. 이미 쓴 티켓이면 `ContentTicket.reportNumber`가 있습니다.
     *     * 주문이 없거나, 이 구매자의 주문이 아니거나, 결제에 실패했으면 404 `order.not_found`입니다. 셋을 구분하지 않습니다.
     *     * 결제가 아직 처리 중이면 409 `order.pending`입니다. 잠시 뒤 다시 부릅니다.
     *     * 환불된 주문이면 409 `order.refunded`입니다.
     *     * 토스가 답하지 않으면 503 `service.unavailable`입니다. 다시 부르면 이어집니다.
     */
    post: operations['confirmContentOrder'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/tickets': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 쓰지 않은 티켓 목록
     * @description 구매자가 아직 쓰지 않은 티켓입니다. 먼저 산 것이 앞입니다. 쓴 티켓과 환불로 거둔 티켓은 없습니다(1.18.0에서 더함).
     */
    get: operations['listContentTickets'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/reports': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 리포트 목록
     * @description 구매자가 볼 수 있는 리포트입니다. 나중에 만든 것이 앞입니다. 지웠거나 보관 기한이 지난 리포트는 없습니다(1.18.0에서 더함).
     *     사주 정보와 부를 이름이 있어, 화면이 결제 전에 같은 사주로 산 리포트를 찾을 수 있습니다. 본문은 `getContentReport`로 받습니다.
     *     환불은 이 목록을 열 때 확인합니다. 환불된 리포트는 `status`가 `refunded`이고 사주 정보는 30일 뒤 지워지며, 그때 목록에서도 빠집니다.
     */
    get: operations['listContentReports'];
    put?: never;
    /**
     * 리포트 만들기
     * @description 티켓 한 장으로 리포트 한 편을 만듭니다(1.18.0에서 더함). 응답의 `status`가 `making`이면 `getContentReport`로 상태를 다시 묻습니다.
     *     같은 티켓으로 다시 부르면 처음 만든 리포트를 200으로 돌려주고, 두 번째 호출의 이름과 사주 정보는 쓰지 않습니다.
     *     * 티켓이 없거나 이 구매자의 것이 아니면 404 `ticket.not_found`, 환불로 거둔 티켓이면 409 `order.refunded`입니다.
     *     * 사주 정보와 이름의 검사는 프로필 저장과 같습니다(422 `birth.invalid`, `birth.out_of_range`, `request.inconsistent`, `name.*`, `city.not_found`, `timezone.invalid`). 이때 티켓은 쓰지 않은 채로 남습니다.
     *     * 만드는 날(한국 시각)에 만 14세가 되지 않은 사람의 생년월일이면 422 `birth.too_young`입니다. 음력 생일은 양력으로 바꾼 날짜로 셉니다. 아무것도 저장하지 않고 티켓도 쓰지 않은 채로 남습니다.
     */
    post: operations['createContentReport'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/reports/check': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 리포트를 만들 수 있는지 미리 확인
     * @description 결제하기 전에 부를 이름과 사주 정보를 확인합니다. 티켓은 필요 없습니다(1.18.0에서 더함).
     *     * 통과하면 200(1.21.0 전에는 204)이고, 아니면 `createContentReport`와 같은 422입니다.
     *     * 아무것도 저장하지 않습니다.
     *     * 구매자별 요청 한도를 넘으면 429 `rate_limited`이고 `Retry-After`를 따릅니다.
     */
    post: operations['checkContentReport'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/reports/{number}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 리포트 읽기
     * @description 리포트 한 편입니다. 본문(`newYear`)은 `status`가 `ready`일 때만 있습니다(1.18.0에서 더함).
     *     만든 리포트는 저장한 그대로이고 다시 계산하지 않습니다. 없거나 이 구매자가 볼 수 없으면 404 `report.not_found`입니다.
     */
    get: operations['getContentReport'];
    put?: never;
    post?: never;
    /**
     * 리포트 지우기
     * @description 부를 이름, 사주 정보, 본문을 바로 지웁니다. 되돌릴 수 없고 티켓도 돌아오지 않습니다(1.18.0에서 더함).
     *     이미 지웠거나 볼 수 없는 리포트면 404 `report.not_found`입니다.
     */
    delete: operations['deleteContentReport'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/v1/content/reports/{number}/retry': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 실패한 리포트 다시 만들기
     * @description `status`가 `failed`인 리포트를 같은 사주 정보로 다시 만듭니다. 티켓을 더 쓰지 않습니다(1.18.0에서 더함).
     *     `failed`가 아니면 아무것도 바꾸지 않고 지금 상태를 그대로 돌려줍니다. 없거나 볼 수 없으면 404 `report.not_found`입니다.
     */
    post: operations['retryContentReport'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/health': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 헬스 체크
     * @description 정상(DB 연결 확인)이면 200, 비정상이면 503입니다. 외부 uptime check는 이 경로를 씁니다.
     *     Cloud Run 앞단이 `z`로 끝나는 일부 경로를 가로채므로 `/healthz`(`getHealth`) 대신 이 경로를 씁니다(1.3.0에서 더함).
     */
    get: operations['checkHealth'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/version': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * server 빌드가 다루는 엔진 규칙 버전
     * @description 엔진 배포 workflow가 배포 직전에 그 환경의 이 값을 읽고, 배포할 엔진의 `ruleset_version`이 더 높으면 배포하지 않습니다(D110).
     *     DB와 엔진에 기대지 않아, Cloud SQL이 없는 부하 환경에서도 200입니다. app은 쓰지 않습니다. 1.5.0에서 더했습니다.
     */
    get: operations['getServerVersion'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/healthz': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 헬스 체크 (deprecated)
     * @deprecated
     * @description `checkHealth`(`/health`)와 같은 동작입니다. Cloud Run에 배포한 server에서는 앞단이 이 경로를 가로채 server에 닿지 않으므로 `checkHealth`를 씁니다.
     *     v1에서는 지우지 않습니다(S93).
     */
    get: operations['getHealth'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** @description RFC 9457 오류 응답 */
    Problem: {
      /**
       * Format: uri
       * @description `https://api.myungli-diary.app/problems/<code>`. app은 `type`이 아니라 `code`로 구분합니다.
       */
      type: string;
      /** @description 개발자용 영어 제목. 사용자에게 보이지 않습니다. */
      title: string;
      status: number;
      /**
       * @description 오류 코드. app은 이 값으로 UI 문구를 고릅니다. 가능한 값과 상태는 `x-problem-codes`입니다.
       *     목록에 없는 code가 오면 status 대역의 기본 문구를 씁니다(목록은 하위 호환으로 늘어납니다).
       */
      code: string;
      /** @description 문의가 왔을 때 server 로그를 찾는 값 */
      traceId: string;
      detail?: string;
      errors?: components['schemas']['FieldError'][];
    };
    FieldError: {
      /**
       * @description 위반 위치. 요청 본문 안이면 JSON Pointer(RFC 6901)입니다(예 `/birth/date/day`, 본문 전체는 빈 문자열).
       *     경로·쿼리·헤더 parameter면 계약의 parameter 이름입니다(예 `date`, `limit`). JSON Pointer는 `/`로 시작하거나 비어 있어 둘은 겹치지 않습니다.
       */
      field: string;
      /**
       * @description `request.invalid`에서는 위반한 JSON Schema keyword(예 `required`, `pattern`, `minimum`, `format`)이고, parameter를 타입으로 읽지 못하면 `type`입니다.
       *     keyword를 알 수 없는 스키마 위반은 `invalid`입니다. 스키마 밖 검사로 나는 `request.invalid`(`listSchedules`의 `from` > `to`, 읽지 못하는 `cursor`)는 `request.invalid`입니다.
       *     `request.inconsistent`에서는 `required_by_status`(상태가 요구하는 값이 없음) 또는 `forbidden_by_status`(상태가 허용하지 않는 값이 있음)입니다.
       *     그 밖(예 `ProfileResponse.warnings`)에서는 그 응답이 정한 코드입니다.
       */
      code: string;
    };
    /**
     * @description 언어. 요청에서는 이 값만 받습니다(밖의 값은 400). 응답에서는 열린 enum이라 app은 모르는 값이면 기본 언어로 표시합니다.
     * @enum {string}
     */
    Language: 'ko' | 'en' | 'ja' | UnknownEnumValue;
    /** @description 렌더된 문장. 용어 토큰은 위치 숫자 대신 조각 배열로 나눕니다. */
    RenderedText: {
      segments: components['schemas']['Segment'][];
    };
    Segment: {
      text: string;
      /** @description 이 조각이 용어면 그 **용어 id**(`<범주>.<값>` 또는 `tag.<키>`, 호칭·조사 처리 규칙 v1.1). `Glossary.values`·`meanings`를 찾는 키입니다 */
      term?: string;
    };
    /**
     * @description writing 슬롯 하나의 문장입니다.
     *     `todayReason`은 풀이 시트의 "오늘 그런 이유"(writing 슬롯 `explain.today_reason`)입니다. 이 문장의 판정 근거 규칙(`Evidence.ruleId`)으로 고르고,
     *     깊이 explain이라 잠그지 않습니다. 그 규칙의 문장이 없으면 생략합니다.
     *     깊이 evidence의 판정 근거·원전 문장은 `evidence[]`의 `basis`·`source`입니다.
     *
     *     `reactable`은 총운 슬롯(`daily.fortune.head`·`daily.fortune.tag`)만 true입니다.
     *     `variant`는 유형 슬롯이면 `advice`·`state`·`care`, 가이드 슬롯이면 `1`·`2`, 그 밖은 `single`입니다.
     *
     *     문장이 없을 때: 필수 문장 필드(`text`)는 템플릿(writing 원고)이 없으면 빈 `segments`로 오고,
     *     선택 문장 필드(`todayReason`·`Evidence.basis`·`Evidence.source`)는 생략합니다.
     */
    SlotText: {
      /** @description writing 슬롯 id(예 `daily.fortune.head`) */
      slot: string;
      messageKey: string;
      /** @enum {string} */
      variant: 'advice' | 'state' | 'care' | '1' | '2' | 'single' | UnknownEnumValue;
      text: components['schemas']['RenderedText'];
      reactable: boolean;
      /**
       * @description 이 사용자가 남긴 반응. 반응이 없으면 생략합니다. 열린 enum이라 app은 모르는 값이면 반응이 없는 것으로 표시합니다.
       * @enum {string}
       */
      reaction?: 'like' | UnknownEnumValue;
      todayReason?: components['schemas']['RenderedText'];
      /** @description 판정 근거. 응답의 `evidenceAccess`가 `unlocked`이고 근거가 있을 때만 담깁니다. 빈 배열은 보내지 않습니다. */
      evidence?: components['schemas']['Evidence'][];
      /**
       * @description 잠긴 판정 근거 문장의 앞부분입니다(D106, 1.7.0에서 더함). 응답의 `evidenceAccess`가 `locked`이고 미리보기가 있는 근거가 있을 때만 담깁니다.
       *     순서는 근거 순서이고, 두 문장 모두 너무 짧아 자를 수 없는 근거는 빠집니다. 빈 배열은 보내지 않습니다.
       */
      evidencePreview?: components['schemas']['EvidencePreview'][];
    };
    /** @description 잠긴 근거 하나의 문장 앞부분입니다. 규칙 id, 원전 참조, 계산 내역은 담지 않습니다. 앞부분이 없는 문장은 생략합니다. */
    EvidencePreview: {
      basis?: components['schemas']['RenderedText'];
      source?: components['schemas']['RenderedText'];
    };
    /**
     * @description 판정 근거 하나입니다. `ruleId`는 core 근거 규칙 목록(`core/evidence_rules.json`), `sourceRef`는 원전 목록(`core/evidence_sources.json`)의 키입니다.
     *     `basis`는 근거 시트의 판정 근거 문장(writing 슬롯 `evidence.basis`, 키 `basis.<ruleId>`, `detail` 값을 매개변수로 렌더)이고,
     *     `source`는 원전 인용 문장(writing 슬롯 `evidence.source`, 키 `source.<sourceRef>`, 원전 이름·대목·뜻)입니다. 문장이 없으면 각각 생략합니다.
     */
    Evidence: {
      ruleId: string;
      sourceRef: string;
      detail?: {
        [key: string]: string;
      };
      basis?: components['schemas']['RenderedText'];
      source?: components['schemas']['RenderedText'];
    };
    /**
     * @description 근거 열람 권한 상태(D60). 권한이 없으면 `locked`이고, evidence 깊이의 해석(판정 근거, 원전, 원국 개인 해석, 용신 근거)을 응답에서 뺍니다.
     *     surface·explain과 표 데이터는 잠그지 않습니다. 근거가 원래 없는 것과 잠겨서 빠진 것을 이 값으로 구분합니다.
     * @enum {string}
     */
    EvidenceAccess: 'unlocked' | 'locked';
    /** @description 엔진 안내입니다. `text`는 writing 문구가 없으면 빈 `segments`이고, 그때 app은 배너를 그리지 않습니다. */
    Notice: {
      code: components['schemas']['NoticeCode'];
      text: components['schemas']['RenderedText'];
    };
    /** @enum {string} */
    NoticeCode:
      | 'ambiguous_local_time'
      | 'nonexistent_local_time'
      | 'zi_hour_next_day'
      | 'time_unknown'
      | 'near_solar_term'
      | 'dayun_start_approximate'
      | 'focus_time_fallback'
      | UnknownEnumValue;
    /** @enum {string} */
    Stem: 'gap' | 'eul' | 'byeong' | 'jeong' | 'mu' | 'gi' | 'gyeong' | 'sin' | 'im' | 'gye';
    /** @enum {string} */
    Branch:
      'ja' | 'chuk' | 'in' | 'myo' | 'jin' | 'sa' | 'o' | 'mi' | 'shin' | 'yu' | 'sul' | 'hae';
    /** @enum {string} */
    FiveElement: 'wood' | 'fire' | 'earth' | 'metal' | 'water';
    /** @enum {string} */
    ElementRole: 'yongsin' | 'tonggwan';
    /** @enum {string} */
    TenGod:
      | 'bigyeon'
      | 'geopjae'
      | 'siksin'
      | 'sanggwan'
      | 'pyeonjae'
      | 'jeongjae'
      | 'pyeongwan'
      | 'jeonggwan'
      | 'pyeonin'
      | 'jeongin';
    /**
     * @description 십성 묶음입니다. `TenGod` 두 개씩을 묶습니다(비겁 bigyeon·geopjae, 식상 siksin·sanggwan, 재성 pyeonjae·jeongjae, 관성 pyeongwan·jeonggwan, 인성 pyeonin·jeongin).
     * @enum {string}
     */
    TenGodGroup: 'bigyeop' | 'siksang' | 'jaeseong' | 'gwanseong' | 'inseong';
    /** @enum {string} */
    TwelveStage:
      | 'jangsaeng'
      | 'mokyok'
      | 'gwandae'
      | 'geonrok'
      | 'jewang'
      | 'soe'
      | 'byeong'
      | 'sa'
      | 'myo'
      | 'jeol'
      | 'tae'
      | 'yang';
    /**
     * @description 원국 신살 종류입니다. 열린 enum입니다. `cheondeok`(천덕귀인)부터 `amrok`(암록)까지 열셋은 D124 ①로 1.11.0에서 더했고,
     *     규칙 버전 2026.11.7부터 나옵니다. 이 가운데 고신, 과숙, 원진은 오늘 사주 기운 태그(`gosin`, `gwasuk`, `wonjin`)로도 나옵니다.
     * @enum {string}
     */
    ShinsalKind:
      | 'cheoneul_gwiin'
      | 'dohwa'
      | 'yeokma'
      | 'hwagae'
      | 'yangin'
      | 'gongmang'
      | 'cheondeok'
      | 'woldeok'
      | 'geumyeo'
      | 'gosin'
      | 'gwasuk'
      | 'wonjin'
      | 'gugyo'
      | 'cheonra_jimang'
      | 'goegang'
      | 'sipak_daepae'
      | 'eumchak_yangcha'
      | 'samgi'
      | 'amrok'
      | UnknownEnumValue;
    /** @enum {string} */
    Position:
      | 'year_stem'
      | 'year_branch'
      | 'month_stem'
      | 'month_branch'
      | 'day_stem'
      | 'day_branch'
      | 'hour_stem'
      | 'hour_branch';
    /** @enum {string} */
    Direction: 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
    /** @enum {string} */
    DayKind: 'gwiin_day' | 'yongsin_day' | 'gisin_day' | 'ordinary_day';
    /** @enum {string} */
    StrengthLevel: 'very_weak' | 'weak' | 'neutral' | 'strong' | 'very_strong';
    /**
     * @description 용신을 고른 방법. 열린 enum입니다(통관·병약·격국 용신이 더해질 수 있음). app은 모르는 값이면 방법 표시를 건너뜁니다.
     * @enum {string}
     */
    YongsinMethod: 'johu' | 'johu_neutral' | 'eokbu' | UnknownEnumValue;
    /**
     * @description 달력 하루의 길흉 수준입니다. 점수 3 이상 `very_good`(아주 잘 풀리는 날), 2 `good`, -2 이하 `caution`, 그 밖 `neutral`입니다.
     *     닫힌 enum입니다. `very_good`은 1.5.0에서 더했고, 출시 전이라 v1의 닫힌 enum에 값을 더한 예외입니다(server 결정 S138).
     * @enum {string}
     */
    LuckLevel: 'very_good' | 'good' | 'neutral' | 'caution';
    /** @enum {string} */
    RelationKind: 'stem_hap' | 'branch_hap' | 'chung' | 'hyeong' | UnknownEnumValue;
    /** @enum {string} */
    SolarTermKind:
      | 'sohan'
      | 'daehan'
      | 'ipchun'
      | 'usu'
      | 'gyeongchip'
      | 'chunbun'
      | 'cheongmyeong'
      | 'gogu'
      | 'ipha'
      | 'soman'
      | 'mangjong'
      | 'haji'
      | 'soseo'
      | 'daeseo'
      | 'ipchu'
      | 'cheoseo'
      | 'baengno'
      | 'chubun'
      | 'hallo'
      | 'sanggang'
      | 'ipdong'
      | 'soseol'
      | 'daeseol'
      | 'dongji';
    KakaoLoginRequest: {
      /** @description 카카오 OIDC id_token */
      idToken: string;
      /** @description nonce 원문입니다. app은 제공자(카카오·Apple)에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    AppleLoginRequest: {
      /** @description Apple identity_token */
      idToken: string;
      authorizationCode: string;
      /** @description nonce 원문입니다. app은 제공자(카카오·Apple)에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    AppleWebLoginRequest: {
      /** @description `appleCallback`이 app link로 넘긴 교환 코드(256비트 난수의 base64url, 패딩 없음) */
      exchangeCode: string;
      /** @description nonce 원문입니다. app은 제공자(카카오·Apple)에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 Apple id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    RefreshRequest: {
      refreshToken: string;
    };
    TokenPair: {
      accessToken: string;
      /** Format: date-time */
      accessTokenExpiresAt: string;
      refreshToken: string;
      /** Format: date-time */
      refreshTokenExpiresAt: string;
    };
    LoginResponse: {
      tokens: components['schemas']['TokenPair'];
      isNewAccount: boolean;
      consentRequired: boolean;
    };
    /**
     * @description 로그인 제공자. 요청(`{provider}` 경로)에서는 이 값만 받습니다(밖의 값은 400). 응답에서는 열린 enum이라 app은 모르는 값을 건너뜁니다.
     * @enum {string}
     */
    LoginProvider: 'kakao' | 'apple' | 'line' | 'google' | UnknownEnumValue;
    LineLoginRequest: {
      /** @description LINE OIDC id_token */
      idToken: string;
      /** @description nonce 원문입니다. app은 제공자에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    GoogleLoginRequest: {
      /** @description Google OIDC id_token */
      idToken: string;
      /** @description nonce 원문입니다. app은 제공자에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. Google은 app 프로세스마다 nonce가 하나라 같은 원문이 여러 번 올 수 있습니다. */
      nonce: string;
    };
    /** @description 현재 계정에 붙은 로그인 제공자 연결. 제공자 사용자 id(`subject`)는 내보내지 않습니다. */
    Identity: {
      provider: components['schemas']['LoginProvider'];
      /** Format: date-time */
      linkedAt: string;
    };
    IdentityList: {
      /** @description 붙인 순서 */
      items: components['schemas']['Identity'][];
    };
    /**
     * @description `linkIdentity` 본문. 필드는 제공자마다 쓰는 조합이 다르고 `nonce`만 항상 필수입니다.
     *     * kakao·line·google: `idToken`
     *     * apple(iOS): `idToken`과 `authorizationCode`
     *     * apple(Android 웹 흐름): `exchangeCode`
     *     제공자별 조합이 맞지 않으면(필요한 필드가 없거나 그 제공자가 쓰지 않는 필드가 있음) 400 `request.invalid`이고,
     *     `errors[]`는 없는 필드 `{field: "/idToken", code: "required"}`, 쓰지 않는 필드 `{field: "/exchangeCode", code: "additionalProperties"}` 꼴입니다.
     *     apple에 `idToken`·`authorizationCode`와 `exchangeCode`가 함께 오면 `exchangeCode`가 쓰지 않는 필드입니다.
     */
    LinkIdentityRequest: {
      /** @description 제공자 OIDC id_token(Apple은 identity_token) */
      idToken?: string;
      /** @description Apple authorization_code. apple(iOS)에서만 씁니다. */
      authorizationCode?: string;
      /** @description `appleCallback`이 app link로 넘긴 교환 코드(256비트 난수의 base64url, 패딩 없음). apple(Android 웹 흐름)에서만 씁니다. */
      exchangeCode?: string;
      /** @description nonce 원문입니다. app은 제공자에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    /**
     * @description `previewMerge` 본문. 합칠 다른 유저 계정(B)의 로그인 증명입니다. `provider`가 필수이고, 나머지는 `LinkIdentityRequest`와 같습니다.
     *     `nonce`만 항상 필수이고, 제공자마다 쓰는 조합이 다릅니다.
     *     * kakao·line·google: `idToken`
     *     * apple(iOS): `idToken`과 `authorizationCode`
     *     * apple(Android 웹 흐름): `exchangeCode`
     *     조합이 맞지 않으면 400 `request.invalid`이고 `errors[]`는 `LinkIdentityRequest`와 같은 꼴입니다.
     */
    MergePreviewRequest: {
      provider: components['schemas']['LoginProvider'];
      /** @description 제공자 OIDC id_token(Apple은 identity_token) */
      idToken?: string;
      /** @description Apple authorization_code. apple(iOS)에서만 씁니다. */
      authorizationCode?: string;
      /** @description `appleCallback`이 app link로 넘긴 교환 코드(256비트 난수의 base64url, 패딩 없음). apple(Android 웹 흐름)에서만 씁니다. */
      exchangeCode?: string;
      /** @description nonce 원문입니다. app은 제공자에게 이 원문의 SHA-256 소문자 hex를 nonce로 보냅니다. server는 id_token의 `nonce` claim이 SHA-256(원문) hex와 같은지 확인합니다. */
      nonce: string;
    };
    MergePreview: {
      /** @description 합치기 토큰(랜덤 32바이트, base64url 패딩 없음). 일회용이고 현재 유저 계정의 bearer만 `mergeAccounts`에 쓸 수 있습니다. URL에 넣지 않습니다. */
      mergeToken: string;
      /**
       * Format: date-time
       * @description 합치기 토큰 만료 시각(발급 + 10분)
       */
      expiresAt: string;
      summary: components['schemas']['MergeSummary'];
    };
    /** @description 합치면 옮겨지거나 더해지는 것의 요약. 옮길 기록이 없어도 줍니다. */
    MergeSummary: {
      /** @description 옮길 살아 있는 일기 수. 지운 일기도 함께 옮기지만 화면에서 되살릴 수 없어 세지 않습니다. */
      diaries: number;
      /** @description 옮길 살아 있는 일정 수. 지운 일정도 함께 옮기지만 세지 않습니다. */
      schedules: number;
      /** @description 옮길 날짜 기록 수. A와 날짜가 겹치지 않는 B의 날짜 기록만 셉니다(겹친 날은 `overlapDays`로만 셈). */
      dateRecords: number;
      /** @description B의 살아 있는 문장 반응 전체 수. 같은 날·같은 자리·같은 출생 정보의 문장 선택이 겹치면 고른 프로필에 따라 일부는 유저 계정과 끊긴 문장별 집계로만 남을 수 있습니다. */
      reactions: number;
      /** @description 두 유저 계정 모두 날짜 기록이 있는 날 수. 0이면 app은 겹치는 날 안내를 보이지 않습니다. */
      overlapDays: number;
      addedDays: components['schemas']['MergeAddedDays'];
      current: components['schemas']['MergeProfileSummary'];
      other: components['schemas']['MergeProfileSummary'];
    };
    /** @description 합치면 현재 유저 계정에 더해지는 남은 기간(일). 기간 상품이 늘면 필드를 더합니다. */
    MergeAddedDays: {
      /** @description 광고 제거권 남은 날. 같은 구매가 주는 근거·해석 열람(insight)도 같은 기간입니다. */
      adFree: number;
    };
    /**
     * @description 합칠 때 고를 수 있는 프로필 요약. `status`가 `saved`일 때만 `honorific`·`birth`가 있습니다(`none`은 프로필이 없음).
     *     고른 쪽의 `status`가 `none`이면 합친 뒤 현재 유저 계정은 프로필이 없습니다.
     */
    MergeProfileSummary: {
      /** @enum {string} */
      status: 'saved' | 'none';
      /** @description 호칭 */
      honorific?: string;
      birth?: components['schemas']['Birth'];
    };
    /**
     * @description 합친 뒤 쓸 프로필. `current`는 현재 유저 계정(A)의 것, `other`는 합치는 다른 유저 계정(B)의 것입니다.
     * @enum {string}
     */
    MergeProfile: 'current' | 'other';
    MergeRequest: {
      /** @description `previewMerge`가 준 합치기 토큰 */
      mergeToken: string;
      profile: components['schemas']['MergeProfile'];
    };
    Me: {
      /** Format: uuid */
      accountId: string;
      consentRequired: boolean;
      /** @description 동의해야 할 문서와 현재 버전 */
      requiredConsents: components['schemas']['ConsentDocument'][];
      hasProfile: boolean;
      adFree: components['schemas']['AdFree'];
      insight: components['schemas']['Insight'];
    };
    /**
     * @description 동의할 문서. `document`는 열린 enum이지만 app은 받은 `document`·`version`을 해석하지 않고 `agreeConsents`로 그대로 돌려보냅니다.
     *     새 문서를 필수 동의로 더할 때 server는 그 문서를 아는 앱 버전으로 `AppConfig.minimumVersion`을 함께 올립니다.
     *     이전 app은 모르는 필수 문서가 있으면 동의 화면 대신 강제 업데이트 화면으로 보냅니다.
     *     `age_14`는 만 14세 이상 확인입니다(1.13.0). 법적 문서 페이지가 없어 `AppConfig.legal`에 주소가 없습니다.
     */
    ConsentDocument: {
      /** @enum {string} */
      document: 'terms' | 'privacy' | 'age_14' | UnknownEnumValue;
      version: string;
    };
    ConsentRequest: {
      documents: components['schemas']['ConsentDocument'][];
    };
    /**
     * @description 달력 날짜. 음력 30일이 있어 `format: date`를 쓰지 않습니다.
     *     양력인데 달력에 없는 날짜(예 2월 31일)면 422 `date.invalid`입니다. 음력 날짜가 실제로 있는지는 엔진 판정이며, 프로필 저장에서는 422 `birth.invalid`, `convertLunarDate`·`getBirthHour`에서는 422 `date.invalid`입니다.
     */
    LunarOrSolarDate: {
      year: number;
      month: number;
      day: number;
    };
    /**
     * @description `status`가 `known`일 때만 `value`가 있습니다. `unknown`은 사용자가 "모름"을 고른 것입니다.
     *     `known`인데 `value`가 없으면 422 `request.inconsistent`(`required_by_status`), `unknown`인데 `value`가 있으면 `forbidden_by_status`입니다.
     */
    BirthTime: {
      /** @enum {string} */
      status: 'known' | 'unknown';
      /** @description HH:MM */
      value?: string;
    };
    /**
     * @description `status`가 `city`일 때만 `cityId`가 있습니다. `not_asked`는 묻지 않음(한국 기기), `skipped`는 물었지만 건너뜀입니다.
     *     `city`인데 `cityId`가 없으면 422 `request.inconsistent`(`required_by_status`), 그 밖의 상태인데 `cityId`가 있으면 `forbidden_by_status`입니다.
     */
    BirthPlace: {
      /** @enum {string} */
      status: 'not_asked' | 'skipped' | 'city';
      /** @description `City.id` */
      cityId?: string;
    };
    Birth: {
      calendar: components['schemas']['CalendarType'];
      date: components['schemas']['LunarOrSolarDate'];
      /**
       * @description `calendar`가 `solar`면 false입니다. 양력인데 true면 422 `request.inconsistent`(`forbidden_by_status`)입니다.
       *     음력 날짜가 존재하지 않으면(예 윤달이 없는 달의 윤달) 엔진 판정 422 `birth.invalid`입니다.
       */
      isLeapMonth: boolean;
      time: components['schemas']['BirthTime'];
      /** @enum {string} */
      gender: 'male' | 'female';
      /** @description 출생 시간대 IANA 이름(예 `Asia/Seoul`) */
      timezone: string;
      place: components['schemas']['BirthPlace'];
    };
    /** @enum {string} */
    CalendarType: 'solar' | 'lunar';
    /**
     * @description `status`가 `enabled`일 때만 `time`이 있습니다.
     *     `enabled`인데 `time`이 없으면 422 `request.inconsistent`(`required_by_status`), 그 밖의 상태인데 `time`이 있으면 `forbidden_by_status`입니다.
     */
    NotificationSetting: {
      /** @enum {string} */
      status: 'not_asked' | 'enabled' | 'disabled';
      /** @description HH:MM. 분은 5의 배수이며, 아니면 `pattern` 위반 400 `request.invalid`입니다. */
      time?: string;
    };
    /**
     * @description `notification`은 1.17.0부터 deprecated입니다(D157 ③⑤). 알림 설정은 계정이 아니라 기기에 있고, 새 앱은 `registerDevice`의 응답과 `updateDeviceNotification`을 씁니다.
     *     server는 이 필드를 요청을 보낸 로그인 세션의 활성 기기 설정으로 읽고 씁니다. 읽을 때 그 세션에 활성 기기가 없으면 `not_asked`이고,
     *     쓸 때 활성 기기가 없으면 저장할 곳이 없어 바꾸지 않습니다(응답은 `not_asked`). `ProfileInput`에서는 생략할 수 있고, 생략하면 기기 설정을 바꾸지 않습니다.
     */
    ProfileInput: {
      /** @description 호칭 */
      honorific: string;
      language: components['schemas']['Language'];
      /** @description 현재 기기 시간대 IANA 이름. "오늘"의 기준입니다. */
      currentTimezone: string;
      birth: components['schemas']['Birth'];
      notification?: components['schemas']['NotificationSetting'];
    };
    /**
     * @description `ProfileInput`의 모든 필드를 생략할 수 있습니다. 생략은 "바꾸지 않음"입니다.
     *     `birth`와 `notification`은 안쪽 필드를 합치지 않고 통째로 바꿉니다.
     *     `notification`은 1.17.0부터 deprecated입니다(D157 ③⑤). 알림 설정은 계정이 아니라 기기에 있고, 새 앱은 `registerDevice`의 응답과 `updateDeviceNotification`을 씁니다.
     *     server는 이 필드를 요청을 보낸 로그인 세션의 활성 기기 설정으로 읽고 씁니다. 읽을 때 그 세션에 활성 기기가 없으면 `not_asked`이고,
     *     쓸 때 활성 기기가 없으면 저장할 곳이 없어 바꾸지 않습니다(응답은 `not_asked`). `ProfileInput`에서는 생략할 수 있고, 생략하면 기기 설정을 바꾸지 않습니다.
     */
    ProfilePatch: {
      /** @description 호칭 */
      honorific?: string;
      language?: components['schemas']['Language'];
      /** @description 현재 기기 시간대 IANA 이름 */
      currentTimezone?: string;
      birth?: components['schemas']['Birth'];
      notification?: components['schemas']['NotificationSetting'];
    };
    /**
     * @description 저장된 프로필입니다. `birthCity`는 출생 도시(`birth.place.status`가 `city`일 때만)이고 이름은 프로필 언어입니다.
     *     `birthCity.longitude`는 계산에 쓴 저장된 경도입니다. 도시 자료가 바뀌어 저장된 도시를 찾지 못하면 `city`여도 `birthCity`를 뺍니다.
     *     계산 기준 화면의 경도 안내에 씁니다. 응답에만 있는 필드이며, 요청(`ProfileInput`·`ProfilePatch`)은 `birth.place.cityId`로만 보냅니다.
     *     `notification`은 1.17.0부터 deprecated입니다(D157 ③⑤). 알림 설정은 계정이 아니라 기기에 있고, 새 앱은 `registerDevice`의 응답과 `updateDeviceNotification`을 씁니다.
     *     server는 이 필드를 요청을 보낸 로그인 세션의 활성 기기 설정으로 읽고 씁니다. 읽을 때 그 세션에 활성 기기가 없으면 `not_asked`이고,
     *     쓸 때 활성 기기가 없으면 저장할 곳이 없어 바꾸지 않습니다(응답은 `not_asked`). `ProfileInput`에서는 생략할 수 있고, 생략하면 기기 설정을 바꾸지 않습니다.
     */
    Profile: {
      /** @description 호칭 */
      honorific: string;
      language: components['schemas']['Language'];
      /** @description 현재 기기 시간대 IANA 이름 */
      currentTimezone: string;
      birth: components['schemas']['Birth'];
      notification: components['schemas']['NotificationSetting'];
      birthCity?: components['schemas']['City'];
    };
    ProfileResponse: {
      profile: components['schemas']['Profile'];
      /** @description 오류가 아닌 호칭 경고. `code`는 `name.suffix_stripped` 또는 `name.suffix_warning`입니다. */
      warnings: components['schemas']['FieldError'][];
    };
    Pillar: {
      stem: components['schemas']['Stem'];
      branch: components['schemas']['Branch'];
    };
    Tag: {
      /** @description 태그 키(glossary `tag` 범주의 키) */
      key: string;
      /**
       * @description 태그의 길흉. 엔진 spec §7.7 표의 값입니다.
       * @enum {string}
       */
      polarity: 'good' | 'bad' | 'neutral';
    };
    /** @description 총운. `tag`는 대표 태그가 있을 때의 보조 문장입니다. */
    Fortune: {
      head: components['schemas']['SlotText'];
      tag?: components['schemas']['SlotText'];
    };
    DayTags: {
      /** @description 화면에 보일 대표 태그 0~2개 */
      featured: components['schemas']['Tag'][];
      /** @description 전체 태그 키 */
      all: string[];
    };
    /**
     * @description `characterReason`은 슬롯 `character.reason`(키 `character.reason.<dayKind>`)입니다.
     *     `dayStemTenGod`은 일진 천간의 십성(원국 일간 기준), `dayStemTenGodGroup`은 그 십성 묶음(예: 식상)이고 오늘 화면 총운의 결정 태그에 씁니다(D108).
     *     둘은 함께 담기거나 함께 빠지고, 엔진이 이 값을 내지 않는 규칙 버전(2026.11.0 전)의 응답에는 없습니다. 1.5.0에서 더했습니다.
     *     `guideCandidates`는 오늘의 질문 후보입니다(#806 ⑤, 1.6.0에서 더함). 첫 항목은 `guide`와 같고, 그 뒤로 같은 질문의 다른 변주,
     *     대표 태그 2순위의 질문, 일진 십성 묶음의 질문 순입니다(`messageKey`가 같은 항목은 변주만 다름). 원고가 없는 후보는 뺍니다.
     *     일기를 쓸 때 고른 항목의 `messageKey`와 `variant`를 `createDiary`의 `guideQuestion`으로 보냅니다.
     *     `lunar`는 그날의 한국 음력 날짜이고 같은 날짜의 `CalendarDay.lunar`와 같습니다(#806 ②, 1.8.0에서 더함).
     *     엔진이 이 값을 내지 않는 규칙 버전(2026.11.1 전)의 응답에는 없습니다.
     *     `dayVirtues`는 그날의 택일 덕일(천덕일, 월덕일)과 풀이 문장입니다(D124 ⑤, 1.11.0에서 더함). 오늘 화면 날짜 머리에 쓰고,
     *     모두에게 같은 날 정보입니다. 없는 날과 엔진이 이 값을 내지 않는 규칙 버전(2026.11.7 전)은 빈 배열이고, 둘인 날은 천덕일이 먼저입니다.
     */
    Daily: {
      /** Format: date */
      date: string;
      rulesetVersion: string;
      evidenceAccess: components['schemas']['EvidenceAccess'];
      dayPillar: components['schemas']['Pillar'];
      lunar?: components['schemas']['LunarDate'];
      dayStemTenGod?: components['schemas']['TenGod'];
      dayStemTenGodGroup?: components['schemas']['TenGodGroup'];
      dayKind: components['schemas']['DayKind'];
      characterReason: components['schemas']['SlotText'];
      fortune: components['schemas']['Fortune'];
      guide: components['schemas']['SlotText'];
      guideCandidates: components['schemas']['SlotText'][];
      cards: components['schemas']['DailyCards'];
      tags: components['schemas']['DayTags'];
      /** @description 일진과 원국의 관계 */
      relations: components['schemas']['Relation'][];
      notices: components['schemas']['Notice'][];
      dayVirtues: components['schemas']['DayVirtue'][];
    };
    /**
     * @description 택일 덕일 하나입니다(D124 ⑤). `text`는 날짜 머리의 덕일을 누르면 여는 풀이 시트 본문(슬롯 `explain.day_virtue`, 키 `day_virtue.<cheondeok|woldeok>`)이고,
     *     근거는 다른 문장과 같이 `evidenceAccess`를 따릅니다. 원고가 없는 항목은 빠집니다. 이름은 app 문구입니다.
     */
    DayVirtue: {
      kind: components['schemas']['DayVirtueKind'];
      text: components['schemas']['SlotText'];
    };
    /**
     * @description 택일 덕일 종류입니다. `cheondeok_day` 천덕일, `woldeok_day` 월덕일. 원국의 천덕귀인, 월덕귀인(`ShinsalKind`의 `cheondeok`, `woldeok`)과 다른 정보입니다. 열린 enum입니다.
     * @enum {string}
     */
    DayVirtueKind: 'cheondeok_day' | 'woldeok_day' | UnknownEnumValue;
    /**
     * @description `color`는 첫째 색 카드입니다. 숫자의 오행과 공유 이미지 색은 이 카드를 따릅니다(D119 ③④).
     *     `secondColor`는 색이 둘인 날(D119 ②)의 둘째 색(원전 기준)이고 그 밖의 날에는 없습니다(1.11.0에서 더함). 이날 `color`는 내 균형 기준 색입니다.
     *     두 카드의 `text`는 같은 슬롯 `daily.color`이고 키가 `color.balance.*`, `color.source.*`로 다릅니다. 각 카드 문장의 근거가 그 색의 근거입니다(D123 ②).
     *     색이 하나인 날의 `color`, `direction`, `number` 문장은 결과 오행이 그날 필요한 기운(바탕 오행)과 다르면 그 관계를 말하는 문장이고(D130, 1.13.1에서 적음),
     *     그때 `text.slot`은 `daily.color_relation`, `daily.direction_relation`, `daily.number_relation`, `text.messageKey`는 그 슬롯의 키입니다.
     *     근거와 오늘 이유는 같은 판정의 것이라 그대로입니다. app은 카드 자리로 문장을 고르고 `slot` 값으로 고르지 않습니다.
     *     `focusTime`은 낮(진시~술시)의 1등 시진, `nightFocusTime`은 그날 밤(그날 해시와 다음 날 자시~묘시)의 1등 시진입니다(D122, 1.11.0에서 더함).
     *     `previousNightFocusTime`은 전날 밤의 1등 시진이고, 요청 날짜가 프로필 현재 시간대의 오늘일 때만 있습니다(D122 ⑦, 1.11.0에서 더함).
     *     오늘 화면은 그날 낮 구간이 시작하기 전에는 `previousNightFocusTime`을, 그 뒤에는 `nightFocusTime`을 보입니다(D30, D122 ⑦, #1064).
     *     전환 시각은 프로필 현재 시간대에서 그날 진시가 시작하는 시각 `focusTime.hours[0].start`입니다. 시진 경계는 그 시간대 대표 경도의
     *     지방평균시로 정해 시간대마다 다릅니다(서울은 07:30). `hours`가 없는 응답(규칙 버전 2026.11.8 전)은 한국 시각 07:30으로 봅니다.
     *     지난 날짜는 그날 밤(`nightFocusTime`)으로 고정입니다. 두 밤 카드는 엔진이 밤 카드를 내지 않는 규칙 버전(2026.11.5 전)에는 없습니다.
     *     세 집중 시간 카드의 `text`는 같은 슬롯 `daily.focus_time`이고 키가 `focus_time.day`, `focus_time.night`로 다릅니다.
     */
    DailyCards: {
      color: components['schemas']['ColorCard'];
      secondColor?: components['schemas']['ColorCard'];
      direction: components['schemas']['DirectionCard'];
      number: components['schemas']['NumberCard'];
      focusTime: components['schemas']['FocusTimeCard'];
      nightFocusTime?: components['schemas']['FocusTimeCard'];
      previousNightFocusTime?: components['schemas']['FocusTimeCard'];
    };
    ColorCard: {
      element: components['schemas']['FiveElement'];
      role: components['schemas']['ElementRole'];
      text: components['schemas']['SlotText'];
    };
    DirectionCard: {
      direction: components['schemas']['Direction'];
      text: components['schemas']['SlotText'];
    };
    NumberCard: {
      number: number;
      text: components['schemas']['SlotText'];
    };
    /**
     * @description `picks`는 규칙 버전 2026.11.4부터 늘 1개이고 `fallback`은 늘 false입니다(D122, 대체가 없어짐). 그 전 규칙 버전은 1~2개입니다.
     *     `hours`는 이 구간의 시진 전부를 시간 순으로 담습니다(#1064, 1.12.0에서 더함). 낮 카드는 그날 진시~술시 7개, 밤 카드는 그날 해시와
     *     다음 날 자시~묘시 5개이고, 고르지 않는 시진(時破)도 들어 있습니다. 항목 값은 `picks`와 같은 규칙이고 `picks`의 시진은 여기 같은 시진과 같습니다.
     *     24시간 띠는 보이는 밤 카드의 `hours`와 그날 낮 카드의 `hours`로 그립니다. 엔진이 이 값을 내지 않는 규칙 버전(2026.11.8 전)에는 없습니다.
     */
    FocusTimeCard: {
      picks: components['schemas']['FocusSlot'][];
      fallback: boolean;
      text: components['schemas']['SlotText'];
      hours?: components['schemas']['FocusSlot'][];
    };
    /**
     * @description `dayDate`와 `dayPillar`는 이 시진이 속한 날짜와 그 일진입니다(#1008, 1.11.0에서 더함). 밤 카드의 자시~묘시는 카드 날짜의 다음 날입니다.
     *     둘은 함께 담기거나 함께 빠지고, 엔진이 이 값을 내지 않는 규칙 버전(2026.11.5 전)에는 없습니다.
     *     `reasons`는 규칙 버전 2026.11.4부터 늘 빈 배열입니다(D122, 가점 점수가 없어짐).
     */
    FocusSlot: {
      branch: components['schemas']['Branch'];
      /**
       * Format: date-time
       * @description 프로필 현재 시간대의 offset으로 나타냅니다.
       */
      start: string;
      /**
       * Format: date-time
       * @description 프로필 현재 시간대의 offset으로 나타냅니다.
       */
      end: string;
      /** @description 황도길시 */
      huangdaoLucky: boolean;
      /** Format: date */
      dayDate?: string;
      dayPillar?: components['schemas']['Pillar'];
      /** @description 가점 사유 식별자(glossary `focus_reason` 범주의 키) */
      reasons: ('gwiin' | 'yongsin' | 'huisin' | 'hap' | UnknownEnumValue)[];
    };
    /** @description `suppressedBy`는 `suppressed`가 true일 때만 있습니다. */
    Relation: {
      kind: components['schemas']['RelationKind'];
      natalPosition: components['schemas']['Position'];
      suppressed: boolean;
      suppressedBy?: components['schemas']['RelationKind'];
    };
    /**
     * @description 나의 사주 화면 묶음입니다.
     *     나의 사주 문장 셋은 근거 열람 권한과 상관없이 오고, 원고가 없거나 고를 값이 없으면 생략합니다(선택 필드).
     *     * `ilganHead`: 일간 소개 첫 문장(writing 슬롯 `chart.ilgan_head`, IA `my-saju.ilgan.head`). 키는 `ilgan.head.<pillars.day.stem>`이고 호칭을 씁니다.
     *     * `ilganBody`: 일간 소개 이어지는 문장(`chart.ilgan_body`, IA `my-saju.ilgan.body`). 키는 `ilgan.body.<pillars.day.stem>`입니다.
     *     * `yongsinSummary`: 용신과 행운 색 설명(`chart.yongsin_summary`, IA `my-saju.yongsin.body`). 키는 `yongsin.summary`이고 매개변수는 `yongsin.yongsin`입니다.
     */
    Chart: {
      rulesetVersion: string;
      evidenceAccess: components['schemas']['EvidenceAccess'];
      pillars: components['schemas']['ChartPillars'];
      tenGods: components['schemas']['TenGodAt'][];
      hiddenStems: components['schemas']['HiddenStemsAt'][];
      twelveStages: components['schemas']['TwelveStageAt'][];
      shinsal: components['schemas']['ShinsalAt'][];
      gongmang: components['schemas']['Branch'][];
      elementWeights: components['schemas']['ElementWeight'][];
      strength: components['schemas']['Strength'];
      yongsin: components['schemas']['Yongsin'];
      daeun: components['schemas']['Daeun'];
      seun: components['schemas']['SeunYear'][];
      notices: components['schemas']['Notice'][];
      ilganHead?: components['schemas']['SlotText'];
      ilganBody?: components['schemas']['SlotText'];
      yongsinSummary?: components['schemas']['SlotText'];
      /**
       * @description 원국 개인 해석("내 사주에서는")입니다. 근거 열람 권한이 없으면(`evidenceAccess: locked`) 이 필드가 없습니다(D60).
       *     원고가 없는 항목은 빠집니다. 앱은 누른 용어의 (`kind`, `position`, `index`, `shinsal`)로 항목을 찾습니다.
       */
      personalReadings?: components['schemas']['PersonalReading'][];
      /**
       * @description 잠긴 원국 개인 해석의 앞부분입니다(D106, 1.7.0에서 더함). 근거 열람 권한이 없고(`evidenceAccess: locked`) 미리보기 항목이 있을 때만 담깁니다.
       *     항목 모양은 `personalReadings`와 같되 `text`가 앞부분만 담습니다. 너무 짧아 자를 수 없는 항목은 빠지고, 빈 배열은 보내지 않습니다.
       */
      personalReadingPreviews?: components['schemas']['PersonalReading'][];
    };
    /**
     * @description 원국 개인 해석 한 항목입니다. 앱이 누른 용어를 (`kind`, `position`, `index`, `shinsal`)로 찾습니다.
     *     각 필드는 아래 `kind`에서만 있습니다.
     *     * `day_master` 일간. `position`은 `day_stem`.
     *     * `ten_god` 원국 천간·지지의 십성. `position`.
     *     * `hidden_ten_god` 지장간의 십성. `position`(지지)과 `index`(지장간 순서, 0이 정기).
     *     * `twelve_stage` 원국 지지의 12운성. `position`.
     *     * `shinsal` 원국 신살. `position`과 `shinsal`.
     *     * `daeun_stem_ten_god`·`daeun_branch_ten_god`·`daeun_twelve_stage` 대운. `index`는 `Daeun.periods` 순서. `position`은 없습니다.
     *     * `seun_ten_god` 세운. `index`는 `Chart.seun` 순서. `position`은 없습니다.
     *     `index`는 `hidden_ten_god`과 대운·세운 kind에서만 의미가 있고, 그 밖에는 없습니다.
     */
    PersonalReading: {
      /** @enum {string} */
      kind:
        | 'day_master'
        | 'ten_god'
        | 'hidden_ten_god'
        | 'twelve_stage'
        | 'shinsal'
        | 'daeun_stem_ten_god'
        | 'daeun_branch_ten_god'
        | 'daeun_twelve_stage'
        | 'seun_ten_god'
        | UnknownEnumValue;
      position?: components['schemas']['Position'];
      index?: number;
      shinsal?: components['schemas']['ShinsalKind'];
      text: components['schemas']['RenderedText'];
    };
    /** @description 원국 네 기둥. 출생 시각이 `unknown`이면 `hour`를 생략합니다. */
    ChartPillars: {
      year: components['schemas']['Pillar'];
      month: components['schemas']['Pillar'];
      day: components['schemas']['Pillar'];
      hour?: components['schemas']['Pillar'];
    };
    TenGodAt: {
      position: components['schemas']['Position'];
      tenGod: components['schemas']['TenGod'];
    };
    HiddenStemsAt: {
      position: components['schemas']['Position'];
      stems: components['schemas']['HiddenStem'][];
    };
    HiddenStem: {
      stem: components['schemas']['Stem'];
      tenGod: components['schemas']['TenGod'];
    };
    TwelveStageAt: {
      position: components['schemas']['Position'];
      stage: components['schemas']['TwelveStage'];
    };
    /**
     * @description `position`은 대표 자리이고 원국 개인 해석은 (`shinsal`, `position`)으로 찾습니다. `positions`는 신살이 걸친 자리 전부입니다(D124, 1.11.0에서 더함).
     *     한 글자 신살은 `[position]`, 일주 신살(괴강, 십악대패, 음착양차)은 `[day_stem, day_branch]`이고 대표는 `day_branch`,
     *     삼기는 세 천간 자리이고 대표는 첫 자리입니다. 늘 `position`을 담습니다.
     */
    ShinsalAt: {
      kind: components['schemas']['ShinsalKind'];
      position: components['schemas']['Position'];
      positions: components['schemas']['Position'][];
    };
    ElementWeight: {
      element: components['schemas']['FiveElement'];
      weight: number;
    };
    Strength: {
      score: number;
      level: components['schemas']['StrengthLevel'];
    };
    /**
     * @description `johuStem`은 조후 천간이 없으면 생략합니다.
     *     `basis`(용신 근거 문장)는 evidence 깊이라 응답의 `evidenceAccess`가 `locked`면 생략합니다.
     *     `basisPreview`는 잠겼을 때 그 문장의 앞부분이고, 열려 있거나 문장이 너무 짧으면 생략합니다(D106, 1.7.0에서 더함).
     */
    Yongsin: {
      yongsin: components['schemas']['FiveElement'];
      huisin: components['schemas']['FiveElement'];
      gisin: components['schemas']['FiveElement'];
      tonggwan: components['schemas']['FiveElement'];
      method: components['schemas']['YongsinMethod'];
      johuStem?: components['schemas']['Stem'];
      basis?: components['schemas']['SlotText'];
      basisPreview?: components['schemas']['RenderedText'];
    };
    Daeun: {
      /** @description 순행 여부 */
      forward: boolean;
      startYears: number;
      startMonths: number;
      periods: components['schemas']['DaeunPeriod'][];
    };
    DaeunPeriod: {
      pillar: components['schemas']['Pillar'];
      /** @description 만 나이 */
      startAge: number;
      /** @description 한국식 나이 */
      startAgeKorean: number;
      /** @description 대운이 실제로 시작하는 양력 연도(엔진 값 그대로). 다음 대운은 10년 뒤입니다. `startAgeKorean` = `startYear` - 출생 양력 연도 + 1이고, 출생 양력 연도는 음력 생일이면 양력으로 바꾼 날짜의 연도입니다. */
      startYear: number;
      stemTenGod: components['schemas']['TenGod'];
      branchTenGod: components['schemas']['TenGod'];
      twelveStage: components['schemas']['TwelveStage'];
    };
    SeunYear: {
      year: number;
      pillar: components['schemas']['Pillar'];
      tenGod: components['schemas']['TenGod'];
      relationsWithNatal: components['schemas']['RelationKind'][];
    };
    Calendar: {
      year: number;
      month: number;
      rulesetVersion: string;
      evidenceAccess: components['schemas']['EvidenceAccess'];
      days: components['schemas']['CalendarDay'][];
    };
    /**
     * @description `solarTerm`은 입절일에만 있습니다. `characterReason`은 슬롯 `character.reason`(키 `character.reason.<dayKind>`)입니다.
     *     `scoreItems`는 `score`를 이루는 항목(그날 시트의 길흉판정 내역)이고, 합이 `score`입니다. 항목이 없는 날은 빈 배열입니다(#806 ①, 1.6.0에서 더함).
     *     `dayVirtues`는 그날의 택일 덕일이고 같은 날짜의 `Daily.dayVirtues`와 같은 판정입니다(D124 ⑤, 1.11.0에서 더함). 없는 날과
     *     엔진이 이 값을 내지 않는 규칙 버전(2026.11.7 전)은 빈 배열입니다. 길흉 점수(`score`)에는 들어가지 않습니다(D124 ⑥).
     */
    CalendarDay: {
      /** Format: date */
      date: string;
      pillar: components['schemas']['Pillar'];
      lunar: components['schemas']['LunarDate'];
      solarTerm?: components['schemas']['SolarTerm'];
      dayKind: components['schemas']['DayKind'];
      characterReason: components['schemas']['SlotText'];
      luckLevel: components['schemas']['LuckLevel'];
      score: number;
      scoreItems: components['schemas']['ScoreItem'][];
      level: components['schemas']['SlotText'];
      dayVirtues: components['schemas']['DayVirtueKind'][];
    };
    /** @description 길흉 점수의 항목 하나입니다. `id`는 용어 사전 `score_item` 범주의 키(예 `yongsin_day`, `chung_day_or_month`)이고 이름은 거기서 찾습니다. */
    ScoreItem: {
      id: string;
      score: number;
    };
    LunarDate: {
      month: number;
      day: number;
      isLeapMonth: boolean;
    };
    SolarTerm: {
      kind: components['schemas']['SolarTermKind'];
      /**
       * Format: date-time
       * @description 프로필 현재 시간대의 offset으로 나타냅니다.
       */
      at: string;
    };
    ReactionInput: {
      /** @enum {string} */
      reaction: 'like';
    };
    Glossary: {
      seedVersion: string;
      lang: components['schemas']['Language'];
      /** @description 범주 → (값 → 이름). 범주는 writing `glossary.value_name` 키의 `<범주>`, 그리고 `tag`·`focus_reason`·`score_item`·`solar_term`입니다. */
      values: {
        [key: string]: {
          [key: string]: string;
        };
      };
      /** @description 용어 id → 뜻 문장(writing 슬롯 `term.meaning`, 키 `term.<용어 id>`) */
      meanings: {
        [key: string]: components['schemas']['RenderedText'];
      };
      /** @description 용어 id → 한자 표기(예 `ten_god.siksin` → `食神`). 풀이 시트 제목 옆에 씁니다. 한자 표기가 없는 용어는 키가 없습니다. */
      hanja: {
        [key: string]: string;
      };
    };
    PreviewRequest: {
      /** @description 앱 설치마다 만든 무작위 값 */
      installationId: string;
      /** @description 현재 기기 시간대 IANA 이름 */
      currentTimezone: string;
      birth: components['schemas']['Birth'];
    };
    /**
     * @description 로그인 없는 미리보기 결과. `evidenceAccess`는 항상 `locked`입니다. 미리보기는 근거 열람 권한과 무관하게 evidence 깊이를 담지 않으며,
     *     근거가 원래 없는 것과 구분하려고 이 값을 둡니다.
     *     `fortune.tag`가 IA `preview.fortune.body`입니다.
     */
    Preview: {
      /** Format: date */
      date: string;
      evidenceAccess: components['schemas']['EvidenceAccess'];
      dayKind: components['schemas']['DayKind'];
      /** @description 날의 성격 이름(writing `glossary.value_name`의 `day_kind`). 미리보기는 로그인 전이라 `getGlossary`를 쓸 수 없어 이름을 함께 싣습니다(D68②). */
      dayKindName: string;
      fortune: components['schemas']['Fortune'];
      featuredTags: components['schemas']['Tag'][];
      notices: components['schemas']['Notice'][];
    };
    BirthHourRequest: {
      /** @description 앱 설치마다 만든 무작위 값 */
      installationId: string;
      calendar: components['schemas']['CalendarType'];
      date: components['schemas']['LunarOrSolarDate'];
      /** @description `calendar`가 `solar`면 false입니다. 양력인데 true면 422 `request.inconsistent`(`forbidden_by_status`)입니다. */
      isLeapMonth: boolean;
      /** @description HH:MM */
      time: string;
    };
    /** @description 음력 날짜를 양력으로 바꿔 달라는 요청입니다. `date`는 음력 연·월·일입니다. */
    LunarDateRequest: {
      /** @description 앱 설치마다 만든 무작위 값 */
      installationId: string;
      date: components['schemas']['LunarOrSolarDate'];
      /** @description 윤달이면 true입니다. 그해 그 달에 윤달이 없으면 422 `date.invalid`입니다. */
      isLeapMonth: boolean;
    };
    LunarConversion: {
      /**
       * Format: date
       * @description 변환한 양력 날짜
       */
      solarDate: string;
      /** @description 그해 그 음력 달에 윤달이 있는지 */
      monthHasLeap: boolean;
    };
    BirthHour: {
      branch: components['schemas']['Branch'];
      /** @description HH:MM, 벽시계 기준 */
      start: string;
      /** @description HH:MM, 벽시계 기준 */
      end: string;
    };
    DiaryInput: {
      /** Format: date */
      date: string;
      body: string;
      guideQuestion?: components['schemas']['GuideChoice'];
      /**
       * @description true면 이 편에 가이드 질문을 붙이지 않습니다(D116, 1.10.0에서 더함). `guideQuestion`과 함께 보내지 않습니다.
       * @default false
       */
      withoutGuideQuestion?: boolean;
    };
    /** @description 일기를 쓸 때 고른 오늘의 질문입니다. `Daily.guideCandidates` 항목의 `messageKey`와 `variant`를 그대로 보냅니다(1.6.0에서 더함). */
    GuideChoice: {
      messageKey: string;
      variant: string;
    };
    DiaryBodyInput: {
      body: string;
    };
    /**
     * @description `guideQuestion`은 이 편을 쓸 때 고른 오늘의 질문(`createDiary`의 `guideQuestion`)의 렌더된 원문입니다. 고르지 않고 쓴 편과 1.6.0 전에 쓴 편은
     *     그날 첫 편을 쓸 때 보인 기본 질문이고, 그날 가이드 질문이 없었거나 질문을 떼고 쓴 편(`withoutGuideQuestion`, D116)이면 생략합니다.
     *     `tags`·`rulesetVersion`·`dayKind`는 그날 첫 편을 쓸 때 기록한 날짜 기록이고 같은 날 일기에 똑같이 붙습니다.
     *     `dayKind`는 그때 본 날의 성격이며 사주 정보를 고쳐도 바뀌지 않습니다(D90 ①). 이름은 용어 사전 `day_kind.*`에서 찾습니다.
     *     1.1.0 전에 만든 날짜 기록에는 값이 없어 생략합니다(1.1.0에서 더함).
     */
    Diary: {
      /** Format: uuid */
      id: string;
      /** Format: date */
      date: string;
      body: string;
      guideQuestion?: components['schemas']['RenderedText'];
      tags: components['schemas']['DayTags'];
      rulesetVersion: string;
      dayKind?: components['schemas']['DayKind'];
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string;
    };
    /** @description `nextCursor`가 없으면 마지막 쪽입니다. */
    DiaryList: {
      items: components['schemas']['DiarySummary'][];
      nextCursor?: string;
    };
    /**
     * @description `dayKind`는 `Diary.dayKind`와 같은 날짜 기록 값입니다. 일기를 쓸 때 본 날의 성격이며 사주 정보를 고쳐도 바뀌지 않습니다(D96).
     *     1.1.0 전에 만든 날짜 기록에는 값이 없어 생략합니다(1.2.0에서 더함).
     *     `allTags`는 그날 사주 기운 태그 전부입니다(D115, 1.10.0에서 더함). 대표 태그(`featuredTags`)가 순위 순으로 앞에 오고, 나머지는 엔진이 낸 순서입니다.
     *     `dayKind`, `featuredTags`와 같이 그날 첫 편을 쓸 때 기록한 값이라 사주 정보를 고쳐도 바뀌지 않습니다(D90 ①, D96). 태그가 없는 날은 빈 배열입니다.
     */
    DiarySummary: {
      /** Format: uuid */
      id: string;
      /** Format: date */
      date: string;
      /** Format: date-time */
      createdAt: string;
      /** @description 본문 앞 100자 */
      excerpt: string;
      featuredTags: components['schemas']['Tag'][];
      allTags: components['schemas']['Tag'][];
      dayKind?: components['schemas']['DayKind'];
    };
    /**
     * @description `dayKinds`는 `DayKind` 네 값을 하나씩 모두 담고(수가 0이어도 담음), 순서는 정하지 않습니다.
     *     값은 날짜 기록의 `dayKind`(D96, 쓸 때 본 날의 성격)이고, 1.1.0 전에 만든 날짜 기록처럼 `dayKind`가 없는 날은 어디에도 세지 않습니다.
     *     `topTags`는 날짜 기록의 대표 태그(`DiarySummary.featuredTags`) 기준으로 그 태그가 붙은 날짜 수가 많은 순이고 최대 3개입니다.
     *     수가 같으면 태그 키 오름차순입니다. `tag.polarity`는 그 태그가 붙은 가장 최근 날짜의 값입니다.
     */
    DiaryStats: {
      /** @description 살아 있는 일기 편수 */
      entryCount: number;
      dayKinds: components['schemas']['DayKindCount'][];
      topTags: components['schemas']['TagCount'][];
    };
    DayKindCount: {
      dayKind: components['schemas']['DayKind'];
      /** @description 그날 성격으로 기록된, 살아 있는 일기가 있는 날짜 수 */
      days: number;
    };
    TagCount: {
      tag: components['schemas']['Tag'];
      /** @description 그 대표 태그가 붙은, 살아 있는 일기가 있는 날짜 수 */
      days: number;
    };
    /**
     * @description `time`은 `allDay`가 false일 때만 있습니다. `allDay`가 false인데 `time`이 없으면 422 `request.inconsistent`(`required_by_status`),
     *     `allDay`가 true인데 `time`이 있으면 `forbidden_by_status`입니다.
     */
    ScheduleInput: {
      /** Format: date */
      date: string;
      allDay: boolean;
      /** @description HH:MM */
      time?: string;
      title: string;
      memo?: string;
    };
    /**
     * @description `ScheduleInput`의 모든 필드를 생략할 수 있습니다. 생략은 "바꾸지 않음"입니다.
     *     `allDay`를 true로 바꾸면 `time`이 지워집니다. 적용한 결과로 짝을 검사합니다. `allDay`를 false로 바꾸면서 `time`이 없고 기존에도 없으면
     *     422 `request.inconsistent`(`required_by_status`, field `/time`), 결과가 `allDay` true인데 `time`을 함께 보내면 `forbidden_by_status`입니다.
     *     `memo`는 빈 문자열로 지웁니다.
     */
    SchedulePatch: {
      /** Format: date */
      date?: string;
      allDay?: boolean;
      /** @description HH:MM */
      time?: string;
      title?: string;
      memo?: string;
    };
    /** @description `time`은 `allDay`가 false일 때만 있습니다. */
    Schedule: {
      /** Format: uuid */
      id: string;
      /** Format: date */
      date: string;
      allDay: boolean;
      /**
       * @description HH:MM. 프로필의 현재 시간대(`currentTimezone`) 벽시계 시각입니다(D30과 같은 기준).
       *     끝 시각(길이) 필드는 없습니다.
       */
      time?: string;
      title: string;
      /** @description 메모. 빈 문자열로 저장하면 메모 없음으로 보고 생략합니다. */
      memo?: string;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string;
    };
    ScheduleList: {
      items: components['schemas']['Schedule'][];
    };
    /** @enum {string} */
    DevicePlatform: 'ios' | 'android';
    DeviceInput: {
      /**
       * Format: uuid
       * @description app이 설치본마다 처음 실행할 때 만들어 기기 안에만 두는 값입니다(D157 ③). 재설치와 새 기기에서 새 값이고, 백업과 기기 이전으로 옮기지 않습니다.
       *     1.17.0 전 앱은 보내지 않습니다.
       */
      installationId?: string;
      /** @description FCM 토큰. 알림 권한이 없어 받지 못했으면 생략합니다. `installationId`가 없으면 필수입니다. */
      fcmToken?: string;
      platform: components['schemas']['DevicePlatform'];
    };
    Device: {
      /** Format: uuid */
      id: string;
      /**
       * Format: uuid
       * @description 등록한 설치 id. 1.17.0 전 앱이 등록해 아직 설치 id가 없는 기기는 생략합니다.
       */
      installationId?: string;
      platform: components['schemas']['DevicePlatform'];
      notification: components['schemas']['NotificationSetting'];
    };
    /** @description 문의 한 건(D102). 사용자는 `message`, `replyEmail`만 쓰고 나머지는 app이 붙입니다. */
    InquiryInput: {
      /** @description 문의 내용. 공백이 아닌 글자가 하나 이상 있어야 합니다. */
      message: string;
      /**
       * Format: email
       * @description 답장 받을 메일 주소(받은 메일의 Reply-To)
       */
      replyEmail: string;
      /** @description 앱 버전과 빌드 번호(예 `1.0.0+4`) */
      appVersion: string;
      /** @description OS 이름과 버전(예 `Android 15`, `iOS 18.1`) */
      os: string;
      /** @description 기종(예 `Pixel 8`, `iPhone15,2`) */
      deviceModel: string;
    };
    /** @description 광고 제거권. `active`가 true일 때만 `expiresAt`이 있고, 이어 붙인 대기 구간까지 포함한 끝입니다. */
    AdFree: {
      active: boolean;
      /** Format: date-time */
      expiresAt?: string;
    };
    /**
     * @description 근거 열람 권한(D60). `active`가 true면 `expiresAt`과 `source`가 있습니다.
     *     여러 부여(예 보상형 광고와 광고 제거권)가 겹치면 만료가 가장 늦은 부여의 `expiresAt`·`source`를 보냅니다.
     *     `rewarded_ad`는 보상형 광고(처리한 시각부터 2시간), `ad_free_pass`는 광고 제거권 기간, `subscription`은 구독입니다.
     */
    Insight: {
      active: boolean;
      /** Format: date-time */
      expiresAt?: string;
      /** @enum {string} */
      source?: 'rewarded_ad' | 'ad_free_pass' | 'subscription' | UnknownEnumValue;
    };
    /**
     * @description 구매 상태. 열린 enum이라 app은 모르는 값이 와도 그 항목을 기본 표시로 보입니다.
     *     기간 상품은 `active`·`pending`·`expired`·`refunded`, 기간 없는 상품은 `owned`·`refunded`입니다.
     *     합치기 전에 끝난 다른 유저 계정의 구매는 현재 유저 계정에 구간이 없어 `expired`이고 `period`가 없습니다.
     * @enum {string}
     */
    PurchaseStatus: 'active' | 'pending' | 'expired' | 'refunded' | 'owned' | UnknownEnumValue;
    /**
     * @description 기간 상품만 있는 이 유저 계정의 사용 구간. 합친 구매는 현재 유저 계정의 구간만 담습니다.
     *     `refunded`면 실제로 쓴 구간(`startsAt`부터 원래 끝과 끊은 시각 중 이른 것)이고, 시작 전에 환불됐으면 `period`가 없습니다.
     *     `pending` 구간은 환불이나 합치기로 앞당겨질 수 있습니다.
     *     합치기 전에 끝난 구매는 현재 유저 계정에 구간이 없어 `expired`이고 `period`가 없습니다.
     */
    PurchasePeriod: {
      /** Format: date-time */
      startsAt: string;
      /** Format: date-time */
      endsAt: string;
    };
    Purchase: {
      /**
       * @description 스토어 상품 식별자(App Store, Google Play 상품 id, 예 `ad_free_1m`)입니다. RevenueCat 내부 상품 id(`prod…`)가 아닙니다.
       *     광고 제거권은 두 스토어와 RevenueCat Test Store가 같은 식별자 하나를 씁니다. 이름은 app이 자기 문구나 스토어 이름에서 찾습니다.
       *     server 상품 목록에 없는 상품(설정 실수)은 바꿀 값이 없어 RevenueCat 상품 id가 그대로 올 수 있습니다(1.13.3에서 분명히 함, server S166).
       */
      productId: string;
      /** Format: date-time */
      purchasedAt: string;
      status: components['schemas']['PurchaseStatus'];
      period?: components['schemas']['PurchasePeriod'];
    };
    PurchaseList: {
      /** @description 최근 구매 먼저 */
      items: components['schemas']['Purchase'][];
    };
    Entitlements: {
      adFree: components['schemas']['AdFree'];
      insight: components['schemas']['Insight'];
    };
    City: {
      /** @description GeoNames id */
      id: string;
      /** @description 요청 언어의 이름 */
      name: string;
      /** @description ISO 3166-1 alpha-2 */
      country: string;
      /** @description 요청 언어의 나라 이름 */
      countryName: string;
      /** @description 1차 행정구역 이름. GeoNames에 없으면 생략합니다. */
      regionName?: string;
      /** @description IANA 이름 */
      timezone: string;
      /** @description 경도(도 단위 소수, 동경 양수·서경 음수). 출생 시각의 경도 보정에 쓰는 값입니다. */
      longitude: number;
    };
    CityList: {
      dataVersion: string;
      items: components['schemas']['City'][];
    };
    AppConfig: {
      minimumVersion: components['schemas']['MinimumVersion'];
      recommendedVersion?: components['schemas']['RecommendedVersion'];
      legal: components['schemas']['LegalLinks'];
    };
    /**
     * @description 이용약관·개인정보 처리방침 정적 페이지의 절대 주소입니다(D80). app은 주소를 상수로 두지 않고 이 값을 씁니다.
     *     주소에는 query가 없고, app이 화면 언어로 `?lang=ko|en|ja`를 붙여 엽니다.
     *     페이지는 랜딩 사이트(web)가 냅니다(D162). `lang`이 없거나 모르는 값이면 web이 브라우저 언어, 그것도 모르면 `en`으로 엽니다.
     */
    LegalLinks: {
      /**
       * Format: uri
       * @description 이용약관 주소(예 `https://<랜딩 사이트>/legal/terms`)
       */
      terms: string;
      /**
       * Format: uri
       * @description 개인정보 처리방침 주소(예 `https://<랜딩 사이트>/legal/privacy`)
       */
      privacy: string;
    };
    /** @description 플랫폼별 최소 앱 버전(semver 문자열) */
    MinimumVersion: {
      ios: string;
      android: string;
    };
    /**
     * @description 플랫폼별 권장 앱 버전(semver 문자열, D154)입니다. 1.16.0에서 더했습니다.
     *     앱 버전이 최소 버전 이상이고 권장 버전보다 낮으면 app이 업데이트를 권합니다. 최소 버전 미만이면 강제 업데이트만 봅니다.
     *     `0.0.0`은 권장 없음입니다. server는 이 필드를 늘 보내지만, 이 필드가 없는 응답도 권장 없음으로 봅니다.
     *     권장 버전이 최소 버전보다 낮을 수 있고, 그때도 오류가 아닙니다.
     */
    RecommendedVersion: {
      ios: string;
      android: string;
    };
    Health: {
      /** @enum {string} */
      status: 'ok';
    };
    QuizParticipationRequest: {
      /** @description 참여한 결과 id. 그 테스트의 결과 목록에 있어야 합니다. */
      resultId: string;
    };
    QuizStats: {
      /**
       * Format: int64
       * @description 모든 결과의 참여 수 합계
       */
      total: number;
      /** @description 숫자를 보여 줄 최소 `total` */
      displayThreshold: number;
      /** @description 허용 목록의 결과 전부, 목록 순서(0 포함) */
      results: components['schemas']['QuizResultCount'][];
    };
    QuizResultCount: {
      id: string;
      /** Format: int64 */
      count: number;
    };
    TossSessionRequest: {
      /** @description 토스 SDK가 준 인증 코드. 식별키는 받지 않습니다. */
      code: string;
    };
    BuyerSession: {
      accessToken: string;
      /** Format: date-time */
      expiresAt: string;
    };
    ContentOrderRequest: {
      /** @description 토스 주문 id */
      orderId: string;
    };
    /** @description 콘텐츠를 한 번 쓰는 티켓입니다. `reportNumber`는 이미 쓴 티켓에만 있습니다. */
    ContentTicket: {
      /** Format: uuid */
      id: string;
      /** @description 콘텐츠 id(예 `new-year-2027`) */
      contentId: string;
      /** Format: date-time */
      createdAt: string;
      reportNumber?: string;
    };
    ContentTicketList: {
      items: components['schemas']['ContentTicket'][];
    };
    /**
     * @description 만드는 중, 완성, 실패, 환불. 열린 enum입니다. 모르는 값이면 열 수 없는 리포트로 다룹니다.
     * @enum {string}
     */
    ContentReportStatus: 'making' | 'ready' | 'failed' | 'refunded' | UnknownEnumValue;
    /** @description 리포트의 주인공. 규칙은 `ContentReportInput`의 `name`, `birth`와 같습니다. */
    ContentReportSubject: {
      /** @description 부를 이름 */
      name: string;
      birth: components['schemas']['Birth'];
    };
    ContentReportInput: {
      /** Format: uuid */
      ticketId: string;
      /** @description 부를 이름. 10자까지이고, 세는 법과 쓸 수 있는 글자는 프로필의 `honorific`과 같습니다. */
      name: string;
      birth: components['schemas']['Birth'];
    };
    ContentReportCheck: {
      /**
       * Format: date
       * @description 태어난 날의 양력 날짜. 이미 산 리포트의 `solarBirthDate`와 견줍니다.
       */
      solarBirthDate: string;
    };
    ContentReportSummary: {
      /** @description 리포트 번호. 숫자와 영어 대문자 12자이고, 문의와 환불 때 씁니다. 번호만으로는 리포트를 열 수 없습니다. */
      number: string;
      contentId: string;
      status: components['schemas']['ContentReportStatus'];
      name: string;
      birth: components['schemas']['Birth'];
      /**
       * Format: date
       * @description 태어난 날의 양력 날짜(1.21.0에서 더함). 음력과 양력으로 다르게 넣은 같은 생일을 견주는 값입니다. 음력을 양력으로 바꾸지 못한 때에는 없습니다.
       */
      solarBirthDate?: string;
      /** Format: date-time */
      createdAt: string;
      /**
       * Format: date-time
       * @description 이 시각에 부를 이름, 사주 정보, 본문을 지웁니다(신년 리포트는 한국 시각 2029-02-04 0시).
       */
      expiresAt: string;
      /**
       * @description 달력 무늬를 그리는 값입니다(1.19.0에서 더함). 해의 첫날(신년 리포트 2027은 2027-02-04)부터 하루에 한 글자이고,
       *     본문의 `calendar.days`와 순서와 수가 같습니다. `v`는 `very_good`, `g`는 `good`, `n`은 `neutral`, `c`는 `caution`입니다.
       *     `status`가 `ready`일 때만 있습니다.
       * @example ngvnncg
       */
      dayLevels?: string;
      /** @description 그해의 제목입니다(1.23.0에서 더함). 본문의 `newYear.theme.title`과 같은 글이고, `status`가 `ready`일 때만 있습니다. 앞서 만든 리포트에도 있습니다. */
      title?: string;
    };
    ContentReportList: {
      items: components['schemas']['ContentReportSummary'][];
    };
    /** @description 본문은 콘텐츠마다 필드가 따로입니다. 신년 리포트는 `newYear`이고 `status`가 `ready`일 때만 있습니다. */
    ContentReport: {
      number: string;
      contentId: string;
      status: components['schemas']['ContentReportStatus'];
      name: string;
      birth: components['schemas']['Birth'];
      /**
       * Format: date
       * @description 태어난 날의 양력 날짜(1.21.0에서 더함). 음력과 양력으로 다르게 넣은 같은 생일을 견주는 값입니다. 음력을 양력으로 바꾸지 못한 때에는 없습니다.
       */
      solarBirthDate?: string;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      expiresAt: string;
      newYear?: components['schemas']['NewYearReport'];
    };
    /**
     * @description 신년 리포트 본문입니다. 필드 순서가 화면 순서입니다.
     *     문장은 server가 골라 이어 붙인 완성된 글이고, 간지, 날짜, 등급은 화면이 그릴 값입니다. `paragraphs`는 단락마다 하나입니다.
     *     해당하는 것이 없는 항목은 필드를 뺍니다. 화면은 그 자리를 통째로 뺍니다.
     */
    NewYearReport: {
      year: number;
      pillar: components['schemas']['Pillar'];
      /**
       * Format: date
       * @description 이 해의 첫날(입춘 기준, 포함)
       */
      start: string;
      /**
       * Format: date
       * @description 이 해의 마지막 날(포함)
       */
      end: string;
      headline: components['schemas']['ReportText'];
      glance?: components['schemas']['ReportGlance'];
      natal: components['schemas']['ReportNatal'];
      daeun: components['schemas']['ReportDaeun'];
      theme: components['schemas']['ReportTheme'];
      /** @description 일, 돈, 관계, 몸과 마음 순서로 네 개 */
      topics: components['schemas']['ReportTopic'][];
      /** @description 寅월부터 열두 달. 날짜가 빈틈없이 이어집니다. */
      months: components['schemas']['ReportMonth'][];
      /** @description 남은 달의 머리글입니다(1.23.0에서 더함). 끝난 달이 하나라도 있고 이레가 넘게 남은 달이 있을 때만 있습니다. */
      monthsAhead?: components['schemas']['ReportText'];
      /** @description 지나온 달의 끝에 묶는 글입니다(1.23.0에서 더함). 끝난 달이 셋 이상일 때만 있습니다. */
      monthsPast?: components['schemas']['ReportText'];
      calendar: components['schemas']['ReportCalendar'];
      specialDays: components['schemas']['ReportSpecialDays'];
      /**
       * @description 그 사람에게 유난한 특별한 날의 이름표입니다(1.21.0에서 더함). 유난한 차례이고, 이 순서대로 보여 줍니다.
       *     같은 `family`는 하나뿐입니다. 해당하는 것이 없으면 빈 배열이고, 이 기능 전에 만든 리포트에는 필드가 없습니다.
       */
      tags?: components['schemas']['ReportTag'][];
      rarity?: components['schemas']['ReportRarity'];
      wrap: components['schemas']['ReportText'];
    };
    /**
     * @description 한 해를 한눈에 보는 석 줄입니다(1.22.0에서 더함). 가장 힘낼 때, 조심할 때, 하나만 기억할 것입니다. 이 기능 전에 만든 리포트에는 필드가 없습니다.
     *     `good`인 달은 `months`에서도 `flow`가 `good`이고, `caution`인 달은 `caution`입니다.
     *     리포트를 만든 날에 이미 끝난 달과 이레가 넘게 남지 않은 달(`daysLeft`가 7 이하)은 고르지 않습니다. 1.23.0 전에 만든 리포트는 끝난 달만 뺐습니다.
     */
    ReportGlance: {
      good: components['schemas']['ReportGlanceMonth'];
      caution: components['schemas']['ReportGlanceMonth'];
      remember: components['schemas']['ReportText'];
    };
    /** @description 한눈에 보는 달 하나입니다. 그런 달이 없으면 `start`와 `end`가 함께 없고, `text`가 없다는 것을 말합니다. */
    ReportGlanceMonth: {
      /**
       * Format: date
       * @description 그달의 첫날. `months`의 한 달과 같습니다.
       */
      start?: string;
      /**
       * Format: date
       * @description 그달의 마지막 날(포함)
       */
      end?: string;
      text: components['schemas']['ReportText'];
      /**
       * @description 함께 보일 때입니다(1.23.0에서 더함). 날짜 순서이고, 잇따르는 달은 한 덩이로 묶습니다. 덩이의 시작과 끝은 `months`의 경계와 같습니다.
       *     `good`은 가장 좋은 달과 `similar`의 달이고, `caution`은 고른 달과 점수가 같은 달, 그리고 그 달들과 끊기지 않고 이어진 조심할 달입니다. 고른 달(`start`, `end`)은 늘 들어 있습니다.
       *     그런 달이 없거나 1.23.0 전에 만든 리포트면 필드가 없습니다.
       */
      periods?: components['schemas']['ReportPeriod'][];
      similar?: components['schemas']['ReportGlanceSimilar'];
      /**
       * @description 지나온 달 가운데 가장 좋았던 달입니다(1.23.0에서 더함). `glance.good`에서 남은 달에 좋은 달이 없을 때만 있습니다.
       *     그때 함께 보일 "남은 날 가운데 가장 좋은 날"은 `specialDays.best`입니다.
       */
      passed?: components['schemas']['ReportPeriod'];
    };
    /**
     * @description 고른 달과 함께 말하는 다른 달입니다(1.23.0에서 더함). 그런 달이 없으면 필드가 없습니다. `text`는 머리말입니다.
     *     `glance.good`은 비슷하게 좋은 달입니다. 셋째보다 더 있으면 그 사실을 `text`가 말합니다.
     *     `glance.caution`은 조심할 때가 서로 떨어져 있을 때, 고른 달이 없는 때마다 가장 조심할 달 하나입니다(1.25.0에서 더함). 그 달이 든 때는 `periods`에 있습니다. 이어진 때가 하나뿐이면 없습니다.
     */
    ReportGlanceSimilar: {
      text: components['schemas']['ReportText'];
      /** @description 고른 달(`start`, `end`)을 뺀 나머지. 날짜 순서입니다. */
      months: components['schemas']['ReportSimilarMonth'][];
    };
    ReportSimilarMonth: {
      /** Format: date */
      start: string;
      /**
       * Format: date
       * @description 마지막 날(포함)
       */
      end: string;
      text: components['schemas']['ReportText'];
    };
    /** @description 이어지는 날입니다. */
    ReportPeriod: {
      /** Format: date */
      start: string;
      /**
       * Format: date
       * @description 마지막 날(포함)
       */
      end: string;
    };
    /** @description 타고난 사주입니다. 출생 시간을 모르면 `pillars.hour`가 없습니다. */
    ReportNatal: {
      pillars: components['schemas']['ChartPillars'];
      strength: components['schemas']['StrengthLevel'];
      yongsin: components['schemas']['FiveElement'];
      paragraphs: components['schemas']['ReportText'][];
      /**
       * @description 사주에서 보는 태어난 해가 평소 아는 띠와 다를 수 있는 까닭입니다(1.25.0에서 더함).
       *     1월 1일부터, 그해 입춘과 설 가운데 늦은 날의 전날까지 태어난 사람에게만 있습니다. 앞서 만든 리포트에는 없습니다.
       */
      yearNote?: components['schemas']['ReportText'];
    };
    /** @description 지금 지나는 10년입니다. 첫 대운 전이면 `period`가 없고 글만 있습니다. */
    ReportDaeun: {
      period?: components['schemas']['ReportDaeunPeriod'];
      paragraphs: components['schemas']['ReportText'][];
    };
    ReportDaeunPeriod: {
      pillar: components['schemas']['Pillar'];
      startYear: number;
      /** @description 마지막 해(포함). `startYear`의 9년 뒤입니다. */
      endYear: number;
    };
    /** @description 그해의 제목과 풀이입니다. `meetings`는 해의 간지가 원국과 만나는 자리이고 없으면 빈 배열입니다. 그때도 `paragraphs`에 그에 맞는 글이 있습니다. */
    ReportTheme: {
      title: components['schemas']['ReportText'];
      paragraphs: components['schemas']['ReportText'][];
      meetings: components['schemas']['ReportMeeting'][];
    };
    ReportMeeting: {
      kind: components['schemas']['RelationKind'];
      natalPosition: components['schemas']['Position'];
      text: components['schemas']['ReportText'];
    };
    /**
     * @description 일, 돈, 관계, 몸과 마음. 열린 enum입니다. 모르는 값이면 그 주제를 건너뜁니다.
     * @enum {string}
     */
    ReportTopicKind: 'work' | 'money' | 'people' | 'rest' | UnknownEnumValue;
    ReportTopic: {
      topic: components['schemas']['ReportTopicKind'];
      paragraphs: components['schemas']['ReportText'][];
      /** @description 눈여겨볼 달. `good`과 `busy` 가운데 많아야 하나, `caution`이 많아야 하나이고 `caution`이 뒤입니다. 없으면 빈 배열입니다. */
      notableMonths: components['schemas']['ReportNotableMonth'][];
    };
    /**
     * @description `good`은 그 주제가 잘 풀리는 달, `busy`는 그 일이 커져 챙길 것이 많은 달, `caution`은 조심할 달입니다.
     *     `good`이 될 수 있는 달이 여럿이면 가장 뚜렷한 달이라 `glance.good`과 어긋나지 않습니다(1.25.0 전에 만든 리포트는 가장 이른 달).
     *     `rest`(몸과 마음)의 `good`은 몸이 가벼운 달, `caution`은 몸을 아끼면 좋은 달입니다.
     *     `caution`인 달은 `months`에서도 `flow`가 `caution`입니다. `text`는 1.19.1부터 네 주제에 모두 있고, 그 전에 만든 리포트의 `rest`에는 없습니다.
     */
    ReportNotableMonth: {
      /** @enum {string} */
      kind: 'good' | 'busy' | 'caution';
      /** Format: date */
      start: string;
      /** Format: date */
      end: string;
      text?: components['schemas']['ReportText'];
    };
    /**
     * @description `meeting`은 그달의 글자가 원국의 한 자리와 만나는 이야기입니다. `text`와 이어지지 않는 다른 이야기라 나눠 보여 줍니다.
     *     한 해에 많아야 네 달에만 있고, 없으면 필드가 없습니다. 1.20.0 전에 만든 리포트에는 없고 그 문장이 `text` 끝에 들어 있습니다.
     */
    ReportMonth: {
      pillar: components['schemas']['Pillar'];
      /** Format: date */
      start: string;
      /**
       * Format: date
       * @description 마지막 날(포함)
       */
      end: string;
      /**
       * @description 그 달의 흐름. 날의 등급(`LuckLevel`)과 다른 값입니다.
       * @enum {string}
       */
      flow: 'good' | 'neutral' | 'caution';
      /**
       * @description 리포트를 만든 날에 이미 끝난 달이면 true입니다(1.22.0에서 더함). 화면은 "지나온 달"로 표시하고 남은 달 뒤에 둡니다. `months`의 순서는 그대로입니다.
       *     끝난 달의 `text`는 그달을 돌아보는 짧은 글이고 `meeting`은 없습니다. 1.22.2 전에 만든 리포트에는 남은 달과 같은 모양의 글과 `meeting`이 들어 있을 수 있습니다.
       *     이 기능 전에 만든 리포트에는 없습니다. 없으면 표시하지 않습니다.
       */
      past?: boolean;
      /**
       * @description 리포트를 만든 날보다 먼저 시작해 아직 끝나지 않은 달의 남은 날 수입니다(1.23.0에서 더함). 만든 날을 넣어 셉니다. 많아야 한 달에만 있습니다.
       *     7 이하이면 거의 끝난 달입니다. 그달의 `text`는 며칠 남았다고 말하는 짧은 글이고 `meeting`은 없습니다.
       */
      daysLeft?: number;
      text: components['schemas']['ReportText'];
      meeting?: components['schemas']['ReportMeeting'];
    };
    /**
     * @description 하루하루 달력입니다. 등급은 앱의 달력(`CalendarDay.luckLevel`)과 같은 판정입니다.
     *     `counts`는 `countsFrom`부터 `end`까지 센 수이고, `text`가 말하는 수도 같습니다.
     */
    ReportCalendar: {
      text: components['schemas']['ReportText'];
      counts: components['schemas']['ReportLevelCounts'];
      /**
       * Format: date
       * @description 수를 세기 시작한 날입니다(1.22.0에서 더함). 그해의 첫날과 리포트를 만든 날 가운데 늦은 쪽입니다.
       *     이 기능 전에 만든 리포트에는 없고, 그때 `counts`는 `start`부터 센 수입니다.
       */
      countsFrom?: string;
      /** @description `start`부터 `end`까지 하루도 빠짐없이 */
      days: components['schemas']['ReportDay'][];
    };
    ReportLevelCounts: {
      veryGood: number;
      good: number;
      neutral: number;
      caution: number;
    };
    ReportDay: {
      /** Format: date */
      date: string;
      luckLevel: components['schemas']['LuckLevel'];
    };
    /**
     * @description 특별한 날입니다. 리포트를 만든 날부터 그해 12월 31일 사이에서 고르고, 그 사이에 하나도 없는 종류만 풀이의 끝(이듬해 2월 4일)까지 봅니다. `best`는 달력의 등급이 `good`이나 `very_good`인 날에서만 고릅니다. 이듬해의 날짜에는 화면이 해를 붙입니다. 그래도 없는 종류는 그 필드를 뺍니다.
     *     모두 비면 빈 객체이고 화면은 이 항목을 통째로 뺍니다.
     */
    ReportSpecialDays: {
      best?: components['schemas']['ReportBestDay'];
      trip?: components['schemas']['ReportTrip'];
      promise?: components['schemas']['ReportPromiseDays'];
      sameName?: components['schemas']['ReportSameNameDay'];
    };
    /**
     * @description 특별한 날에 붙이는 한마디입니다(1.24.0에서 더함). 말할 것이 있을 때만 있습니다.
     *     * 1.24.2부터 만드는 리포트: 약속의 날에 이듬해 1월 1일이 있을 때만 `promise.note`에 있습니다. 조심할 달은 화면이 `months`의 `flow`로 말합니다.
     *     * 그 전에 만든 리포트: 흐름이 `caution`인 달 안에 드는 날의 한마디도 있습니다. 가장 좋은 날, 여행, 약속의 날, 이름표에 있을 수 있고, 만들 때의 글 그대로입니다.
     */
    ReportDayNote: components['schemas']['ReportText'];
    /** @description 올해 최고의 날 */
    ReportBestDay: {
      /** Format: date */
      date: string;
      text: components['schemas']['ReportText'];
      note?: components['schemas']['ReportDayNote'];
    };
    /** @description 여행 가기 최고의 기간. 이틀에서 나흘이고 토요일과 일요일이 들어 있습니다. */
    ReportTrip: {
      /** Format: date */
      start: string;
      /**
       * Format: date
       * @description 마지막 날(포함)
       */
      end: string;
      direction: components['schemas']['Direction'];
      text: components['schemas']['ReportText'];
      note?: components['schemas']['ReportDayNote'];
    };
    /** @description 중요한 약속을 잡기 좋은 날. 만든 날부터 풀이의 끝(이듬해 입춘)까지 모두입니다(1.24.3 전에 만든 리포트는 그해 12월 31일까지). */
    ReportPromiseDays: {
      dates: string[];
      text: components['schemas']['ReportText'];
      note?: components['schemas']['ReportDayNote'];
    };
    /** @description 해, 달, 날의 간지가 모두 같은 날(2027년은 7월 27일). 날짜는 누구나 같고 등급과 글은 사람마다 다릅니다. */
    ReportSameNameDay: {
      /** Format: date */
      date: string;
      luckLevel: components['schemas']['LuckLevel'];
      text: components['schemas']['ReportText'];
    };
    /**
     * @description 같은 해를 만나는 사람의 비율입니다. 가상의 태어난 날로 계산한 값이고 실제 이용자 수가 아닙니다.
     *     `under`가 false면 "약 `oneIn`명 중 1명", true면 "`oneIn`명 중 1명도 안 됨"입니다.
     *     이 말은 화면이 만들고, `text`는 계산한 방법만 말하며 수를 되풀이하지 않습니다.
     */
    ReportRarity: {
      oneIn: number;
      under: boolean;
      text: components['schemas']['ReportText'];
    };
    /**
     * @description 리포트의 글입니다. `segments`를 이으면 글 전체입니다.
     *     `leadCount`는 첫 문장이 `segments`의 앞에서 몇 조각인지입니다(1.21.0에서 더함). 화면은 첫 문장을 굵게, 나머지를 풀이로 보입니다.
     *     한 문장뿐인 글은 조각 수와 같고, 1.21.0 전에 만든 리포트에는 없습니다. 없으면 나누지 않고 보입니다.
     */
    ReportText: {
      segments: components['schemas']['Segment'][];
      leadCount?: number;
    };
    /**
     * @description 이름표의 종류. 열린 enum입니다. 모르는 값이어도 `family`를 알면 그대로 보입니다.
     *     * `jaeseong_day`, `gwanseong_day`, `inseong_day`, `siksang_day`, `bigyeop_day`: 하루의 천간과 지지가 모두 그 십성 묶음이고 나에게 반가운 날
     *     * `siksin_jaeseong`, `jeonggwan_inseong`: 천간의 식신과 지지의 재성, 천간의 정관과 지지의 인성이 만나는 날
     *     * `samhap`, `samhap_with_year`: 원국의 글자(또는 원국과 올해의 글자)에 그날이 더해져 삼합이 차는 날
     *     * `gwiin_virtue`: 천을귀인, 천덕일, 월덕일이 겹치는 날. `gwiin_year`: 올해의 글자가 천을귀인인 해
     *     * `yeokma`, `dohwa`, `hwagae`: 원국에도 있는 그 신살이 드는 좋은 날
     *     * `good_days_run`: 좋은 날이 이어지는 기간. `no_caution_run`: 조심할 날이 없는 기간. `good_months_run`: 좋은 흐름이 이어지는 달
     *     * `cheonsa`: 천사일이면서 나에게도 좋은 날
     * @enum {string}
     */
    ReportTagKind:
      | 'jaeseong_day'
      | 'siksin_jaeseong'
      | 'gwanseong_day'
      | 'jeonggwan_inseong'
      | 'inseong_day'
      | 'siksang_day'
      | 'bigyeop_day'
      | 'samhap'
      | 'samhap_with_year'
      | 'gwiin_virtue'
      | 'gwiin_year'
      | 'yeokma'
      | 'dohwa'
      | 'hwagae'
      | 'good_days_run'
      | 'no_caution_run'
      | 'good_months_run'
      | 'cheonsa'
      | UnknownEnumValue;
    /**
     * @description 이름표의 갈래. 그림과 색을 고르는 값입니다. 열린 enum입니다. 모르는 값이면 그 이름표를 건너뜁니다.
     *     돈, 일, 배움, 표현, 사람, 귀인, 이동, 눈길, 몰두, 때, 새출발입니다.
     * @enum {string}
     */
    ReportTagFamily:
      | 'money'
      | 'work'
      | 'learning'
      | 'expression'
      | 'people'
      | 'helper'
      | 'movement'
      | 'attention'
      | 'focus'
      | 'timing'
      | 'fresh_start'
      | UnknownEnumValue;
    /**
     * @description 이름표 하나입니다. 날, 기간, 한 해 가운데 하나를 말합니다.
     *     * 날: `count`, `dates`, `allDates`가 있습니다.
     *     * 이어지는 기간(`good_days_run`, `no_caution_run`, `good_months_run`): `count`와 `period`가 있고 `dates`는 빈 배열입니다.
     *     * 한 해(`gwiin_year`): `count`와 `period`가 없고 `dates`는 빈 배열입니다.
     */
    ReportTag: {
      kind: components['schemas']['ReportTagKind'];
      family: components['schemas']['ReportTagFamily'];
      title: components['schemas']['ReportText'];
      text: components['schemas']['ReportText'];
      note?: components['schemas']['ReportDayNote'];
      count?: components['schemas']['ReportTagCount'];
      /** @description 드는 날 가운데 가장 좋은 날 셋까지. 날짜 순서입니다. 드는 날의 수는 `count`입니다. */
      dates: string[];
      /**
       * @description 드는 날 전부. 날짜 순서이고 달력에 표시할 때 씁니다. 날을 말하는 이름표에만 있습니다.
       *     만든 날부터 풀이의 끝(이듬해 입춘)까지입니다(1.24.3 전에 만든 리포트는 그해 12월 31일까지).
       */
      allDates?: string[];
      period?: components['schemas']['ReportTagPeriod'];
      /**
       * @description `period`와 같은 길이로 이어지는 때 전부입니다(1.23.0에서 더함). 날짜 순서이고 `period`는 그 첫째입니다.
       *     이어지는 기간의 이름표에만 있고, 앞서 만든 리포트에는 없습니다.
       */
      allPeriods?: components['schemas']['ReportTagPeriod'][];
      rarity?: components['schemas']['ReportTagRarity'];
    };
    /** @description 드는 날의 수, 또는 이어지는 날이나 달의 수 */
    ReportTagCount: {
      value: number;
      /** @enum {string} */
      unit: 'day' | 'month';
    };
    ReportTagPeriod: {
      /** Format: date */
      start: string;
      /**
       * Format: date
       * @description 마지막 날(포함)
       */
      end: string;
    };
    /**
     * @description 이만큼, 또는 더 많이 드는 사람이 약 `oneIn`명 중 1명입니다. 이 말은 화면이 만듭니다.
     *     `count`와 같은 기간(만든 날부터 풀이의 끝까지)으로 셉니다. 1.25.0 전에 만든 리포트는 그해 12월 31일까지로 세었습니다.
     *     5명 중 1명보다 흔한 이름표에는 없습니다(1.22.0 전에 만든 리포트에는 2명 중 1명까지 있음). 그때는 드문 정도를 말하지 않습니다.
     *     가상의 태어난 날로 계산한 값이고 실제 이용자 수가 아닙니다.
     */
    ReportTagRarity: {
      oneIn: number;
    };
    ServerVersion: {
      /**
       * @description 이 server 빌드가 값과 메시지 키를 모두 다루는 엔진 `ruleset_version`의 가장 높은 값입니다(D110).
       * @example 2026.11.0
       */
      supportedRulesetVersion: string;
    };
  };
  responses: {
    /** @description `If-None-Match`가 현재 `ETag`와 같음. 본문이 없습니다. */
    NotModified: {
      headers: {
        ETag: components['headers']['ETag'];
        [name: string]: unknown;
      };
      content?: never;
    };
    /**
     * @description 요청 형식 오류. JSON 문법 오류는 `request.malformed`, 스키마로 표현되는 형식·범위 위반(타입, 필수 필드, `enum`, `pattern`, 길이,
     *     `minimum`·`maximum`, `format`)은 모두 `request.invalid`이며 `errors[].code`(위반한 keyword)로 구분합니다.
     */
    BadRequest: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /**
     * @description 인증 실패. `auth.token_expired`, `auth.token_invalid`, `auth.refresh_reused`, `auth.provider_token_invalid`, `auth.exchange_invalid`, `app_check.invalid`,
     *     `reward.invalid_signature`, `reward.expired`. `WWW-Authenticate` 헤더는 bearer 인증(access token) 실패 401에만 붙고, 제공자 토큰·교환 코드 401에는 없습니다.
     *     그 밖의 bearer가 아닌 401(App Check, webhook)에도 붙지 않습니다.
     *     webhook·App Check의 401에 challenge를 붙이지 않는 것은 RFC 9110 §15.5.2와 다른 의도한 이탈입니다.
     */
    Unauthorized: {
      headers: {
        'WWW-Authenticate': components['headers']['WWWAuthenticate'];
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 권한 없음. 약관 미동의·문서 버전 변경은 `consent.required`, 미리보기를 이미 썼으면 `preview.used`입니다. */
    Forbidden: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 리소스가 없음. 남의 리소스도 404로 보내 존재 여부를 숨깁니다(예 `diary.not_found`, `reaction.not_found`, `schedule.not_found`, `device.not_found`). 허용 목록에 없는 셀프 테스트는 `quiz.not_found`입니다. 현재 계정에 없는 제공자 연결은 `auth.identity_not_found`입니다. */
    NotFound: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 상태 충돌. `profile.required`, `idempotency.in_progress`, `auth.last_identity`. */
    Conflict: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 요청 본문이 1 MiB를 넘음(`request.too_large`). */
    PayloadTooLarge: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 지원하지 않는 요청 Content-Type(`request.unsupported_media_type`). */
    UnsupportedMediaType: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /**
     * @description 형식은 맞지만 스키마로 표현할 수 없는 의미 검사에 걸림. 형식·범위 위반은 422가 아니라 400 `request.invalid`입니다.
     *     * `date.out_of_range`·`birth.out_of_range`: 형식은 맞지만 D41 지원 범위(양력 1900-01-31 ~ 2099-12-31) 밖
     *     * `date.invalid`: 정수 필드 객체 `LunarOrSolarDate`가 달력에 없는 날짜(예 양력 2월 31일). `format: date` 문자열의 없는 날짜(예 `2026-02-30`)는 400 `request.invalid`입니다.
     *       `convertLunarDate`에서는 없는 음력 날짜(윤달이 없는 달의 윤달, 그 달에 없는 30일)도 `date.invalid`입니다.
     *     * `request.inconsistent`: 상태-값 짝 위반. `errors[].field`는 JSON Pointer, `errors[].code`는 `required_by_status`·`forbidden_by_status`
     *       (대상 `BirthTime`, `BirthPlace`, 양력의 `isLeapMonth`, `NotificationSetting`, `ScheduleInput`·`SchedulePatch`)
     *     * `consent.version_mismatch`: 동의한 문서 버전이 현재 버전과 다름. `errors[].field`는 `/documents/<i>/version`
     *     * `timezone.invalid`: IANA 시간대 이름이 아님. `errors[].field`는 `/currentTimezone` 또는 `/birth/timezone`
     *     * `city.not_found`: `cityId`가 도시 목록에 없음. `errors[].field`는 `/birth/place/cityId`
     *     * `range.too_long`: `listSchedules`의 조회 범위(`from`~`to`)가 62일을 넘음
     *     * `merge.token_invalid`: 합치기 토큰이 없음·만료·이미 씀·현재 계정의 토큰이 아님, 또는 합치는 시점에 조건이 바뀜(구분하지 않음)
     *     * `merge.same_account`: `previewMerge`에서 증명한 인증 계정이 현재 유저 계정에 이미 연결돼 있음
     *     * `merge.no_account`: `previewMerge`에서 증명한 인증 계정이 어느 유저 계정에도 연결돼 있지 않음
     *     * 엔진 판정과 업무 규칙: `birth.invalid`, `diary.future_date`, `diary.day_full`, `diary.guide_invalid`, 호칭 거부(`name.empty`·`name.too_long`·`name.emoji`·`name.control`·`name.invalid_char`, josa.yaml name_rules의 기준 구현 normalize_name), `idempotency.mismatch`
     */
    UnprocessableEntity: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 요청 한도 초과(`rate_limited`). */
    TooManyRequests: {
      headers: {
        'Retry-After': components['headers']['RetryAfter'];
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 예상하지 못한 오류(`internal`). 상세는 server 로그에만 남습니다. */
    InternalError: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 엔진 내부 오류(`engine.error`). 다시 시도해도 같을 가능성이 큽니다. */
    BadGateway: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 일시적으로 처리할 수 없음. `engine.unavailable`, `service.unavailable`, `auth.provider_unavailable`, `billing.provider_unavailable`. */
    ServiceUnavailable: {
      headers: {
        'Retry-After': components['headers']['RetryAfter'];
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 엔진 응답 시간 초과(`engine.timeout`). */
    GatewayTimeout: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
    /** @description 위에 적지 않은 그 밖의 오류 */
    UnexpectedError: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['Problem'];
      };
    };
  };
  parameters: {
    /** @description 리포트 번호 */
    ReportNumber: string;
    /** @description 셀프 테스트 id. 서버의 허용 목록에 있는 값만 받습니다. */
    QuizId: string;
    Date: string;
    /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
    IdempotencyKey: string;
    /** @description 앞 응답의 `ETag`. 같으면 본문 없이 304를 돌려줍니다. */
    IfNoneMatch: string;
  };
  requestBodies: never;
  headers: {
    /** @description 이동하거나 새로 만든 리소스의 주소 */
    Location: string;
    /** @description 응답 본문의 버전 식별자 */
    ETag: string;
    /** @description 다시 시도하기까지 기다릴 초 */
    RetryAfter: number;
    /** @description RFC 6750 형식, 예 `Bearer error="invalid_token"` */
    WWWAuthenticate: string;
  };
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  loginKakao: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['KakaoLoginRequest'];
      };
    };
    responses: {
      /** @description 로그인 성공 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  loginApple: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AppleLoginRequest'];
      };
    };
    responses: {
      /** @description 로그인 성공 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  appleCallback: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/x-www-form-urlencoded': {
          /** @description 사용자가 취소하면 Apple이 보내는 오류 코드, 예 `user_cancelled_authorize` */
          error?: string;
          /** @description Apple authorization code */
          code?: string;
          /** @description Apple identity token */
          id_token?: string;
          state: string;
          /** @description 처음 로그인할 때만 Apple이 보내는 사용자 정보(JSON 문자열) */
          user?: string;
        };
      };
    };
    responses: {
      /**
       * @description app link로 이동합니다. `Location`은 `<APP_LINK_BASE>/auth/apple?exchange=<교환 코드>&state=<state>`이고,
       *     실패하면 `<APP_LINK_BASE>/auth/apple?error=<값>&state=<state>`입니다.
       *     `error` 값은 `user_cancelled_authorize`, `token_invalid`, `provider_unavailable`, `invalid_request`, `server_error`입니다.
       *     Apple이 보낸 토큰·authorization code·사용자 정보는 Location에 넘기지 않습니다(`appleCallback` 설명 참고).
       */
      303: {
        headers: {
          Location: components['headers']['Location'];
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      default: components['responses']['UnexpectedError'];
    };
  };
  completeAppleWebLogin: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AppleWebLoginRequest'];
      };
    };
    responses: {
      /** @description 로그인 성공 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  loginLine: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['LineLoginRequest'];
      };
    };
    responses: {
      /** @description 로그인 성공 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  loginGoogle: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['GoogleLoginRequest'];
      };
    };
    responses: {
      /** @description 로그인 성공 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  refreshToken: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['RefreshRequest'];
      };
    };
    responses: {
      /** @description 새 토큰 쌍 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TokenPair'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  logout: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['RefreshRequest'];
      };
    };
    responses: {
      /** @description 로그아웃 완료 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 내 정보 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Me'];
        };
      };
      401: components['responses']['Unauthorized'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 삭제함 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      401: components['responses']['Unauthorized'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listIdentities: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 연결 목록 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['IdentityList'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  linkIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        provider: components['schemas']['LoginProvider'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['LinkIdentityRequest'];
      };
    };
    responses: {
      /** @description 그 연결이 이미 현재 계정에 있음. 붙인 뒤의 연결 목록(`listIdentities`와 같음) */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['IdentityList'];
        };
      };
      /** @description 연결을 만듦. 붙인 뒤의 연결 목록(`listIdentities`와 같음) */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['IdentityList'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      /** @description 붙일 수 없음. `auth.provider_taken`, `auth.identity_in_use`. */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['Problem'];
        };
      };
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  unlinkIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        provider: components['schemas']['LoginProvider'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 연결을 지움 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  previewMerge: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MergePreviewRequest'];
      };
    };
    responses: {
      /** @description 두 유저 계정의 요약 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MergePreview'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  mergeAccounts: {
    parameters: {
      query?: never;
      header?: {
        /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
        'Idempotency-Key'?: components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MergeRequest'];
      };
    };
    responses: {
      /** @description 합침. 남은 유저 계정(A)의 `getMe`와 같은 응답 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Me'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  agreeConsents: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ConsentRequest'];
      };
    };
    responses: {
      /** @description 동의 기록됨 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getProfile: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 저장된 프로필 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Profile'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createProfile: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ProfileInput'];
      };
    };
    responses: {
      /** @description 저장된 프로필 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ProfileResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  updateProfile: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/merge-patch+json': components['schemas']['ProfilePatch'];
      };
    };
    responses: {
      /** @description 저장된 프로필 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ProfileResponse'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getDaily: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        date: components['parameters']['Date'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 하루 운세 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Daily'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getChart: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 사주 원국 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Chart'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getCalendar: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        year: number;
        month: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 한 달 달력 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Calendar'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  putReaction: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        date: components['parameters']['Date'];
        /** @description writing 슬롯 id(예 `daily.fortune.head`) */
        slot: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ReactionInput'];
      };
    };
    responses: {
      /** @description 반응 저장됨 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteReaction: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        date: components['parameters']['Date'];
        /** @description writing 슬롯 id(예 `daily.fortune.head`) */
        slot: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 반응 지워짐 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getGlossary: {
    parameters: {
      query?: {
        /** @description 생략하면 프로필 언어입니다. */
        lang?: components['schemas']['Language'];
      };
      header?: {
        /** @description 앞 응답의 `ETag`. 같으면 본문 없이 304를 돌려줍니다. */
        'If-None-Match'?: components['parameters']['IfNoneMatch'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 이름 사전 */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Glossary'];
        };
      };
      304: components['responses']['NotModified'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createPreview: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['PreviewRequest'];
      };
    };
    responses: {
      /** @description 미리보기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Preview'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getBirthHour: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['BirthHourRequest'];
      };
    };
    responses: {
      /** @description 시진 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['BirthHour'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  convertLunarDate: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['LunarDateRequest'];
      };
    };
    responses: {
      /** @description 변환 결과 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LunarConversion'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listDiaries: {
    parameters: {
      query?: {
        from?: string;
        to?: string;
        /** @description 태그 키. 그 태그가 붙은 일기만 돌려줍니다. */
        tag?: string;
        /** @description 앞 응답의 `nextCursor` */
        cursor?: string;
        limit?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 일기 목록 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DiaryList'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createDiary: {
    parameters: {
      query?: never;
      header?: {
        /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
        'Idempotency-Key'?: components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['DiaryInput'];
      };
    };
    responses: {
      /** @description 새로 쓴 일기 */
      201: {
        headers: {
          Location: components['headers']['Location'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Diary'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      502: components['responses']['BadGateway'];
      503: components['responses']['ServiceUnavailable'];
      504: components['responses']['GatewayTimeout'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getDiary: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 일기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Diary'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  updateDiary: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['DiaryBodyInput'];
      };
    };
    responses: {
      /** @description 고친 일기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Diary'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteDiary: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 지워짐 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  restoreDiary: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 되살린 일기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Diary'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getDiaryStats: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 일기 회고 집계 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DiaryStats'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listSchedules: {
    parameters: {
      query: {
        from: string;
        to: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 일정 목록 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ScheduleList'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createSchedule: {
    parameters: {
      query?: never;
      header?: {
        /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
        'Idempotency-Key'?: components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ScheduleInput'];
      };
    };
    responses: {
      /** @description 만든 일정 */
      201: {
        headers: {
          Location: components['headers']['Location'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Schedule'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteSchedule: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 지워짐 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  updateSchedule: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/merge-patch+json': components['schemas']['SchedulePatch'];
      };
    };
    responses: {
      /** @description 고친 일정 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Schedule'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  restoreSchedule: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 되살린 일정 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Schedule'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  registerDevice: {
    parameters: {
      query?: never;
      header?: {
        /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
        'Idempotency-Key'?: components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['DeviceInput'];
      };
    };
    responses: {
      /** @description 이미 등록된 토큰의 기기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Device'];
        };
      };
      /** @description 새로 등록된 기기 */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Device'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteDevice: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 해제됨 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  updateDeviceNotification: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['NotificationSetting'];
      };
    };
    responses: {
      /** @description 바꾼 기기 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Device'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      404: components['responses']['NotFound'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getEntitlements: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 이용권 상태 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Entitlements'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listPurchases: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 구매 목록 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PurchaseList'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  restorePurchases: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 복원 뒤 이용권 상태 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Entitlements'];
        };
      };
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  revenuecatWebhook: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': Record<string, never>;
      };
    };
    responses: {
      /** @description 처리됨 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      default: components['responses']['UnexpectedError'];
    };
  };
  admobRewardCallback: {
    parameters: {
      query: {
        key_id: string;
        signature: string;
        timestamp: string;
        transaction_id: string;
        ad_network?: string;
        ad_unit?: string;
        reward_amount?: string;
        reward_item?: string;
        user_id?: string;
        custom_data?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 처리됨(이미 처리한 `transaction_id`, 없는 계정 포함) */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listCities: {
    parameters: {
      query: {
        q: string;
        lang?: components['schemas']['Language'];
        limit?: number;
      };
      header?: {
        /** @description 앞 응답의 `ETag`. 같으면 본문 없이 304를 돌려줍니다. */
        'If-None-Match'?: components['parameters']['IfNoneMatch'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 도시 목록 */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CityList'];
        };
      };
      304: components['responses']['NotModified'];
      400: components['responses']['BadRequest'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createInquiry: {
    parameters: {
      query?: never;
      header?: {
        /** @description 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header). */
        'Idempotency-Key'?: components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['InquiryInput'];
      };
    };
    responses: {
      /** @description 접수됨(메일 발송 서비스가 받음) */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      403: components['responses']['Forbidden'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getAppConfig: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 앱 설정 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AppConfig'];
        };
      };
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  recordQuizParticipation: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 셀프 테스트 id. 서버의 허용 목록에 있는 값만 받습니다. */
        quizId: components['parameters']['QuizId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['QuizParticipationRequest'];
      };
    };
    responses: {
      /** @description 기록함. 본문이 없습니다. */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      404: components['responses']['NotFound'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getQuizStats: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 셀프 테스트 id. 서버의 허용 목록에 있는 값만 받습니다. */
        quizId: components['parameters']['QuizId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 참여 집계 */
      200: {
        headers: {
          /** @description `public, max-age=60`. CDN과 브라우저가 60초 동안 server를 부르지 않습니다. */
          'Cache-Control'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['QuizStats'];
        };
      };
      400: components['responses']['BadRequest'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createTossContentSession: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['TossSessionRequest'];
      };
    };
    responses: {
      /** @description 구매자 토큰 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['BuyerSession'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  confirmContentOrder: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ContentOrderRequest'];
      };
    };
    responses: {
      /** @description 지급한 티켓 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentTicket'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listContentTickets: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 쓰지 않은 티켓 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentTicketList'];
        };
      };
      401: components['responses']['Unauthorized'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  listContentReports: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 리포트 목록 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReportList'];
        };
      };
      401: components['responses']['Unauthorized'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  createContentReport: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ContentReportInput'];
      };
    };
    responses: {
      /** @description 같은 티켓으로 이미 만든 리포트 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReport'];
        };
      };
      /** @description 만들기 시작한 리포트 */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReport'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  checkContentReport: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ContentReportSubject'];
      };
    };
    responses: {
      /** @description 이 내용으로 리포트를 만들 수 있음 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReportCheck'];
        };
      };
      /** @description 이 내용으로 리포트를 만들 수 있음(1.21.0 전의 답). 지금은 200으로 답합니다. */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      413: components['responses']['PayloadTooLarge'];
      415: components['responses']['UnsupportedMediaType'];
      422: components['responses']['UnprocessableEntity'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getContentReport: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 리포트 번호 */
        number: components['parameters']['ReportNumber'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 리포트 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReport'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  deleteContentReport: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 리포트 번호 */
        number: components['parameters']['ReportNumber'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 지움 */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  retryContentReport: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 리포트 번호 */
        number: components['parameters']['ReportNumber'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 지금 상태의 리포트 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ContentReport'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthorized'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  checkHealth: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 정상 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Health'];
        };
      };
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getServerVersion: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 이 빌드의 지원 버전 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ServerVersion'];
        };
      };
      500: components['responses']['InternalError'];
      default: components['responses']['UnexpectedError'];
    };
  };
  getHealth: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 정상 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Health'];
        };
      };
      500: components['responses']['InternalError'];
      503: components['responses']['ServiceUnavailable'];
      default: components['responses']['UnexpectedError'];
    };
  };
}

/** 열린 enum마다 앱이 아는 값. `isKnown`에 넘깁니다. */
export const openEnumValues = {
  NoticeCode: [
    'ambiguous_local_time',
    'nonexistent_local_time',
    'zi_hour_next_day',
    'time_unknown',
    'near_solar_term',
    'dayun_start_approximate',
    'focus_time_fallback',
  ],
  ShinsalKind: [
    'cheoneul_gwiin',
    'dohwa',
    'yeokma',
    'hwagae',
    'yangin',
    'gongmang',
    'cheondeok',
    'woldeok',
    'geumyeo',
    'gosin',
    'gwasuk',
    'wonjin',
    'gugyo',
    'cheonra_jimang',
    'goegang',
    'sipak_daepae',
    'eumchak_yangcha',
    'samgi',
    'amrok',
  ],
  DayVirtueKind: ['cheondeok_day', 'woldeok_day'],
  RelationKind: ['stem_hap', 'branch_hap', 'chung', 'hyeong'],
  'PersonalReading.kind': [
    'day_master',
    'ten_god',
    'hidden_ten_god',
    'twelve_stage',
    'shinsal',
    'daeun_stem_ten_god',
    'daeun_branch_ten_god',
    'daeun_twelve_stage',
    'seun_ten_god',
  ],
  'FocusSlot.reasons': ['gwiin', 'yongsin', 'huisin', 'hap'],
  'SlotText.variant': ['advice', 'state', 'care', '1', '2', 'single'],
  'Insight.source': ['rewarded_ad', 'ad_free_pass', 'subscription'],
  'ConsentDocument.document': ['terms', 'privacy', 'age_14'],
  LoginProvider: ['kakao', 'apple', 'line', 'google'],
  PurchaseStatus: ['active', 'pending', 'expired', 'refunded', 'owned'],
  YongsinMethod: ['johu', 'johu_neutral', 'eokbu'],
  'SlotText.reaction': ['like'],
  Language: ['ko', 'en', 'ja'],
  ContentReportStatus: ['making', 'ready', 'failed', 'refunded'],
  ReportTopicKind: ['work', 'money', 'people', 'rest'],
  ReportTagKind: [
    'jaeseong_day',
    'siksin_jaeseong',
    'gwanseong_day',
    'jeonggwan_inseong',
    'inseong_day',
    'siksang_day',
    'bigyeop_day',
    'samhap',
    'samhap_with_year',
    'gwiin_virtue',
    'gwiin_year',
    'yeokma',
    'dohwa',
    'hwagae',
    'good_days_run',
    'no_caution_run',
    'good_months_run',
    'cheonsa',
  ],
  ReportTagFamily: [
    'money',
    'work',
    'learning',
    'expression',
    'people',
    'helper',
    'movement',
    'attention',
    'focus',
    'timing',
    'fresh_start',
  ],
} as const;
