import type { components } from '@/core/api/gen/schema';
import { partsOfDate } from '@/core/clock/calendar-date';
import { dateIn } from '@/core/clock/timezone';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';

type Schemas = components['schemas'];

/** 대역 모드의 광고 제거권 상품 id. */
export const FAKE_AD_FREE_PRODUCT_ID = 'ad_free_1month';

/** 빌드 설정 `AD_FREE_PRODUCT_IDS`(쉼표로 구분)의 광고 제거권 상품 id. 대역 모드에서 비었으면 대역 상품입니다. */
export function adFreeProductIdsFrom(value: string, apiMode: 'fake' | 'http'): ReadonlySet<string> {
  const ids = value
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return new Set(ids.length === 0 && apiMode === 'fake' ? [FAKE_AD_FREE_PRODUCT_ID] : ids);
}

/** 구매 내역의 상품 이름. 광고 제거권은 앱 문구, 그 밖은 스토어의 이름이고, 스토어에도 없으면 id입니다(D88). */
export function purchaseProductName(
  messages: Messages,
  productId: string,
  products: {
    adFreeProductIds: ReadonlySet<string>;
    storeProducts: readonly { readonly id: string; readonly title: string }[];
  },
): string {
  if (products.adFreeProductIds.has(productId)) return messages.purchaseProductAdFreeMonth;
  return products.storeProducts.find(({ id }) => id === productId)?.title ?? productId;
}

/** 기간권의 상태 낱말. 낱말이 없는 상태(평생 소유, 모르는 값)면 null입니다. */
export function purchaseStatusLabel(
  messages: Messages,
  status: Schemas['PurchaseStatus'],
): string | null {
  const labels: Partial<Record<string, string>> = {
    active: messages.purchaseStatusActive,
    pending: messages.purchaseStatusPending,
    expired: messages.purchaseStatusExpired,
    refunded: messages.purchaseStatusRefunded,
  };
  return labels[status] ?? null;
}

/** 이용권이 끝나는 날. 프로필 시간대의 짧은 날짜입니다. */
export const expiryDateText = (
  language: AppLanguage,
  expiresAt: string,
  timezone: string,
): string => formatDate(language, 'yMMMd', partsOfDate(dateIn(new Date(expiresAt), timezone)));

/** 광고 제거권이 끝나는 날. 활성이 아니면 null입니다. */
export const adFreeExpiryText = (
  language: AppLanguage,
  { active, expiresAt }: Schemas['AdFree'],
  timezone: string,
): string | null =>
  active && expiresAt !== undefined ? expiryDateText(language, expiresAt, timezone) : null;
