import * as Haptics from 'expo-haptics';

/** 햅틱 세기 셋(`interaction.json` `haptics`). 의미 있는 순간에만 울리고, 기기의 햅틱 설정을 따릅니다. */
export const haptics = {
  /** 선택이 바뀜: segmented, 탭, 체크, 날짜와 시간 휠 눈금. */
  selection: () => void Haptics.selectionAsync().catch(ignore),
  /** 저장과 완료, 반응(좋아요), 보상형 광고 뒤 근거 열림. */
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore),
  /** 되돌릴 수 없는 동작 확인: 일기 삭제, 계정 삭제. */
  medium: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore),
};

/** 진동을 내지 못하는 기기에서도 동작은 이어 갑니다. */
const ignore = () => undefined;
