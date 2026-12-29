/**
 * IA id를 lowerCamelCase로 바꿉니다. 점과 하이픈이 단어 경계입니다.
 * 예: `evidence-sheet.lock.cta` → `evidenceSheetLockCta`. ARB 키가 같은 규칙입니다.
 */
export function iaKey(id: string): string {
  const [first = '', ...rest] = id.split(/[.-]/).filter((word) => word !== '');
  return first + rest.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}
