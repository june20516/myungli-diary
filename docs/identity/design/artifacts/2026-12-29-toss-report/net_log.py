"""Chromium 네트워크 기록에서 연결한 주소, 찾은 호스트, UDP로 보낸 횟수를 센다.

이 컴퓨터 밖으로 TCP 연결을 했거나 UDP를 보냈으면 1로 끝난다. 보낸 것이 없는 바깥 UDP 연결 시도는 따로 알린다.

사용: python3 net_log.py <기록 파일>
"""
import collections
import json
import sys


def read(path):
    text = open(path, encoding="utf-8").read()
    try:
        return json.loads(text)
    except json.JSONDecodeError:  # 브라우저가 갑자기 닫히면 끝이 덜 닫힌다
        return json.loads(text.rstrip().rstrip(",") + "]}")


log = read(sys.argv[1])
names = {number: name for name, number in log["constants"]["logEventTypes"].items()}
connected, looked_up = collections.Counter(), collections.Counter()
udp_sent = 0
for event in log["events"]:
    name, params = names[event["type"]], event.get("params") or {}
    if name in ("TCP_CONNECT_ATTEMPT", "UDP_CONNECT") and "address" in params:
        connected[f"{name} {params['address']}"] += 1
    if name == "UDP_BYTES_SENT":
        udp_sent += 1
    if name.startswith("HOST_RESOLVER") and "host" in params:
        looked_up[params["host"]] += 1
print("연결:", dict(connected) or "없음")
print("이름 찾기:", dict(looked_up) or "없음")
outside = [each for each in connected if not each.split()[1].startswith(("127.0.0.1", "[::1]"))]
tcp = [each for each in outside if each.startswith("TCP")]
print("UDP로 보낸 횟수:", udp_sent)
print("바깥 주소로 한 연결 시도:", outside or "없음")
sys.exit(1 if tcp or udp_sent else 0)
