/** 빌드할 때 정해 앱에 싣는 값(app config의 `extra`). 앱 안에 그대로 들어가므로 비밀을 두지 않습니다. */
export interface AppExtra {
  readonly apiBaseUrl: string;
  /** debug이고 staging인 빌드에만 있습니다. */
  readonly appCheckDebugToken?: string;
  /** 시작할 때 시험 오류를 한 번 보고할지. */
  readonly crashlyticsSelfTest: boolean;
}
