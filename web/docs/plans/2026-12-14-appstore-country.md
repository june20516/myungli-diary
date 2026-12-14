# App Store 링크 국가 경로 (#1752)

## 목표
App Store 주소에 페이지 언어의 국가 경로를 붙여, 데스크톱과 Android 브라우저에서도 그 언어의 등록정보가 열리게 합니다.

## 설계
* 언어와 국가 대응은 `site/src/config/app-store.ts` 한곳: `APP_STORE_COUNTRY`(`ko` → `kr`, `ja` → `jp`, `en` → `us`)와 `localizedAppStoreUrl(base, lang)`. `stores.apple`은 국가 없는 원본 그대로 두고 쓰는 자리에서 붙입니다.
* 랜딩 `StoreSlot.astro`: `localizedAppStoreUrl(stores.apple, copy.lang)`.
* `/get`(`get/target.ts`): `langFrom(search, browserLanguage)`가 `lang` 쿼리, `navigator.language`, `en` 순으로 고릅니다. 두 값 모두 첫 하위 태그를 소문자로 봅니다(`ko-KR` → `ko`). `getTarget`은 `BrowserHints`(기기 값과 `language`)를 받고, App Store 주소에 국가를 붙인 뒤 `pt`, `ct`, `mt`를 붙입니다. Play 주소는 그대로입니다.
* social `appLink(testId, lang)`: `/get?c=<id>&lang=<lang>`. social 페이지 언어는 `SOCIAL_LANG`(`ko`) 한곳에 두고 `Base.astro`의 `html lang`도 이 값을 씁니다.

## 검사
* 단위: `get-target.test.ts`(언어 고르기 ko, ja, en, 모르는 값, 쿼리 우선, 브라우저 언어 대체), `app-store.test.ts`(대응표와 주소), `site-config.test.ts`, `store-slot.test.ts`, social `site-config.test.ts`.
* e2e: `landing.spec.ts` 배지 주소(언어별), `/get` 언어별 App Store 주소, social 앱 버튼 주소 기대값.
