@Tags(['contract'])
library;

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/core/api/api_route.dart';
import 'package:myungli_diary/core/api/gen_routes/routes.g.dart';

import '../../tool/common/dart_format.dart';
import '../../tool/common/openapi_spec.dart';
import '../../tool/gen_api_routes.dart';

void main() {
  group('generateApiRoutesSource', () {
    final smallSpec = <String, Object?>{
      'security': [
        {'bearerAuth': <Object?>[]},
      ],
      'paths': {
        '/v1/me': {
          'parameters': <Object?>[],
          'get': {'operationId': 'getMe'},
          'delete': {'operationId': 'deleteMe'},
        },
        '/v1/daily/{date}': {
          'get': {'operationId': 'getDaily'},
        },
      },
    };

    test('첫 줄이 생성 안내이고 operation마다 한 줄을 만든다', () {
      final source = generateApiRoutesSource(smallSpec);
      expect(
        source.split('\n').first,
        '// 생성 코드: tool/gen_api.sh. 손으로 고치지 않습니다.',
      );
      expect(source, contains("ApiRoute('GET', '/v1/me', 'getMe')"));
      expect(source, contains("ApiRoute('DELETE', '/v1/me', 'deleteMe')"));
      expect(
        source,
        contains("ApiRoute('GET', '/v1/daily/{date}', 'getDaily')"),
      );
    });

    test('실효 security에서 requiresBearer를 파생한다', () {
      final spec = <String, Object?>{
        'security': [
          {'bearerAuth': <Object?>[]},
        ],
        'paths': {
          '/a': {
            'get': {'operationId': 'inherits'},
            'post': {'operationId': 'open', 'security': <Object?>[]},
            'put': {
              'operationId': 'appCheckOnly',
              'security': [
                {'appCheck': <Object?>[]},
              ],
            },
          },
        },
      };
      final source = generateApiRoutesSource(spec);
      expect(source, contains("ApiRoute('GET', '/a', 'inherits')"));
      expect(source, contains("'open', requiresBearer: false"));
      expect(
        source,
        contains(
          "'appCheckOnly', requiresBearer: false, requiresAppCheck: true",
        ),
      );
      expect(source, isNot(contains("'inherits', requiresAppCheck")));
    });

    test('operationId가 없으면 실패한다', () {
      final spec = {
        'paths': {
          '/x': {'get': <String, Object?>{}},
        },
      };
      expect(() => generateApiRoutesSource(spec), throwsStateError);
    });
  });

  group('실제 계약', () {
    // draft.13(D83)에서 일기 putDiary가 createDiary·updateDiary로 나뉘어 41개,
    // draft.14(D82)에서 로그인 수단·연결·합치기가 더해져 48개, draft.15에서 구매 내역
    // `listPurchases`가 더해져 1.0.0(S114)까지 49개, 1.3.0(S127)에서 `checkHealth`가
    // 더해져 50개, 1.4.0(S134)에서 문의 `createInquiry`가 더해져 51개,
    // 1.9.0에서 `getDiaryStats`(#862)와 `getServerVersion`이 더해져 53개,
    // 1.15.0(S175)에서 셀프 테스트 집계 `recordQuizParticipation`과
    // `getQuizStats`가 더해져 55개, 1.17.0(AQ4)에서 기기 알림 `updateDeviceNotification`이
    // 더해져 56개, 1.18.0에서 토스판의 콘텐츠, 티켓, 리포트 API가
    // 더해져 65개입니다(계약 `operationId` 수).
    test('operation 65개가 route 표에 모두 있다', () {
      expect(apiRoutes, hasLength(65));
      expect(
        apiRoutes.map((route) => route.operationId).toSet(),
        hasLength(65),
      );
    });

    test('requiresBearer가 계약 security와 맞는다', () {
      bool bearerOf(String id) =>
          apiRoutes.firstWhere((r) => r.operationId == id).requiresBearer;
      expect(bearerOf('getMe'), isTrue);
      for (final id in [
        'refreshToken',
        'getAppConfig',
        'createPreview',
        'completeAppleWebLogin',
        'checkHealth',
        'recordQuizParticipation',
        'getQuizStats',
      ]) {
        expect(bearerOf(id), isFalse, reason: id);
      }
    });

    test('requiresAppCheck가 계약 security의 appCheck와 맞는다', () {
      expect(
        {
          for (final route in apiRoutes)
            if (route.requiresAppCheck) route.operationId,
        },
        {'createPreview', 'getBirthHour', 'convertLunarDate'},
      );
    });

    test('커밋된 routes.g.dart가 다시 생성한 결과와 정확히 같다', () async {
      final regenerated = await formatDartSource(
        generateApiRoutesSource(loadOpenApi()),
      );
      expect(
        File('lib/core/api/gen_routes/routes.g.dart').readAsStringSync(),
        regenerated,
      );
    });
  });

  group('matchRoute', () {
    test('path 매개변수를 풀어 낸다', () {
      final route = matchRoute('GET', '/v1/daily/2026-10-13');
      expect(route?.operationId, 'getDaily');
      expect(route?.pathParametersOf('/v1/daily/2026-10-13'), {
        'date': '2026-10-13',
      });
    });

    test('매개변수가 둘이어도 푼다', () {
      const path = '/v1/calendar/2026/10';
      final route = matchRoute('GET', path);
      expect(route?.operationId, 'getCalendar');
      expect(route?.pathParametersOf(path), {'year': '2026', 'month': '10'});
    });

    test('반응 PUT·DELETE는 날짜와 슬롯 매개변수를 푼다', () {
      const path = '/v1/daily/2026-10-13/slots/today.fortune.head/reaction';
      const parameters = {'date': '2026-10-13', 'slot': 'today.fortune.head'};
      final put = matchRoute('PUT', path);
      expect(put?.operationId, 'putReaction');
      expect(put?.pathParametersOf(path), parameters);
      final delete = matchRoute('DELETE', path);
      expect(delete?.operationId, 'deleteReaction');
      expect(delete?.pathParametersOf(path), parameters);
    });

    test('method 소문자도 받고, method가 다르면 찾지 못한다', () {
      expect(matchRoute('get', '/v1/me')?.operationId, 'getMe');
      expect(matchRoute('DELETE', '/v1/me')?.operationId, 'deleteMe');
      expect(matchRoute('POST', '/v1/chart'), isNull);
    });

    test('없는 경로는 null이다', () {
      expect(matchRoute('GET', '/v1/nope'), isNull);
      expect(matchRoute('GET', '/v1/daily'), isNull);
      expect(matchRoute('GET', '/v1/daily/2026-10-13/extra'), isNull);
    });

    test('끝의 슬래시와 query는 무시한다', () {
      expect(matchRoute('GET', '/v1/me/')?.operationId, 'getMe');
      expect(
        matchRoute('GET', '/v1/diaries?limit=10')?.operationId,
        'listDiaries',
      );
    });

    test('route 표의 모든 operation이 자기 경로로 찾아진다', () {
      for (final route in apiRoutes) {
        final concrete = route.pathTemplate.replaceAllMapped(
          RegExp(r'\{[^}]+\}'),
          (_) => 'x',
        );
        expect(
          matchRoute(route.method, concrete)?.operationId,
          route.operationId,
          reason: '${route.method} ${route.pathTemplate}',
        );
      }
    });
  });
}
