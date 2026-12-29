"""로컬 시안만 여는 Chromium. shots.py와 sheet.py가 함께 쓴다.

브라우저가 켜질 때 스스로 보내는 것까지 포함해 이 컴퓨터 밖으로 가는 요청을 막는다.
규칙의 문법은 Chromium net/dns/mapped_host_resolver.h에 있다.
TOSS_NET_LOG에 파일 경로를 주면 네트워크 기록을 남긴다(net_log.py로 읽음).
"""
import os

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-29-toss-report/"
LOCAL_ONLY = "--host-resolver-rules=MAP * ^NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1"


def launch(playwright):
    net_log = os.environ.get("TOSS_NET_LOG")
    args = [LOCAL_ONLY] + ([f"--log-net-log={net_log}"] if net_log else [])
    return playwright.chromium.launch(channel="chromium", args=args)
