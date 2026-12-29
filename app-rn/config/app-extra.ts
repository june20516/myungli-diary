export interface DevSessionOptions {
  /** `fake`는 대역 서버, `staging`은 relay로 로그인하는 staging server(E2E)입니다. */
  readonly kind: 'fake' | 'staging';
  /** 처음 시나리오의 id. 비었으면 링크로 고를 때까지 기다립니다. */
  readonly scenario: string;
}

/** 빌드할 때 정해 앱에 싣는 값(app config의 `extra`). 앱 안에 그대로 들어가므로 비밀을 두지 않습니다. */
export interface AppExtra {
  /** EAS CLI가 프로젝트를 찾는 값. */
  readonly eas: { readonly projectId: string };
  readonly apiBaseUrl: string;
  /** staging 빌드인지. 설정의 버전 표기가 씁니다(D154). */
  readonly isStaging: boolean;
  /** Android의 Apple 웹 로그인이 돌아올 App Link의 host. */
  readonly appLinkHost: string;
  /** Apple이 로그인 결과를 보낼 server 주소. Services ID에 등록한 값과 같습니다. */
  readonly appleRedirectUri: string;
  /** 광고 제거권 상품의 id. 쉼표로 나눕니다. */
  readonly adFreeProductIds: string;
  /** 개발 서버(`npm start`)가 staging으로 줄 때만 있습니다. 앱 안에는 들어가지 않습니다. */
  readonly appCheckDebugToken?: string;
  /** 있으면 시나리오로 도는 개발용 앱입니다. 개발 서버가 줄 때만 있습니다. */
  readonly devSession?: DevSessionOptions;
  /** 시작할 때 시험 오류를 한 번 보고할지. */
  readonly crashlyticsSelfTest: boolean;
}
