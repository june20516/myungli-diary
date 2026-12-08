// 앱 이름: writing 스토어 생성물(ko)을 씁니다(랜딩 site/src/copy/load.ts와 같은 출처).
import { readFileSync } from "node:fs";
import { STORE_LISTING_PATH } from "../config/paths.ts";
import { asObject, asString, type Json } from "../data/read.ts";

export function loadAppName(): string {
  const listing = asObject(JSON.parse(readFileSync(STORE_LISTING_PATH, "utf8")) as Json, "store/listing.json");
  const ko = asObject(listing.ko, "ko");
  return asString(asObject(ko["store.app-name"], "ko.store.app-name").appName, "ko.store.app-name.appName");
}
