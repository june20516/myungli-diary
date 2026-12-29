/**
 * IA에는 있지만 앱에 아직 없는 화면과 그 이유. 계약 시험은 이 화면과 여기로 가는 출구를 빼고 견줍니다.
 * 구현하는 PR이 여기서 지웁니다. 지우지 않으면 라우트나 명세가 IA와 어긋나 시험이 실패합니다.
 */
export const PENDING_SCREENS: Readonly<Record<string, string>> = {
  'login-review': '스토어 심사용 로그인(D165). #1913에서 구현',
};

/** 앱에 있어야 하는 화면. 대기 중인 화면으로 가는 출구는 뺍니다. */
export function withoutPendingScreens<
  Screen extends { id: string; exits: readonly { to: string }[] },
>(screens: readonly Screen[]): Screen[] {
  return screens
    .filter(({ id }) => !(id in PENDING_SCREENS))
    .map((screen) => ({
      ...screen,
      exits: screen.exits.filter(({ to }) => !(to in PENDING_SCREENS)),
    }));
}
