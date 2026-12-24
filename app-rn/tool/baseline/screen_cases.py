"""IA 화면과 상태의 기준 그림 사례표(계획 3-0-1).

사례 하나는 `(화면, 상태, 명령, 도착을 확인할 식별자, 이어서 할 동작)`입니다.
명령은 flutter_capture_main.dart의 형식이고, 동작은 Maestro 명령(dict나 문자열)의 목록입니다.
"""

from __future__ import annotations

from typing import NamedTuple

Step = dict | str

DIARY_ID = "7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001"


class Case(NamedTuple):
    screen: str
    state: str
    command: str
    arrive: str
    steps: tuple[Step, ...] = ()

    @property
    def name(self) -> str:
        return f"{self.screen}__{self.state}"


def tap(target: str) -> Step:
    """보이는 글자(정규식 전체 일치)를 누릅니다."""
    return {"tapOn": target}


def tap_id(identifier: str) -> Step:
    return {"tapOn": {"id": identifier}}


def see(identifier: str) -> Step:
    return {"extendedWaitUntil": {"visible": {"id": identifier}, "timeout": 20000}}


def see_text(text: str) -> Step:
    return {"extendedWaitUntil": {"visible": text, "timeout": 20000}}


def scroll_to(target: str) -> Step:
    return {"scrollUntilVisible": {"element": target, "direction": "DOWN", "timeout": 20000}}


# 한 번 쓸어 올리면 멈추는 자리가 찍을 때마다 다릅니다. 끝에 닿은 뒤에도 더 쓸어 올려 맨 아래에서 멈추게 합니다.
SCROLL_TO_END: tuple[Step, ...] = ("scroll",) * 5


def scroll_id(identifier: str) -> Step:
    return {"scrollUntilVisible": {"element": {"id": identifier}, "direction": "DOWN", "timeout": 20000,
                                    # 하단 탭에 가려진 채 보인다고 판정되지 않게 가운데까지 올립니다.
                                    "centerElement": True}}


def onboarding(name: str, *, gender: str = "여성", next_label: str = "다음") -> dict[str, tuple[Step, ...]]:
    """welcome에서 시작해 온보딩 화면마다 거기까지 가는 동작."""
    go = tap(next_label)
    call = (tap_id("welcome.cta.start"), see("onboard-call"))
    birth = (*call, tap_id("onboard-call.input.hint"), {"inputText": name}, "hideKeyboard", go, see("onboard-birth"))
    time = (*birth, go, see("onboard-time"))
    gender_step = (*time, go, see("onboard-gender"))
    done = (*gender_step, tap(gender), go)
    return {"call": call, "birth": birth, "time": time, "gender": gender_step, "done": done}


KO = onboarding("Byul")
EN = onboarding("Luna", gender="Female", next_label="Next")


def pushed(screen: str, state: str = "default", scenario: str = "member", *, path: str | None = None,
           extra: str = "", steps: tuple[Step, ...] = ()) -> Case:
    """진입 화면 위에 [screen]을 바로 쌓은 사례."""
    command = f"scenario={scenario} open={path or '/' + screen} {extra}".strip()
    return Case(screen, state, command, screen, steps)


def at(screen: str, state: str, scenario: str, *, extra: str = "", arrive: str | None = None,
       steps: tuple[Step, ...] = ()) -> Case:
    """시나리오의 진입 화면에서 시작하는 사례."""
    return Case(screen, state, f"scenario={scenario} {extra}".strip(), arrive or screen, steps)


EVIDENCE_LINK = tap(".*근거 보기")

CASES: list[Case] = [
    # 시작 흐름
    at("launch", "loading", "member", extra="hold=GET:/v1/me"),
    at("launch", "offline", "offline"),
    at("force-update", "default", "force-update"),
    at("welcome", "default", "new-user"),
    at("onboard-call", "default", "new-user", arrive="welcome", steps=KO["call"]),
    at("onboard-birth", "default", "new-user", arrive="welcome", steps=KO["birth"]),
    at("onboard-time", "default", "new-user", arrive="welcome", steps=KO["time"]),
    at("onboard-time", "time-unknown", "new-user", arrive="welcome", steps=(*KO["time"], tap("모름"))),
    at("onboard-gender", "default", "new-user", arrive="welcome", steps=KO["gender"]),
    at("birthplace", "default", "overseas", extra="locale=en-US", arrive="welcome", steps=(*EN["done"], see("birthplace"))),
    at("birthplace", "loading", "overseas", extra="locale=en-US hold=GET:/v1/cities", arrive="welcome",
       steps=(*EN["done"], see("birthplace"), tap_id("birthplace.search.hint"), {"inputText": "new york"})),
    # fixture는 두 번째 검색부터 빈 목록을 주므로, 검색이 한 번만 나가게 한 글자만 넣습니다.
    at("birthplace", "results", "overseas", extra="locale=en-US", arrive="welcome",
       steps=(*EN["done"], see("birthplace"), tap_id("birthplace.search.hint"), {"inputText": "n"}, see_text("New York.*"))),
    at("birthplace", "empty", "overseas", extra="locale=en-US", arrive="welcome",
       steps=(*EN["done"], see("birthplace"), tap_id("birthplace.search.hint"), {"inputText": "z"}, see_text("New York.*"),
              {"inputText": "z"}, see("birthplace.empty.body"))),
    at("birthplace", "error", "cities-error", extra="locale=en-US", arrive="welcome",
       steps=(*EN["done"], see("birthplace"), tap_id("birthplace.search.hint"), {"inputText": "new york"})),
    at("preview", "default", "new-user", arrive="welcome", steps=(*KO["done"], see("preview.cta.save"))),
    at("preview", "loading", "new-user", extra="hold=POST:/v1/preview", arrive="welcome", steps=(*KO["done"], see("preview"))),
    at("preview", "error", "new-user", extra="fail=POST:/v1/preview", arrive="welcome", steps=(*KO["done"], see("preview"))),
    at("preview", "offline", "new-user", extra="cut=POST:/v1/preview", arrive="welcome", steps=(*KO["done"], see("preview"))),
    at("preview", "time-unknown", "time-unknown", arrive="welcome", steps=(*KO["done"], see("preview.cta.save"))),
    at("preview", "used", "preview-used", arrive="welcome", steps=(*KO["done"], see("preview.used.notice"))),
    at("login", "default", "new-user", arrive="welcome", steps=(tap_id("welcome.cta.signin"), see("login"))),
    at("login", "error", "login-provider-down", arrive="welcome",
       steps=(tap_id("welcome.cta.signin"), see("login"), tap("카카오.*"), see("login.error.body"))),
    at("consent", "default", "consent-required"),
    at("notify-ask", "default", "member-new-device"),
    pushed("calc-basis"),
    # today와 깊이
    at("today", "default", "member"),
    at("today", "scrolled", "member", steps=SCROLL_TO_END),
    at("today", "loading", "member", extra="hold=GET:/v1/daily/2026-10-13"),
    at("today", "error", "daily-error"),
    at("today", "offline", "member", extra="cut=GET:/v1/daily/2026-10-13"),
    at("today", "time-unknown", "member-time-unknown"),
    # 일기 상태는 아래쪽 질문 카드에만 드러나므로 내려서 찍습니다.
    at("today", "diary-written", "diary-written", steps=SCROLL_TO_END),
    at("today", "diary-full", "diary-day-full", steps=SCROLL_TO_END),
    at("today", "pair-virtue", "daily-pair-virtue"),
    at("today", "update-recommend", "update-recommend", extra="version=1.0.0", arrive="today.update-recommend.head"),
    at("explain-sheet", "default", "member", arrive="today", steps=(tap_id("today.character.label"), see("explain-sheet"))),
    at("evidence-sheet", "locked", "member", arrive="today", steps=(EVIDENCE_LINK, see("evidence-sheet"))),
    at("evidence-sheet", "unlocked", "evidence-unlocked", arrive="today", steps=(EVIDENCE_LINK, see("evidence-sheet"))),
    at("share-preview", "default", "member", arrive="today", steps=(tap(".*공유.*"), see("share-preview"))),
    # 달력
    at("calendar", "default", "member", arrive="today", steps=(tap("달력"), see("calendar"))),
    at("calendar", "loading", "member", extra="hold=GET:/v1/calendar/2026/10", arrive="today", steps=(tap("달력"), see("calendar"))),
    at("calendar", "error", "calendar-error", arrive="today", steps=(tap("달력"), see("calendar"))),
    at("calendar", "offline", "member", extra="cut=GET:/v1/calendar/2026/10", arrive="today", steps=(tap("달력"), see("calendar"))),
    at("color-rule-sheet", "default", "member", arrive="today",
       steps=(tap("달력"), see("calendar"), scroll_to("길흉은 어떻게 정해지나요.*"), tap("길흉은 어떻게 정해지나요.*"), see("color-rule-sheet"))),
    pushed("event-edit"),
    pushed("event-edit", "loading", extra="hold=GET:/v1/calendar/2026/10"),
    # 일기
    at("diary-list", "default", "member", arrive="today", steps=(tap("일기"), see("diary-list"))),
    at("diary-list", "multi", "diary-day-full", arrive="today", steps=(tap("일기"), see("diary-list"))),
    at("diary-list", "loading", "member", extra="hold=GET:/v1/diaries", arrive="today", steps=(tap("일기"), see("diary-list"))),
    at("diary-list", "error", "member", extra="fail=GET:/v1/diaries", arrive="today", steps=(tap("일기"), see("diary-list"))),
    at("diary-list", "offline", "member", extra="cut=GET:/v1/diaries", arrive="today", steps=(tap("일기"), see("diary-list"))),
    pushed("diary-edit", path="/diary-edit?date=2026-10-13"),
    pushed("diary-edit", "loading", path="/diary-edit?date=2026-10-13", extra="hold=GET:/v1/daily/2026-10-13"),
    pushed("diary-edit", "detached", path="/diary-edit?date=2026-10-13",
           steps=(tap_id("diary-edit.guide.remove"), see("diary-edit.guide.attach"))),
    pushed("diary-view", path=f"/diary-view?id={DIARY_ID}"),
    pushed("diary-view", "loading", path=f"/diary-view?id={DIARY_ID}", extra=f"hold=GET:/v1/diaries/{DIARY_ID}"),
    pushed("diary-view", "error", path=f"/diary-view?id={DIARY_ID}", extra=f"fail=GET:/v1/diaries/{DIARY_ID}"),
    pushed("tag-diary", path="/tag-diary?tag=harmony"),
    pushed("tag-diary", "loading", path="/tag-diary?tag=cheoneul_gwiin", extra="hold=GET:/v1/diaries"),
    pushed("tag-diary", "error", path="/tag-diary?tag=cheoneul_gwiin", extra="fail=GET:/v1/diaries"),
    # 나
    at("my-saju", "default", "member", arrive="today", steps=(tap("나"), see("my-saju"))),
    at("my-saju", "loading", "member", extra="hold=GET:/v1/chart", arrive="today", steps=(tap("나"), see("my-saju"))),
    at("my-saju", "error", "member", extra="fail=GET:/v1/chart", arrive="today", steps=(tap("나"), see("my-saju"))),
    at("my-saju", "time-unknown", "member-time-unknown", arrive="today", steps=(tap("나"), see("my-saju"))),
    pushed("saju-chart"),
    pushed("saju-chart", "luck", path="/saju-chart?tab=luck"),
    pushed("saju-chart", "unlocked", "evidence-unlocked"),
    pushed("saju-chart", "loading", extra="hold=GET:/v1/chart"),
    pushed("saju-chart", "error", extra="fail=GET:/v1/chart"),
    pushed("saju-chart", "time-unknown", "member-time-unknown"),
    pushed("settings"),
    pushed("settings", "ad-free", "ad-free-active"),
    pushed("settings", "notify-sheet", steps=(tap("알림 시각.*"), "waitForAnimationToEnd")),
    pushed("settings", "language-sheet", steps=(tap("언어.*"), see_text("English.*"))),
    pushed("settings", "birthplace-notice",
           steps=(tap("언어.*"), see_text("English.*"), tap("English.*"), see("settings.language.birthplace-notice"))),
    pushed("settings", "logout-confirm", steps=(scroll_to("로그아웃"), tap("로그아웃"), see("settings.logout.confirm"))),
    pushed("contact"),
    pushed("ad-free"),
    pushed("ad-free", "empty", extra="products=none"),
    pushed("purchase-history", scenario="ad-free-active"),
    pushed("purchase-history", "empty"),
    pushed("purchase-history", "loading", "ad-free-active", extra="hold=GET:/v1/me/purchases"),
    pushed("purchase-history", "error", "ad-free-active", extra="fail=GET:/v1/me/purchases"),
    pushed("purchase-history", "offline", "ad-free-active", extra="cut=GET:/v1/me/purchases"),
    pushed("profile-edit"),
    pushed("login-methods"),
    pushed("login-methods", "error", steps=(tap("Google.*"), see("login-methods.in-use.body"))),
    pushed("account-merge"),
    pushed("account-merge", "summary", steps=(tap("Google.*"), see("account-merge.choice.label"))),
    pushed("account-merge", "loading", extra="hold=POST:/v1/me/merge/preview", steps=(tap("Google.*"),)),
    pushed("account-delete"),
    pushed("account-delete", "confirm", steps=(tap_id("account-delete.cta.delete"), see("account-delete.delete.confirm"))),
    pushed("legal"),
]

CONSENT_ROWS = tuple(tap_id(f"consent.required.label.{document}") for document in ("terms", "privacy", "age_14"))
TODAY_DIARY = "/diary-edit?date=2026-10-13"
# 본문 칸은 접근성 트리에 하나로 묶여 있어 자리로 누릅니다.
TYPE_DIARY = ({"tapOn": {"point": "50%,40%"}}, {"inputText": "Good talk at lunch"})
# Maestro의 hideKeyboard는 화면을 끌어 날짜 휠을 돌리므로 앱의 버튼으로 내립니다.
CLOSE_KEYBOARD = tap("키보드 내리기")
# 일기 쓰기는 iOS에서 "뒤로" 이름이 화면 전체에 붙어 있어 버튼 자리로 누릅니다.
TAP_BACK = {"tapOn": {"point": "6%,10%"}}
SAVE_EVENT = (tap_id("event-edit.title.hint"), {"inputText": "Meeting"}, CLOSE_KEYBOARD, tap_id("event-edit.save.cta"))

CASES += [
    # IA가 정한 상태 가운데 요청 실패나 이어지는 동작이 필요한 것
    at("onboard-birth", "out-of-range", "new-user", arrive="welcome",
       steps=(*KO["birth"],
              {"repeat": {"times": 8, "commands": [{"swipe": {"start": "25%,45%", "end": "25%,75%", "duration": 150}}]}},
              {"repeat": {"times": 3, "commands": [{"swipe": {"start": "50%,45%", "end": "50%,75%", "duration": 150}}]}},
              see("onboard-birth.error.range"))),
    at("consent", "error", "consent-required", extra="fail=POST:/v1/me/consents",
       steps=(*CONSENT_ROWS, tap_id("consent.cta.agree"))),
    at("tag-sheet", "default", "member", arrive="today", steps=({"tapOn": {"text": "합", "index": 1}}, see("tag-sheet"))),
    at("tag-sheet", "empty", "member", arrive="today", steps=(tap("비겁이 많은 날"), see("tag-sheet"))),
    at("day-sheet", "default", "member", arrive="today",
       steps=(tap("달력"), see("calendar"), tap(".*10월 13일.*"), see("day-sheet"))),
    at("day-sheet", "diary-full", "diary-day-full", arrive="today",
       steps=(tap("달력"), see("calendar"), tap(".*10월 13일.*"), see("day-sheet"))),
    at("day-sheet", "loading", "member", extra="hold=GET:/v1/calendar/2026/10", arrive="today",
       steps=(scroll_id("today.event.summary"), tap_id("today.event.summary"), see("day-sheet"))),
    at("day-sheet", "error", "calendar-error", arrive="today",
       steps=(scroll_id("today.event.summary"), tap_id("today.event.summary"), see("day-sheet"))),
    at("day-sheet", "empty", "member", arrive="today",
       steps=(tap("달력"), see("calendar"), tap(".*10월 12일.*"), see("day-sheet"))),
    pushed("event-edit", "error", "schedule-save-error", steps=SAVE_EVENT),
    pushed("event-edit", "offline", extra="cut=POST:/v1/schedules", steps=SAVE_EVENT),
    at("diary-list", "empty", "member", extra="empty=GET:/v1/diaries", arrive="today",
       steps=(tap("일기"), see("diary-list.empty.body"))),
    pushed("diary-edit", "typing", path=TODAY_DIARY, steps=TYPE_DIARY),
    pushed("diary-edit", "error", path=TODAY_DIARY, extra="fail=POST:/v1/diaries", steps=(*TYPE_DIARY, tap_id("diary-edit.save.cta"))),
    pushed("diary-edit", "offline", path=TODAY_DIARY, extra="cut=POST:/v1/diaries", steps=(*TYPE_DIARY, tap_id("diary-edit.save.cta"))),
    at("diary-edit", "draft", "member", arrive="today",
       steps=(scroll_id("today.guide.cta"), tap_id("today.guide.cta"), see("diary-edit"), *TYPE_DIARY,
              see_text("임시 저장.*"), CLOSE_KEYBOARD, TAP_BACK, see("today"),
              scroll_id("today.guide.cta"), tap_id("today.guide.cta"), see("diary-edit"))),
    pushed("tag-diary", "empty", path="/tag-diary?tag=cheoneul_gwiin", extra="empty=GET:/v1/diaries",
           steps=(see("tag-diary.empty.body"),)),
    pushed("contact", "error", extra="fail=POST:/v1/support/inquiries",
           steps=(tap_id("contact.message.field"), {"inputText": "Hello there"}, CLOSE_KEYBOARD,
                  tap_id("contact.email.field"), {"inputText": "a@example.com"}, tap_id("contact.send.cta"))),
    pushed("ad-free", "loading", extra="products=hold"),
    pushed("ad-free", "error", extra="products=fail"),
    pushed("ad-free", "offline", extra="products=cut"),
    pushed("profile-edit", "changed", steps=(tap("성별.*"), see("onboard-gender"), tap("남성"), tap("저장"), see("profile-edit"))),
    pushed("profile-edit", "confirm",
           steps=(tap("성별.*"), see("onboard-gender"), tap("남성"), tap("저장"), see("profile-edit"), tap("저장"), see("profile-edit.recalc.confirm"))),
    pushed("profile-edit", "error", extra="fail=PATCH:/v1/me/profile",
           steps=(tap("성별.*"), see("onboard-gender"), tap("남성"), tap("저장"), see("profile-edit"), tap("저장"),
                  see("profile-edit.recalc.confirm"), tap("바꾸기"))),
    pushed("account-merge", "error", steps=(tap("Apple.*"),)),
    pushed("account-delete", "error", extra="fail=DELETE:/v1/me",
           steps=(tap_id("account-delete.cta.delete"), see("account-delete.delete.confirm"), tap("지우기"))),
]

# 기준 그림을 찍지 않는 상태와 이유. 동작은 옮긴 시험으로 확인합니다.
NOT_CAPTURED = {
    ("explain-sheet", "loading"): "사전을 받기 전에는 오늘 화면도 뼈대라 시트를 열 자리가 없음",
    ("explain-sheet", "error"): "사전을 받지 못하면 오늘 화면이 먼저 멈춰 시트를 열 자리가 없음",
    ("evidence-sheet", "loading"): "오늘 응답이 있어야 열리는 시트라, 권한이 생겨 다시 받는 짧은 순간에만 보임",
    ("evidence-sheet", "error"): "잠금 해제 뒤 다시 받기가 실패할 때만 보임",
}
