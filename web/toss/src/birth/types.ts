export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** 사주 정보. server `openapi.yaml`의 `Birth`와 같은 모양입니다. */
export interface Birth {
  readonly calendar: "solar" | "lunar";
  /** calendar가 lunar면 음력 날짜 */
  readonly date: CalendarDate;
  readonly isLeapMonth: boolean;
  readonly time: { readonly status: "known"; readonly value: string } | { readonly status: "unknown" };
  readonly gender: "male" | "female";
  readonly timezone: string;
  readonly place: { readonly status: "not_asked" } | { readonly status: "city"; readonly cityId: string };
}

/** 리포트의 주인: 부를 이름과 사주. */
export interface Person {
  readonly name: string;
  readonly birth: Birth;
  /** 한국 밖 도시의 이름. 화면에만 쓰고 server에 보내지 않습니다. */
  readonly placeLabel?: string;
}
