/** 빌드할 때 정해 앱에 싣는 값(app config의 `extra`). 앱 안에 그대로 들어가므로 비밀을 두지 않습니다. */
export interface AppExtra {
  readonly apiBaseUrl: string;
  /** 개발 서버(`npm start`)가 staging으로 줄 때만 있습니다. 앱 안에는 들어가지 않습니다. */
  readonly appCheckDebugToken?: string;
  /** 있으면 대역 서버로 답하는 fake 모드입니다. 처음 시나리오의 id이고, 개발 서버가 줄 때만 있습니다. */
  readonly fakeScenario?: string;
  /** 시작할 때 시험 오류를 한 번 보고할지. */
  readonly crashlyticsSelfTest: boolean;
}
