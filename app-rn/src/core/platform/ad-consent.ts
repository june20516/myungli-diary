/** 광고 동의 결과. 맞춤 광고를 보여도 되는지입니다. */
export type AdConsentResult = 'personalized' | 'nonPersonalized';

/** 광고 동의(필요한 지역의 UMP, iOS ATT). */
export interface AdConsent {
  /**
   * 광고를 보이기 전에 동의를 확인합니다. 거절이나 오류도 던지지 않고 `nonPersonalized`입니다.
   * `beforeWindow`는 동의 창이 뜰 때만, 뜨기 직전에 부르고 끝나기를 기다립니다.
   */
  gather(options?: { beforeWindow?: () => Promise<void> }): Promise<AdConsentResult>;
}
