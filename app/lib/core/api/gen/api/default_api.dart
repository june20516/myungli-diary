//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';

import 'package:myungli_diary/core/api/gen/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/api/gen/model/apple_login_request.dart';
import 'package:myungli_diary/core/api/gen/model/apple_web_login_request.dart';
import 'package:myungli_diary/core/api/gen/model/birth_hour.dart';
import 'package:myungli_diary/core/api/gen/model/birth_hour_request.dart';
import 'package:myungli_diary/core/api/gen/model/buyer_session.dart';
import 'package:myungli_diary/core/api/gen/model/calendar.dart';
import 'package:myungli_diary/core/api/gen/model/chart.dart';
import 'package:myungli_diary/core/api/gen/model/city_list.dart';
import 'package:myungli_diary/core/api/gen/model/consent_request.dart';
import 'package:myungli_diary/core/api/gen/model/content_order_request.dart';
import 'package:myungli_diary/core/api/gen/model/content_report.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_check.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_input.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_list.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_subject.dart';
import 'package:myungli_diary/core/api/gen/model/content_ticket.dart';
import 'package:myungli_diary/core/api/gen/model/content_ticket_list.dart';
import 'package:myungli_diary/core/api/gen/model/daily.dart';
import 'package:myungli_diary/core/api/gen/model/device.dart';
import 'package:myungli_diary/core/api/gen/model/device_input.dart';
import 'package:myungli_diary/core/api/gen/model/diary.dart';
import 'package:myungli_diary/core/api/gen/model/diary_body_input.dart';
import 'package:myungli_diary/core/api/gen/model/diary_input.dart';
import 'package:myungli_diary/core/api/gen/model/diary_list.dart';
import 'package:myungli_diary/core/api/gen/model/diary_stats.dart';
import 'package:myungli_diary/core/api/gen/model/entitlements.dart';
import 'package:myungli_diary/core/api/gen/model/glossary.dart';
import 'package:myungli_diary/core/api/gen/model/google_login_request.dart';
import 'package:myungli_diary/core/api/gen/model/health.dart';
import 'package:myungli_diary/core/api/gen/model/identity_list.dart';
import 'package:myungli_diary/core/api/gen/model/inquiry_input.dart';
import 'package:myungli_diary/core/api/gen/model/kakao_login_request.dart';
import 'package:myungli_diary/core/api/gen/model/language.dart';
import 'package:myungli_diary/core/api/gen/model/line_login_request.dart';
import 'package:myungli_diary/core/api/gen/model/link_identity_request.dart';
import 'package:myungli_diary/core/api/gen/model/login_provider.dart';
import 'package:myungli_diary/core/api/gen/model/login_response.dart';
import 'package:myungli_diary/core/api/gen/model/lunar_conversion.dart';
import 'package:myungli_diary/core/api/gen/model/lunar_date_request.dart';
import 'package:myungli_diary/core/api/gen/model/me.dart';
import 'package:myungli_diary/core/api/gen/model/merge_preview.dart';
import 'package:myungli_diary/core/api/gen/model/merge_preview_request.dart';
import 'package:myungli_diary/core/api/gen/model/merge_request.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/preview.dart';
import 'package:myungli_diary/core/api/gen/model/preview_request.dart';
import 'package:myungli_diary/core/api/gen/model/problem.dart';
import 'package:myungli_diary/core/api/gen/model/profile.dart';
import 'package:myungli_diary/core/api/gen/model/profile_input.dart';
import 'package:myungli_diary/core/api/gen/model/profile_patch.dart';
import 'package:myungli_diary/core/api/gen/model/profile_response.dart';
import 'package:myungli_diary/core/api/gen/model/purchase_list.dart';
import 'package:myungli_diary/core/api/gen/model/quiz_participation_request.dart';
import 'package:myungli_diary/core/api/gen/model/quiz_stats.dart';
import 'package:myungli_diary/core/api/gen/model/reaction_input.dart';
import 'package:myungli_diary/core/api/gen/model/refresh_request.dart';
import 'package:myungli_diary/core/api/gen/model/schedule.dart';
import 'package:myungli_diary/core/api/gen/model/schedule_input.dart';
import 'package:myungli_diary/core/api/gen/model/schedule_list.dart';
import 'package:myungli_diary/core/api/gen/model/schedule_patch.dart';
import 'package:myungli_diary/core/api/gen/model/server_version.dart';
import 'package:myungli_diary/core/api/gen/model/token_pair.dart';
import 'package:myungli_diary/core/api/gen/model/toss_session_request.dart';

class DefaultApi {
  final Dio _dio;

  const DefaultApi(this._dio);

  /// AdMob 보상형 광고 SSV 콜백
  /// AdMob이 보상형 광고 시청 뒤 부르는 서버 측 확인(SSV) 주소입니다. app은 부르지 않습니다. 서명은 핸들러가 AdMob 공개 키(&#x60;key_id&#x60;로 고름)로 ECDSA 검증합니다. 서명 대상은 쿼리에서 &#x60;signature&#x60;, &#x60;key_id&#x60;를 뺀 나머지 쌍을 받은 순서대로 &#x60;&amp;&#x60;로 이어 URL 디코딩(&#x60;+&#x60;는 공백)한 문자열입니다. 실제 광고 콜백은 &#x60;signature&#x60;, &#x60;key_id&#x60;가 맨 뒤에 오지만 콘솔의 콜백 URL 확인 요청은 쿼리가 알파벳 순이라 &#x60;key_id&#x60;가 &#x60;signature&#x60; 앞에 옵니다. 둘 다 받습니다. &#x60;signature&#x60;나 &#x60;key_id&#x60;가 없거나 둘 이상이면, 또는 디코딩한 이름에 &#x60;&amp;&#x60;, &#x60;&#x3D;&#x60;가 있거나 값에 &#x60;&amp;&#x60;가 있으면 서명 검증 실패입니다. &#x60;user_id&#x60;는 계정 id이며, app이 SSV 옵션에 넣습니다. 같은 &#x60;transaction_id&#x60;는 한 번만 처리하고, 다시 오면 아무것도 하지 않고 200입니다. 서명이 맞아도 &#x60;user_id&#x60;가 없거나 없는 계정이면 기록만 하고 200입니다(재시도를 막음). 검증되면 근거 열람 권한(&#x60;insight&#x60;)을 출처 &#x60;rewarded_ad&#x60;로 처리한 시각부터 2시간 부여합니다(1.13.2에서 고침, 전에는 그 계정 현재 시간대의 다음 자정까지). 서명 검증 실패는 401 &#x60;reward.invalid_signature&#x60;, 현재와 1시간 넘게 어긋난(오래됐거나 미래) &#x60;timestamp&#x60;는 401 &#x60;reward.expired&#x60;입니다. 검증 키 목록을 받지 못하면 503입니다.
  ///
  /// Parameters:
  /// * [keyId]
  /// * [signature]
  /// * [timestamp]
  /// * [transactionId]
  /// * [adNetwork]
  /// * [adUnit]
  /// * [rewardAmount]
  /// * [rewardItem]
  /// * [userId]
  /// * [customData]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> admobRewardCallback({
    required String keyId,
    required String signature,
    required String timestamp,
    required String transactionId,
    String? adNetwork,
    String? adUnit,
    String? rewardAmount,
    String? rewardItem,
    String? userId,
    String? customData,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/webhooks/admob-ssv';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      r'key_id': keyId,
      r'signature': signature,
      r'timestamp': timestamp,
      r'transaction_id': transactionId,
      if (adNetwork != null) r'ad_network': adNetwork,
      if (adUnit != null) r'ad_unit': adUnit,
      if (rewardAmount != null) r'reward_amount': rewardAmount,
      if (rewardItem != null) r'reward_item': rewardItem,
      if (userId != null) r'user_id': userId,
      if (customData != null) r'custom_data': customData,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 약관 동의
  /// 현재 버전 문서에 동의합니다. 동의 전에는 &#x60;getMe&#x60;, 동의, 로그아웃, 계정 삭제, 알림 기기 해제(&#x60;deleteDevice&#x60;) 말고는 403 &#x60;consent.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [consentRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> agreeConsents({
    required ConsentRequest consentRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/consents';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(consentRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// Apple 웹 로그인 콜백 (Android)
  /// Android의 Apple 웹 흐름에서 Apple이 form_post로 부르는 주소입니다. app이 직접 부르지 않습니다. server는 Apple의 값을 직접 검증하고 일회용 교환 코드를 만든 뒤 app link로 303 이동시킵니다. app은 그 교환 코드로 &#x60;completeAppleWebLogin&#x60;을 부릅니다. form 필드 이름은 Apple이 정한 그대로입니다. Apple의 &#x60;code&#x60;·&#x60;id_token&#x60;·&#x60;user&#x60;는 Location에 넘기지 않습니다. &#x60;state&#x60;가 없거나 비어 있으면 400입니다.
  ///
  /// Parameters:
  /// * [state]
  /// * [error] - 사용자가 취소하면 Apple이 보내는 오류 코드, 예 `user_cancelled_authorize`
  /// * [code] - Apple authorization code
  /// * [idToken] - Apple identity token
  /// * [user] - 처음 로그인할 때만 Apple이 보내는 사용자 정보(JSON 문자열)
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Problem] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Problem>> appleCallback({
    required String state,
    String? error,
    String? code,
    String? idToken,
    String? user,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/apple/callback';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/x-www-form-urlencoded',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = <String, dynamic>{
        if (error != null) r'error': error,
        if (code != null) r'code': code,
        if (idToken != null) r'id_token': idToken,
        r'state': state,
        if (user != null) r'user': user,
      };
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Problem? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Problem, Problem>(rawData, 'Problem', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Problem>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 리포트를 만들 수 있는지 미리 확인
  /// 결제하기 전에 부를 이름과 사주 정보를 확인합니다. 티켓은 필요 없습니다(1.18.0에서 더함). * 통과하면 200(1.21.0 전에는 204)이고, 아니면 &#x60;createContentReport&#x60;와 같은 422입니다. * 아무것도 저장하지 않습니다. * 구매자별 요청 한도를 넘으면 429 &#x60;rate_limited&#x60;이고 &#x60;Retry-After&#x60;를 따릅니다.
  ///
  /// Parameters:
  /// * [contentReportSubject]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentReportCheck] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentReportCheck>> checkContentReport({
    required ContentReportSubject contentReportSubject,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports/check';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(contentReportSubject);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentReportCheck? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentReportCheck, ContentReportCheck>(
              rawData,
              'ContentReportCheck',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentReportCheck>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 헬스 체크
  /// 정상(DB 연결 확인)이면 200, 비정상이면 503입니다. 외부 uptime check는 이 경로를 씁니다. Cloud Run 앞단이 &#x60;z&#x60;로 끝나는 일부 경로를 가로채므로 &#x60;/healthz&#x60;(&#x60;getHealth&#x60;) 대신 이 경로를 씁니다(1.3.0에서 더함).
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Health] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Health>> checkHealth({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/health';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Health? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Health, Health>(rawData, 'Health', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Health>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Apple 웹 로그인 완료 (Android)
  /// &#x60;appleCallback&#x60;이 app link로 넘긴 교환 코드와 nonce 원문으로 자체 토큰을 발급합니다. 교환 코드는 일회용이고 수명이 2분입니다. nonce가 틀려도 교환 코드는 소진되지 않습니다. 교환 코드가 없거나 만료됐거나 이미 썼거나 nonce가 맞지 않으면 401 &#x60;auth.exchange_invalid&#x60;이며, 이 경우들을 구분하지 않습니다. 클라이언트 IP별 분당 60회를 넘으면 429 &#x60;rate_limited&#x60;입니다.
  ///
  /// Parameters:
  /// * [appleWebLoginRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LoginResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LoginResponse>> completeAppleWebLogin({
    required AppleWebLoginRequest appleWebLoginRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/apple/web';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(appleWebLoginRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LoginResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LoginResponse, LoginResponse>(
              rawData,
              'LoginResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LoginResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 주문 확인과 티켓 지급
  /// 결제한 주문을 토스에서 확인하고 티켓을 지급합니다. 지급 콜백과 덜 끝난 주문 복원에서 같은 호출을 씁니다. 12초 안에 답합니다(1.18.0에서 더함). 같은 주문을 여러 번 불러도 티켓은 한 장이고 같은 응답입니다. 이미 쓴 티켓이면 &#x60;ContentTicket.reportNumber&#x60;가 있습니다. * 주문이 없거나, 이 구매자의 주문이 아니거나, 결제에 실패했으면 404 &#x60;order.not_found&#x60;입니다. 셋을 구분하지 않습니다. * 결제가 아직 처리 중이면 409 &#x60;order.pending&#x60;입니다. 잠시 뒤 다시 부릅니다. * 환불된 주문이면 409 &#x60;order.refunded&#x60;입니다. * 토스가 답하지 않으면 503 &#x60;service.unavailable&#x60;입니다. 다시 부르면 이어집니다.
  ///
  /// Parameters:
  /// * [contentOrderRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentTicket] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentTicket>> confirmContentOrder({
    required ContentOrderRequest contentOrderRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/orders';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(contentOrderRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentTicket? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentTicket, ContentTicket>(
              rawData,
              'ContentTicket',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentTicket>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 음력 날짜를 양력으로 변환
  /// 음력 연·월·일을 양력 날짜로 바꾸고, 그해 그 음력 달에 윤달이 있는지 알려줍니다. 입력은 저장하지 않습니다. app은 윤달 선택을 보일지 정하려고 &#x60;day: 1&#x60;, &#x60;isLeapMonth: false&#x60;로 먼저 물을 수 있습니다. App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 &#x60;rate_limited&#x60;). 없는 음력 날짜(윤달이 없는 달의 윤달, 그 달에 없는 30일)는 422 &#x60;date.invalid&#x60;(&#x60;errors[].field&#x60;는 &#x60;/date&#x60; 또는 &#x60;/isLeapMonth&#x60;), D41 지원 범위 밖이면 422 &#x60;date.out_of_range&#x60;입니다.
  ///
  /// Parameters:
  /// * [lunarDateRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LunarConversion] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LunarConversion>> convertLunarDate({
    required LunarDateRequest lunarDateRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/lunar-date';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'apiKey',
            'name': 'appCheck',
            'keyName': 'X-Firebase-AppCheck',
            'where': 'header',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(lunarDateRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LunarConversion? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LunarConversion, LunarConversion>(
              rawData,
              'LunarConversion',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LunarConversion>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 리포트 만들기
  /// 티켓 한 장으로 리포트 한 편을 만듭니다(1.18.0에서 더함). 응답의 &#x60;status&#x60;가 &#x60;making&#x60;이면 &#x60;getContentReport&#x60;로 상태를 다시 묻습니다. 같은 티켓으로 다시 부르면 처음 만든 리포트를 200으로 돌려주고, 두 번째 호출의 이름과 사주 정보는 쓰지 않습니다. * 티켓이 없거나 이 구매자의 것이 아니면 404 &#x60;ticket.not_found&#x60;, 환불로 거둔 티켓이면 409 &#x60;order.refunded&#x60;입니다. * 사주 정보와 이름의 검사는 프로필 저장과 같습니다(422 &#x60;birth.invalid&#x60;, &#x60;birth.out_of_range&#x60;, &#x60;request.inconsistent&#x60;, &#x60;name.*&#x60;, &#x60;city.not_found&#x60;, &#x60;timezone.invalid&#x60;). 이때 티켓은 쓰지 않은 채로 남습니다. * 만드는 날(한국 시각)에 만 14세가 되지 않은 사람의 생년월일이면 422 &#x60;birth.too_young&#x60;입니다. 음력 생일은 양력으로 바꾼 날짜로 셉니다. 아무것도 저장하지 않고 티켓도 쓰지 않은 채로 남습니다.
  ///
  /// Parameters:
  /// * [contentReportInput]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentReport] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentReport>> createContentReport({
    required ContentReportInput contentReportInput,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(contentReportInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentReport? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentReport, ContentReport>(
              rawData,
              'ContentReport',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentReport>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일기 쓰기
  /// 일기를 한 편 씁니다. 하루에 살아 있는 일기는 10편까지입니다. 그날 첫 편이면 날짜 기록(태그·&#x60;rulesetVersion&#x60;·가이드 질문)을 함께 만듭니다. &#x60;guideQuestion&#x60;에 그날 오늘의 질문 후보(&#x60;Daily.guideCandidates&#x60;) 하나의 &#x60;messageKey&#x60;와 &#x60;variant&#x60;를 보내면, server가 그 질문을 다시 렌더해 이 편의 &#x60;Diary.guideQuestion&#x60;으로 남깁니다(1.6.0에서 더함). 보내지 않으면 지금처럼 그날 기본 질문입니다. 그날 후보에 없는 조합이면 422 &#x60;diary.guide_invalid&#x60;(field &#x60;guideQuestion&#x60;)입니다. &#x60;withoutGuideQuestion&#x60;을 true로 보내면 질문을 뗀 편이라 이 편의 &#x60;Diary.guideQuestion&#x60;이 없습니다(D116, 1.10.0에서 더함). &#x60;guideQuestion&#x60;과 &#x60;withoutGuideQuestion: true&#x60;를 함께 보내면 400 &#x60;request.invalid&#x60;(field &#x60;withoutGuideQuestion&#x60;)입니다. 질문은 쓸 때만 정하고 &#x60;updateDiary&#x60;로는 바꾸지 않습니다(질문 고르기, 떼기 모두). 같은 &#x60;Idempotency-Key&#x60;로 다시 보내면 24시간 동안 같은 응답입니다. 그날 살아 있는 일기가 이미 10편이면 422 &#x60;diary.day_full&#x60;, 오늘 이후 날짜는 422 &#x60;diary.future_date&#x60;, 지원 범위(D41) 밖 날짜는 422 &#x60;date.out_of_range&#x60;입니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [diaryInput]
  /// * [idempotencyKey] - 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Diary] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Diary>> createDiary({
    required DiaryInput diaryInput,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        if (idempotencyKey != null) r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(diaryInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Diary? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Diary, Diary>(rawData, 'Diary', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Diary>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 문의 접수
  /// 앱 안 문의 화면(&#x60;contact&#x60;, D102)의 문의를 받아 운영 메일함(&#x60;support@myungli-diary.app&#x60;)으로 보냅니다. 1.4.0에서 더했습니다. * 답은 &#x60;replyEmail&#x60;로 메일로만 갑니다(받은 메일의 Reply-To가 이 주소). 계정 id는 토큰의 계정이고 본문으로 받지 않습니다. * 메일에는 계정 id, 앱 버전, 기기 정보, 요청 언어(&#x60;Accept-Language&#x60;로 고른 언어), 접수 시각이 함께 담깁니다. * server는 문의 내용을 저장하지 않습니다. 메일 발송 서비스가 메일을 받았으면 204입니다. * 한 계정은 1시간에 5번까지 보낼 수 있습니다. 넘으면 429 &#x60;rate_limited&#x60;이고 &#x60;Retry-After&#x60;를 따릅니다. * 메일을 보낼 수 없으면(발송 서비스 설정이 없거나 응답하지 않음) 503 &#x60;service.unavailable&#x60;입니다. app은 화면의 주소 안내(&#x60;contact.address.note&#x60;)로 이어 줍니다. * &#x60;Idempotency-Key&#x60;를 보내면 24시간 안의 같은 키에는 처음 응답을 그대로 돌려주고 메일을 다시 보내지 않습니다. 보내기 버튼을 두 번 누르거나 응답을 못 받아 다시 보낼 때 씁니다.
  ///
  /// Parameters:
  /// * [inquiryInput]
  /// * [idempotencyKey] - 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> createInquiry({
    required InquiryInput inquiryInput,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/support/inquiries';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        if (idempotencyKey != null) r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(inquiryInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 비로그인 미리보기
  /// 출생 정보와 현재 시간대로 오늘 데일리의 surface만 돌려줍니다. 입력은 저장하지 않습니다. App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 &#x60;rate_limited&#x60;). 설치(&#x60;installationId&#x60;)마다 1번이며, 두 번째는 403 &#x60;preview.used&#x60;입니다. 재설치로 값이 바뀔 수 있어 1회 제한은 최선 노력입니다. 언어는 &#x60;Accept-Language&#x60;를 씁니다. 총운 문장은 계정이 없어 순환 기록이 없으므로 &#x60;advice&#x60; 유형을 쓰고, 호칭은 없습니다.
  ///
  /// Parameters:
  /// * [previewRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Preview] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Preview>> createPreview({
    required PreviewRequest previewRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/preview';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'apiKey',
            'name': 'appCheck',
            'keyName': 'X-Firebase-AppCheck',
            'where': 'header',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(previewRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Preview? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Preview, Preview>(rawData, 'Preview', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Preview>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 프로필 첫 등록
  /// 프로필을 처음 등록합니다. 출생 정보는 저장 전에 엔진으로 검증합니다(422 &#x60;birth.invalid&#x60;·&#x60;birth.out_of_range&#x60;). 호칭 경고(&#x60;name.suffix_stripped&#x60;·&#x60;name.suffix_warning&#x60;)는 오류가 아니며 200 응답의 &#x60;warnings&#x60;에 담깁니다. &#x60;currentTimezone&#x60;이나 &#x60;birth.timezone&#x60;이 IANA 이름이 아니면 422 &#x60;timezone.invalid&#x60;, &#x60;birth.place.cityId&#x60;가 도시 목록에 없으면 422 &#x60;city.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [profileInput]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ProfileResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ProfileResponse>> createProfile({
    required ProfileInput profileInput,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/profile';
    final _options = Options(
      method: r'PUT',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(profileInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ProfileResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ProfileResponse, ProfileResponse>(
              rawData,
              'ProfileResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ProfileResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일정 만들기
  ///
  ///
  /// Parameters:
  /// * [scheduleInput]
  /// * [idempotencyKey] - 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Schedule] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Schedule>> createSchedule({
    required ScheduleInput scheduleInput,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/schedules';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        if (idempotencyKey != null) r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(scheduleInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Schedule? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Schedule, Schedule>(
              rawData,
              'Schedule',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Schedule>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 토스 사용자 확인
  /// 토스 미니앱이 SDK로 받은 인증 코드(300초, 한 번)를 보내면 server가 토스에서 사용자를 확인하고 구매자 토큰을 줍니다(D164, 1.18.0에서 더함). 앱 계정과 따로이고 refresh token은 없습니다. 토큰이 만료되거나 이 응답을 잃으면 화면이 인증 코드를 새로 받아 다시 부릅니다. * 코드가 틀렸거나 만료됐거나 이미 썼으면 401 &#x60;toss.code_invalid&#x60;입니다. * 토스가 답하지 않거나 토스 연결을 켜지 않은 환경이면 503 &#x60;service.unavailable&#x60;입니다. * 클라이언트 IP별 요청 한도를 넘으면 429 &#x60;rate_limited&#x60;이고 &#x60;Retry-After&#x60;를 따릅니다.
  ///
  /// Parameters:
  /// * [tossSessionRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [BuyerSession] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<BuyerSession>> createTossContentSession({
    required TossSessionRequest tossSessionRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/toss/session';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(tossSessionRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    BuyerSession? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<BuyerSession, BuyerSession>(
              rawData,
              'BuyerSession',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<BuyerSession>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 리포트 지우기
  /// 부를 이름, 사주 정보, 본문을 바로 지웁니다. 되돌릴 수 없고 티켓도 돌아오지 않습니다(1.18.0에서 더함). 이미 지웠거나 볼 수 없는 리포트면 404 &#x60;report.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [number] - 리포트 번호
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteContentReport({
    required String number,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports/{number}'.replaceAll(
      '{'
      r'number'
      '}',
      number.toString(),
    );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 알림 기기 해제
  /// 기기를 비활성으로 바꿔 알림을 멈춥니다. 알림 설정은 남고, 다시 등록하면 같은 설정으로 활성이 됩니다. app은 로그아웃할 때 부르고, 로그아웃 때 부르지 못했으면 다음 실행 때 먼저 부릅니다(D157 ④). 1.17.0 전 앱은 FCM 토큰이 바뀌어 새 토큰을 등록한 뒤 이전 &#x60;id&#x60;에도 부릅니다. 이미 비활성인 자기 기기도 204입니다. 없는 기기(남의 기기 포함)는 404 &#x60;device.not_found&#x60;입니다. 계정 삭제(&#x60;deleteMe&#x60;)는 그 계정의 기기를 모두 비활성으로 바꾸므로 따로 부르지 않아도 됩니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteDevice({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/devices/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 일기 지우기
  /// 일기를 지웁니다. 지운 일기는 &#x60;restoreDiary&#x60;로 되살릴 수 있습니다. 없거나 이미 지운 일기(남의 일기 포함)는 404 &#x60;diary.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteDiary({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 계정 삭제 요청
  /// 유저 계정을 바로 삭제합니다. 삭제 대기 기간이 없고 되돌릴 수 없습니다. 그 유저 계정의 프로필, 기록(일기·일정·날짜 기록·반응), 인증 계정 연결, 세션을 지웁니다. 구매와 결제 기록은 법정 보관을 위해 지운 유저 계정 앞으로 남고, 반응은 지우기 전에 유저 계정과 끊긴 문장별 집계에 더합니다. 카카오·Apple 제공자 허가는 server가 취소를 시도하며, 실패해도 삭제는 성공입니다. LINE·Google 제공자 허가는 server도 app도 취소하지 않습니다(D95). 같은 인증 계정으로 다시 로그인하면 새 유저 계정이 만들어집니다. 이미 삭제된 유저 계정의 access token은 401입니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteMe({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me';
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 문장 반응 지우기
  /// 남긴 반응을 지웁니다. 그날 그 슬롯에 반응할 선택 기록이 없거나 반응할 수 없는 슬롯이면 404 &#x60;reaction.not_found&#x60;입니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [date]
  /// * [slot] - writing 슬롯 id(예 `daily.fortune.head`)
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteReaction({
    required String date,
    required String slot,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/daily/{date}/slots/{slot}/reaction'
        .replaceAll(
          '{'
          r'date'
          '}',
          date.toString(),
        )
        .replaceAll(
          '{'
          r'slot'
          '}',
          slot.toString(),
        );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 일정 지우기
  /// 일정을 지웁니다. 지운 일정은 &#x60;restoreSchedule&#x60;로 되살릴 수 있습니다. 없는 일정(남의 일정 포함)은 404 &#x60;schedule.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> deleteSchedule({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/schedules/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 앱 설정
  /// 플랫폼별 최소 앱 버전, 권장 앱 버전, 법적 문서 주소입니다. &#x60;recommendedVersion&#x60;은 1.16.0에서 더했습니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AppConfig] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AppConfig>> getAppConfig({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/app-config';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AppConfig? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<AppConfig, AppConfig>(
              rawData,
              'AppConfig',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AppConfig>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 시진 확인
  /// 출생 날짜·시각을 받아 시진과 그 벽시계 범위를 돌려줍니다. 입력은 저장하지 않습니다. App Check가 필요하며, IP별 요청 한도(분당 30회)가 있습니다(429 &#x60;rate_limited&#x60;). 출생 시간대와 출생지를 받지 않으므로 &#x60;Asia/Seoul&#x60;과 시간대별 대표 경도(한국 127.5°, D29)로 계산합니다. &#x60;start&#x60;·&#x60;end&#x60;는 그 시간대의 벽시계 시각입니다. 422는 &#x60;request.inconsistent&#x60;(양력인데 &#x60;isLeapMonth&#x60; true), &#x60;date.invalid&#x60;(달력에 없는 날짜, 없는 음력 날짜 포함), &#x60;date.out_of_range&#x60;(D41 범위 밖)입니다.
  ///
  /// Parameters:
  /// * [birthHourRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [BirthHour] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<BirthHour>> getBirthHour({
    required BirthHourRequest birthHourRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/birth-hour';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'apiKey',
            'name': 'appCheck',
            'keyName': 'X-Firebase-AppCheck',
            'where': 'header',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(birthHourRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    BirthHour? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<BirthHour, BirthHour>(
              rawData,
              'BirthHour',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<BirthHour>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 달력
  /// 한 달의 날짜별 일진, 음력, 절기, 길흉 수준을 돌려줍니다. &#x60;year&#x60;·&#x60;month&#x60;가 정수가 아니거나 스키마 범위(1900~2099, 1~12) 밖이면 400 &#x60;request.invalid&#x60;, 스키마 범위 안이지만 D41 지원 범위(양력 1900-01-31 ~ 2099-12-31)를 벗어나면 422 &#x60;date.out_of_range&#x60;입니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.  달력은 한 달 전체가 지원 범위 안인 달만 줍니다. 그래서 첫 달은 1900-02, 마지막 달은 2099-12이고, 1900-01은 1900-01-31이 지원 범위 안이어도 422 &#x60;date.out_of_range&#x60;입니다(#248).  캐시: &#x60;ETag&#x60;는 없습니다. 응답은 출생 정보·언어·&#x60;rulesetVersion&#x60;·문장 시드로 정해지므로 app은 달마다 캐시해도 됩니다. 프로필(출생 정보·언어)이나 &#x60;rulesetVersion&#x60;이 바뀌면 캐시를 버립니다. 문장 개선(시드 갱신)은 다음 무효화 때 반영됩니다.
  ///
  /// Parameters:
  /// * [year]
  /// * [month]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Calendar] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Calendar>> getCalendar({
    required int year,
    required int month,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/calendar/{year}/{month}'
        .replaceAll(
          '{'
          r'year'
          '}',
          year.toString(),
        )
        .replaceAll(
          '{'
          r'month'
          '}',
          month.toString(),
        );
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Calendar? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Calendar, Calendar>(
              rawData,
              'Calendar',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Calendar>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 나의 사주
  /// 원국, 십성, 지장간, 십이운성, 신살, 오행 비중, 신강약, 용신, 대운, 세운을 돌려줍니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Chart] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Chart>> getChart({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/chart';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Chart? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Chart, Chart>(rawData, 'Chart', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Chart>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 리포트 읽기
  /// 리포트 한 편입니다. 본문(&#x60;newYear&#x60;)은 &#x60;status&#x60;가 &#x60;ready&#x60;일 때만 있습니다(1.18.0에서 더함). 만든 리포트는 저장한 그대로이고 다시 계산하지 않습니다. 없거나 이 구매자가 볼 수 없으면 404 &#x60;report.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [number] - 리포트 번호
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentReport] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentReport>> getContentReport({
    required String number,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports/{number}'.replaceAll(
      '{'
      r'number'
      '}',
      number.toString(),
    );
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentReport? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentReport, ContentReport>(
              rawData,
              'ContentReport',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentReport>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 하루 운세
  /// 그날의 데일리(일진, 총운, 가이드 질문, 카드, 태그, 관계)를 돌려줍니다. 세 깊이(surface·explain·evidence)를 한 번에 담습니다. 형식이 틀리거나 달력에 없는 날짜(예 &#x60;2026-02-30&#x60;)는 400 &#x60;request.invalid&#x60;, 형식은 맞지만 D41 지원 범위 밖이면 422 &#x60;date.out_of_range&#x60;입니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [date]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Daily] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Daily>> getDaily({
    required String date,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/daily/{date}'.replaceAll(
      '{'
      r'date'
      '}',
      date.toString(),
    );
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Daily? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Daily, Daily>(rawData, 'Daily', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Daily>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일기 읽기
  /// 일기 한 편을 돌려줍니다. 없거나 지운 일기(남의 일기 포함)는 404 &#x60;diary.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Diary] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Diary>> getDiary({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Diary? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Diary, Diary>(rawData, 'Diary', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Diary>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일기 회고 집계
  /// 나 탭 \&quot;명리일기 회고\&quot;에 쓰는 계정 전체의 일기 집계입니다(#862, 1.9.0에서 더함). 지운 일기는 세지 않습니다. &#x60;entryCount&#x60;는 살아 있는 일기 편수입니다. &#x60;dayKinds&#x60;와 &#x60;topTags&#x60;는 날짜 단위로, 살아 있는 일기가 한 편 이상 있는 날짜를 셉니다. 같은 날 여러 편을 써도 그날은 한 번입니다. 그래서 &#x60;dayKinds&#x60;의 합은 &#x60;entryCount&#x60;보다 작을 수 있습니다. 일기가 없으면 &#x60;entryCount&#x60; 0, &#x60;dayKinds&#x60;의 수는 모두 0, &#x60;topTags&#x60;는 빈 목록입니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [DiaryStats] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<DiaryStats>> getDiaryStats({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diary-stats';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    DiaryStats? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<DiaryStats, DiaryStats>(
              rawData,
              'DiaryStats',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<DiaryStats>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 이용권 상태
  ///
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Entitlements] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Entitlements>> getEntitlements({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/entitlements';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Entitlements? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Entitlements, Entitlements>(
              rawData,
              'Entitlements',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Entitlements>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 용어 이름 사전
  /// enum 값(오행·십성·태그 등)의 언어별 이름 사전입니다. 응답마다 이름을 싣는 대신 한 번 받아 둡니다(&#x60;ETag&#x60;). &#x60;lang&#x60;을 생략했는데 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [lang] - 생략하면 프로필 언어입니다.
  /// * [ifNoneMatch] - 앞 응답의 `ETag`. 같으면 본문 없이 304를 돌려줍니다.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Glossary] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Glossary>> getGlossary({
    Language? lang,
    String? ifNoneMatch,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/glossary';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        if (ifNoneMatch != null) r'If-None-Match': ifNoneMatch,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{if (lang != null) r'lang': lang};

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Glossary? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Glossary, Glossary>(
              rawData,
              'Glossary',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Glossary>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 헬스 체크 (deprecated)
  /// &#x60;checkHealth&#x60;(&#x60;/health&#x60;)와 같은 동작입니다. Cloud Run에 배포한 server에서는 앞단이 이 경로를 가로채 server에 닿지 않으므로 &#x60;checkHealth&#x60;를 씁니다. v1에서는 지우지 않습니다(S93).
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Health] as data
  /// Throws [DioException] if API call or serialization fails
  @Deprecated('This operation has been deprecated')
  Future<Response<Health>> getHealth({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/healthz';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Health? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Health, Health>(rawData, 'Health', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Health>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 내 정보
  /// 유저 계정 id, 동의 필요 여부와 동의할 문서, 프로필 유무, 권한(광고 제거·근거 열람) 상태를 돌려줍니다. 약관 동의 전에도 부를 수 있습니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Me] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Me>> getMe({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Me? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Me, Me>(rawData, 'Me', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Me>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 프로필 읽기
  /// 저장된 프로필을 돌려줍니다. 새 기기·재설치에서 현재 값을 받는 데 씁니다(#141). 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Profile] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Profile>> getProfile({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/profile';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Profile? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Profile, Profile>(rawData, 'Profile', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Profile>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 셀프 테스트 참여 집계 조회
  /// 테스트의 결과별 참여 수와 합계입니다. 서버 메모리 스냅샷이라 DB를 거의 건드리지 않습니다. social 사이트가 같은 출처 rewrite (&#x60;/v1/quizzes/_**&#x60;, web &#x60;firebase.json&#x60;)로 부릅니다. 로그인과 App Check가 없고, 읽기에는 IP 한도가 없습니다. 1.15.0에서 더했습니다. * &#x60;results&#x60;는 허용 목록의 결과 전부이고 목록 순서입니다(0 포함). &#x60;total&#x60;은 그 합입니다. * &#x60;displayThreshold&#x60;는 숫자를 보여 줄 최소 &#x60;total&#x60;입니다. server가 정하는 값이라 바뀔 수 있고, 호출하는 쪽은 상수로 박지 않고 이 값을 읽습니다. * 응답은 &#x60;Cache-Control: public, max-age&#x3D;60&#x60;입니다. * &#x60;quizId&#x60; 형식이 틀리면 400 &#x60;request.invalid&#x60;, 형식이 맞아도 허용 목록에 없으면 404 &#x60;quiz.not_found&#x60;입니다. 집계를 아직 읽지 못했으면 503 &#x60;service.unavailable&#x60;입니다.
  ///
  /// Parameters:
  /// * [quizId] - 셀프 테스트 id. 서버의 허용 목록에 있는 값만 받습니다.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [QuizStats] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<QuizStats>> getQuizStats({
    required String quizId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/quizzes/{quizId}/stats'.replaceAll(
      '{'
      r'quizId'
      '}',
      quizId.toString(),
    );
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    QuizStats? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<QuizStats, QuizStats>(
              rawData,
              'QuizStats',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<QuizStats>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// server 빌드가 다루는 엔진 규칙 버전
  /// 엔진 배포 workflow가 배포 직전에 그 환경의 이 값을 읽고, 배포할 엔진의 &#x60;ruleset_version&#x60;이 더 높으면 배포하지 않습니다(D110). DB와 엔진에 기대지 않아, Cloud SQL이 없는 부하 환경에서도 200입니다. app은 쓰지 않습니다. 1.5.0에서 더했습니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ServerVersion] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ServerVersion>> getServerVersion({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/version';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ServerVersion? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ServerVersion, ServerVersion>(
              rawData,
              'ServerVersion',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ServerVersion>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 로그인 제공자 붙이기
  /// 현재 계정에 로그인 제공자 하나를 붙입니다. 본문은 그 제공자의 로그인 증명과 같습니다. * kakao·line·google: &#x60;idToken&#x60;과 &#x60;nonce&#x60; * apple(iOS): &#x60;idToken&#x60;, &#x60;authorizationCode&#x60;, &#x60;nonce&#x60;. 로그인과 같이 code를 교환해 refresh token을 받아 새 연결에 저장합니다. * apple(Android 웹 흐름): &#x60;exchangeCode&#x60;와 &#x60;nonce&#x60;. &#x60;appleCallback&#x60;이 만든 교환 코드를 &#x60;completeAppleWebLogin&#x60;과 같은 규칙(일회용, 2분, nonce가 틀려도 소진하지 않음)으로 씁니다. 경로의 제공자와 본문 조합이 맞지 않으면 400 &#x60;request.invalid&#x60;입니다(&#x60;LinkIdentityRequest&#x60; 참고).  응답 * 201: 연결이 어디에도 없어 현재 계정에 만들었습니다. * 200: 그 연결이 이미 현재 계정에 있어 바꾸지 않았습니다(apple이면 refresh token만 새 값으로). * 401 &#x60;auth.provider_token_invalid&#x60;·&#x60;auth.exchange_invalid&#x60;: 붙이려는 증명이 틀림. 현재 세션은 유효하니 다시 로그인시키지 않고 붙이기를 다시 시도합니다. * 409 &#x60;auth.provider_taken&#x60;: 현재 계정에 같은 제공자의 다른 사용자 연결이 있습니다. * 409 &#x60;auth.identity_in_use&#x60;: 그 인증 계정이 다른 유저 계정에 연결돼 있습니다. 본문은 일반 &#x60;Problem&#x60;이고 합치기 토큰은 없습니다. 두 유저 계정을 합치려면 app이 그 인증 계정으로 &#x60;previewMerge&#x60;를 부릅니다.  409가 나면 새로 받은 Apple 승인은 저장하지 않고 버립니다. 취소(revoke)하지도 않습니다. Apple revoke는 그 사용자의 앱 승인 전체를 끊어 다른 계정에 저장된 연결까지 무효로 만들기 때문입니다.
  ///
  /// Parameters:
  /// * [provider]
  /// * [linkIdentityRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [IdentityList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<IdentityList>> linkIdentity({
    required LoginProvider provider,
    required LinkIdentityRequest linkIdentityRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/identities/{provider}'.replaceAll(
      '{'
      r'provider'
      '}',
      provider.toString(),
    );
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(linkIdentityRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    IdentityList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<IdentityList, IdentityList>(
              rawData,
              'IdentityList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<IdentityList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 도시 검색
  /// 출생지 도시를 이름으로 찾습니다(&#x60;ETag&#x60;). 언어는 &#x60;lang&#x60;, 생략하면 &#x60;Accept-Language&#x60;입니다. &#x60;q&#x60;는 한국어·영어·일본어 이름 중 하나의 앞부분과 같은 도시를 찾습니다(대소문자 무시). 요청 언어 이름이 앞부분과 같은 도시가 먼저, 그다음은 요청 언어 이름 순입니다. &#x60;limit&#x60;개까지 돌려줍니다. &#x60;If-None-Match&#x60;가 현재 &#x60;ETag&#x60;와 같으면 304를 돌려줍니다.
  ///
  /// Parameters:
  /// * [q]
  /// * [lang]
  /// * [limit]
  /// * [ifNoneMatch] - 앞 응답의 `ETag`. 같으면 본문 없이 304를 돌려줍니다.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [CityList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<CityList>> listCities({
    required String q,
    Language? lang,
    int? limit = 20,
    String? ifNoneMatch,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/cities';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        if (ifNoneMatch != null) r'If-None-Match': ifNoneMatch,
        ...?headers,
      },
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      r'q': q,
      if (lang != null) r'lang': lang,
      if (limit != null) r'limit': limit,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    CityList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<CityList, CityList>(
              rawData,
              'CityList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<CityList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 리포트 목록
  /// 구매자가 볼 수 있는 리포트입니다. 나중에 만든 것이 앞입니다. 지웠거나 보관 기한이 지난 리포트는 없습니다(1.18.0에서 더함). 사주 정보와 부를 이름이 있어, 화면이 결제 전에 같은 사주로 산 리포트를 찾을 수 있습니다. 본문은 &#x60;getContentReport&#x60;로 받습니다. 환불은 이 목록을 열 때 확인합니다. 환불된 리포트는 &#x60;status&#x60;가 &#x60;refunded&#x60;이고 사주 정보는 30일 뒤 지워지며, 그때 목록에서도 빠집니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentReportList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentReportList>> listContentReports({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentReportList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentReportList, ContentReportList>(
              rawData,
              'ContentReportList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentReportList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 쓰지 않은 티켓 목록
  /// 구매자가 아직 쓰지 않은 티켓입니다. 먼저 산 것이 앞입니다. 쓴 티켓과 환불로 거둔 티켓은 없습니다(1.18.0에서 더함).
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentTicketList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentTicketList>> listContentTickets({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/tickets';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentTicketList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentTicketList, ContentTicketList>(
              rawData,
              'ContentTicketList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentTicketList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일기 목록
  /// 날짜 범위와 태그로 일기를 찾습니다. 날짜 내림차순이고, 같은 날짜 안에서는 작성 순(&#x60;createdAt&#x60; 오름차순)입니다. &#x60;limit&#x60;은 일기 편수라 한 날짜의 일기가 두 쪽에 나뉠 수 있습니다. 날짜 하나의 일기는 &#x60;from&#x60;과 &#x60;to&#x60;에 같은 날짜를 넣어 받습니다. 합친 유저 계정은 한 날짜에 10편을 넘을 수 있으니(D83 ④) 날짜 하나를 받을 때도 &#x60;nextCursor&#x60;를 따라갑니다. &#x60;from&#x60;이 &#x60;to&#x60;보다 늦으면 빈 목록입니다.
  ///
  /// Parameters:
  /// * [from]
  /// * [to]
  /// * [tag] - 태그 키. 그 태그가 붙은 일기만 돌려줍니다.
  /// * [cursor] - 앞 응답의 `nextCursor`
  /// * [limit]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [DiaryList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<DiaryList>> listDiaries({
    String? from,
    String? to,
    String? tag,
    String? cursor,
    int? limit = 30,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (from != null) r'from': from,
      if (to != null) r'to': to,
      if (tag != null) r'tag': tag,
      if (cursor != null) r'cursor': cursor,
      if (limit != null) r'limit': limit,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    DiaryList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<DiaryList, DiaryList>(
              rawData,
              'DiaryList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<DiaryList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 연결된 로그인 제공자 목록
  /// 현재 계정에 붙은 로그인 제공자를 붙인 순서로 돌려줍니다. 제공자 사용자 id(&#x60;subject&#x60;)는 내보내지 않습니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [IdentityList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<IdentityList>> listIdentities({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/identities';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    IdentityList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<IdentityList, IdentityList>(
              rawData,
              'IdentityList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<IdentityList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 구매 목록
  /// 이 유저 계정의 구매 장부를 최근 구매 먼저 돌려줍니다. 상품 이름은 app이 &#x60;productId&#x60;로 자기 문구나 스토어 이름에서 찾습니다. 기간 상품이면 &#x60;period&#x60;에 이 유저 계정의 사용 구간이 있습니다. 합친 구매는 현재 유저 계정의 구간만 담습니다. 산 유저 계정과 합치기 출처는 주지 않습니다. production이 아닌 구매는 &#x60;BILLING_PRODUCTION_ONLY&#x60;가 꺼진 환경에서만 보입니다. 페이지 나누기는 필요해지면 선택 필드로 더하고, 그 뒤에도 그 필드 없이 부르면 전부 돌려줍니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PurchaseList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PurchaseList>> listPurchases({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/purchases';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PurchaseList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<PurchaseList, PurchaseList>(
              rawData,
              'PurchaseList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PurchaseList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일정 목록
  /// &#x60;from&#x60;부터 &#x60;to&#x60;까지(둘 다 포함) 일정을 돌려줍니다. 범위는 62일 이내이고, 넘으면 422 &#x60;range.too_long&#x60;입니다. &#x60;from&#x60;이 &#x60;to&#x60;보다 늦으면 400 &#x60;request.invalid&#x60;(field &#x60;from&#x60;), 62일을 넘으면 field는 &#x60;to&#x60;입니다. 정렬은 날짜, 같은 날이면 종일 일정 먼저, 그다음 시각, 만든 시각 순입니다.
  ///
  /// Parameters:
  /// * [from]
  /// * [to]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ScheduleList] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ScheduleList>> listSchedules({
    required String from,
    required String to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/schedules';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{r'from': from, r'to': to};

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ScheduleList? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ScheduleList, ScheduleList>(
              rawData,
              'ScheduleList',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ScheduleList>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Apple 로그인
  /// Apple &#x60;identity_token&#x60;(&#x60;idToken&#x60;), &#x60;authorization_code&#x60;, nonce 원문을 검증하고 자체 토큰을 발급합니다. iOS 전용입니다. Android는 &#x60;appleCallback&#x60;과 &#x60;completeAppleWebLogin&#x60;을 씁니다. 클라이언트 IP별 분당 60회를 넘으면 429 &#x60;rate_limited&#x60;입니다.
  ///
  /// Parameters:
  /// * [appleLoginRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LoginResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LoginResponse>> loginApple({
    required AppleLoginRequest appleLoginRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/apple';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(appleLoginRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LoginResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LoginResponse, LoginResponse>(
              rawData,
              'LoginResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LoginResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Google 로그인
  /// Google OIDC &#x60;id_token&#x60;과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 흐름은 &#x60;loginKakao&#x60;와 같습니다. 처음 보는 인증 계정이면 유저 계정을 새로 만듭니다. 삭제한 유저 계정의 인증 계정은 남지 않으므로 같은 인증 계정으로 다시 로그인하면 새 유저 계정입니다. 클라이언트 IP별 분당 60회를 넘으면 429 &#x60;rate_limited&#x60;입니다.
  ///
  /// Parameters:
  /// * [googleLoginRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LoginResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LoginResponse>> loginGoogle({
    required GoogleLoginRequest googleLoginRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/google';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(googleLoginRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LoginResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LoginResponse, LoginResponse>(
              rawData,
              'LoginResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LoginResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 카카오 로그인
  /// 카카오 OIDC &#x60;id_token&#x60;과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 처음 보는 계정이면 새로 만듭니다. 클라이언트 IP별 분당 60회를 넘으면 429 &#x60;rate_limited&#x60;입니다.
  ///
  /// Parameters:
  /// * [kakaoLoginRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LoginResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LoginResponse>> loginKakao({
    required KakaoLoginRequest kakaoLoginRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/kakao';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(kakaoLoginRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LoginResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LoginResponse, LoginResponse>(
              rawData,
              'LoginResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LoginResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// LINE 로그인
  /// LINE OIDC &#x60;id_token&#x60;과 nonce 원문을 검증하고 자체 토큰을 발급합니다. 흐름은 &#x60;loginKakao&#x60;와 같습니다. 처음 보는 인증 계정이면 유저 계정을 새로 만듭니다. 삭제한 유저 계정의 인증 계정은 남지 않으므로 같은 인증 계정으로 다시 로그인하면 새 유저 계정입니다. 클라이언트 IP별 분당 60회를 넘으면 429 &#x60;rate_limited&#x60;입니다.
  ///
  /// Parameters:
  /// * [lineLoginRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LoginResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LoginResponse>> loginLine({
    required LineLoginRequest lineLoginRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/line';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(lineLoginRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LoginResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<LoginResponse, LoginResponse>(
              rawData,
              'LoginResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LoginResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 로그아웃
  /// 보낸 refresh token의 family를 폐기합니다. 모르는 refresh token이나 다른 계정의 refresh token이면 아무것도 하지 않고 204입니다. 폐기한 로그인 세션이 등록한 알림 기기는 비활성으로 바뀌어 알림이 멈춥니다(D157 ④). 고른 알림 설정은 기기에 남습니다. &#x60;deleteDevice&#x60;를 먼저 부르지 않아도 되고, 옛 앱처럼 부르면 그 기기가 먼저 비활성으로 바뀝니다.
  ///
  /// Parameters:
  /// * [refreshRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> logout({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/logout';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(refreshRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 계정 합치기
  /// &#x60;previewMerge&#x60;가 준 합치기 토큰으로 다른 유저 계정(B)을 현재 유저 계정(A)에 합칩니다. 남는 유저 계정은 언제나 A입니다. B의 일기(지운 일기 포함, 하루 10편 상한은 검사하지 않음)·일정·날짜 기록·오늘 문장 선택 기록·반응과 구매를 A로 옮기고, B는 삭제합니다(&#x60;deleteMe&#x60;와 같이 즉시, 되돌릴 수 없음). &#x60;profile&#x60;은 합친 뒤 쓸 프로필(사주 정보·호칭)입니다. &#x60;current&#x60;는 A의 것을 그대로 두고, &#x60;other&#x60;는 B의 것으로 A의 프로필을 바꿉니다. 같은 날짜에 양쪽 모두 날짜 기록(태그·가이드 질문)이 있으면 고른 프로필 쪽을 남기고, 다른 쪽 일기는 모두 남긴 날짜 기록 아래로 옮깁니다. 일기는 지우지 않습니다. 고른 쪽 프로필이 없으면(&#x60;status&#x60;가 &#x60;none&#x60;) 합친 뒤 A는 프로필이 없습니다. 인증 계정 연결, 세션, 약관 동의는 옮기지 않습니다. B의 인증 계정 연결은 B와 함께 사라지고 A의 세션은 그대로입니다. B의 카카오·Apple 제공자 허가는 server가 취소를 시도합니다. B의 LINE·Google 제공자 허가는 증명에 쓴 것을 포함해 server도 app도 취소하지 않습니다(D95).  응답은 A의 &#x60;Me&#x60;입니다. 새 세션을 주지 않으므로 app은 토큰을 바꾸지 않고, 합친 유저 계정 기준으로 캐시·초안을 지운 뒤 &#x60;getMe&#x60;부터 다시 읽습니다. &#x60;Idempotency-Key&#x60;를 받습니다. 같은 키로 다시 보내면 24시간 동안 처음 응답을 돌려줍니다. 같은 키의 요청이 처리 중이면 409 &#x60;idempotency.in_progress&#x60;이고, 잠시 뒤 같은 키로 다시 보냅니다. 합치기가 끝난 토큰을 같은 유저 계정이 24시간 안에 다시 보내면, 키 없이 보내거나 다른 키로 보내도 다시 합치지 않고 200 &#x60;Me&#x60;입니다(1.1.0). 이때 &#x60;profile&#x60;이 처음과 달라도 처음 합친 결과를 그대로 둡니다. 같은 키에 본문(&#x60;profile&#x60;)이 다르면 422 &#x60;idempotency.mismatch&#x60;입니다. 그래서 응답을 받지 못했으면 같은 토큰과 본문으로 다시 보내고, 200이면 합쳐진 것입니다. 토큰이 없거나, 만료됐거나, 이미 썼거나, 현재 유저 계정의 토큰이 아니거나, 확인 시점에 조건이 바뀌었으면(B가 이미 없어짐, 증명한 인증 계정이 B에서 떨어짐) 422 &#x60;merge.token_invalid&#x60;이고 이 경우들은 구분하지 않습니다.
  ///
  /// Parameters:
  /// * [mergeRequest]
  /// * [idempotencyKey] - 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Me] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Me>> mergeAccounts({
    required MergeRequest mergeRequest,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/merge';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        if (idempotencyKey != null) r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(mergeRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Me? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Me, Me>(rawData, 'Me', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Me>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 계정 합치기 요약
  /// 합칠 다른 유저 계정(B)의 로그인 증명을 받아, 현재 유저 계정(A)과 B를 합칠 때 옮겨질 것을 요약하고 합치기 토큰을 발급합니다. 본문은 &#x60;linkIdentity&#x60;의 본문에 &#x60;provider&#x60;를 더한 것이고 검증도 같습니다(&#x60;MergePreviewRequest&#x60; 참고). Apple은 소유 확인에 id_token만 씁니다. Android 웹 흐름의 code 교환으로 받은 refresh token은 저장하지 않습니다.  응답 * 200: 증명한 인증 계정이 B에 연결돼 있습니다. 합치기 토큰(&#x60;mergeToken&#x60;, &#x60;expiresAt&#x60;)과 요약(&#x60;summary&#x60;)을 줍니다. 옮길 기록이 없어도 줍니다.   토큰은 일회용이고 10분 동안 현재 유저 계정(A)의 bearer만 쓸 수 있으며, 증명한 인증 계정을 B에서 떼면 무효가 됩니다. URL에 넣지 않습니다. * 400 &#x60;request.invalid&#x60;: &#x60;provider&#x60;와 본문 조합이 맞지 않음. * 401 &#x60;auth.provider_token_invalid&#x60;·&#x60;auth.exchange_invalid&#x60;: 증명이 틀림. 현재 세션은 유효합니다. * 422 &#x60;merge.same_account&#x60;: 증명한 인증 계정이 현재 유저 계정에 이미 연결돼 있습니다. * 422 &#x60;merge.no_account&#x60;: 증명한 인증 계정이 어느 유저 계정에도 연결돼 있지 않습니다. 이 응답은 인증 계정을 연결하지 않으니 app은 &#x60;linkIdentity&#x60;를 부릅니다.
  ///
  /// Parameters:
  /// * [mergePreviewRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [MergePreview] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<MergePreview>> previewMerge({
    required MergePreviewRequest mergePreviewRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/merge/preview';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(mergePreviewRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    MergePreview? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<MergePreview, MergePreview>(
              rawData,
              'MergePreview',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<MergePreview>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 문장 반응 남기기
  /// 그날 그 슬롯에 보인 문장에 반응을 남깁니다. 같은 요청을 다시 보내도 결과가 같습니다. 그날 그 슬롯에 반응할 선택 기록이 없거나 반응할 수 없는 슬롯이면 404 &#x60;reaction.not_found&#x60;입니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다.
  ///
  /// Parameters:
  /// * [date]
  /// * [slot] - writing 슬롯 id(예 `daily.fortune.head`)
  /// * [reactionInput]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> putReaction({
    required String date,
    required String slot,
    required ReactionInput reactionInput,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/daily/{date}/slots/{slot}/reaction'
        .replaceAll(
          '{'
          r'date'
          '}',
          date.toString(),
        )
        .replaceAll(
          '{'
          r'slot'
          '}',
          slot.toString(),
        );
    final _options = Options(
      method: r'PUT',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(reactionInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 셀프 테스트 참여 기록
  /// WB2 셀프 테스트(social 사이트)의 결과 하나를 참여 집계에 더합니다. app이 부르는 경로가 아니라 social 사이트가 같은 출처 rewrite (&#x60;/v1/quizzes/_**&#x60;, web &#x60;firebase.json&#x60;)로 부릅니다. 로그인과 App Check가 없습니다. 1.15.0에서 더했습니다. * &#x60;quizId&#x60; 형식이 틀리면 400 &#x60;request.invalid&#x60;입니다. 형식이 맞아도 서버의 허용 목록에 없으면 404 &#x60;quiz.not_found&#x60;입니다. * 본문이 없거나 &#x60;resultId&#x60;가 빠지거나 문자열이 아니면 400 &#x60;request.invalid&#x60;, 본문이 깨진 JSON이면 400 &#x60;request.malformed&#x60;입니다.   &#x60;resultId&#x60;가 그 테스트의 결과 목록에 없거나 형식이 틀려도 400 &#x60;request.invalid&#x60;입니다. * 집계기가 조립되지 않았으면 503 &#x60;service.unavailable&#x60;입니다. * 클라이언트 IP별 분당 10회를 넘으면 429 &#x60;rate_limited&#x60;이고 &#x60;Retry-After&#x60;를 따릅니다. 한도는 형식과 허용 목록 검사보다 먼저 셉니다.
  ///
  /// Parameters:
  /// * [quizId] - 셀프 테스트 id. 서버의 허용 목록에 있는 값만 받습니다.
  /// * [quizParticipationRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> recordQuizParticipation({
    required String quizId,
    required QuizParticipationRequest quizParticipationRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/quizzes/{quizId}/participations'.replaceAll(
      '{'
      r'quizId'
      '}',
      quizId.toString(),
    );
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(quizParticipationRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 토큰 갱신
  /// refresh token을 새 토큰 쌍으로 바꿉니다. 이미 쓴 refresh token이 첫 사용 뒤 30초 안에 다시 오고 그 다음 token이 아직 쓰이지 않았으면 응답 유실 재시도로 보고 새 토큰 쌍을 줍니다(앞서 준 토큰은 폐기). 이렇게 대체된 토큰이 다시 오거나 그 밖의 재사용이면 탈취로 보고 family 전체를 폐기합니다(401 &#x60;auth.refresh_reused&#x60;).
  ///
  /// Parameters:
  /// * [refreshRequest]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [TokenPair] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<TokenPair>> refreshToken({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/auth/refresh';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(refreshRequest);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    TokenPair? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<TokenPair, TokenPair>(
              rawData,
              'TokenPair',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<TokenPair>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 알림 기기 등록
  /// 이 설치본을 요청한 계정의 기기로 등록하고 기기와 그 알림 설정(&#x60;notification&#x60;)을 돌려줍니다(D157 ③). app은 실행할 때와 FCM 토큰이 바뀔 때 부릅니다. 프로필과 알림 권한은 요구하지 않습니다. 권한이 없어 토큰이 없어도 &#x60;installationId&#x60;로 먼저 등록합니다. * 기기는 &#x60;installationId&#x60;로 찾습니다. app이 설치본마다 만든 값이라 재설치와 새 기기에서는 새 기기입니다.   &#x60;installationId&#x60;가 없으면(1.17.0 전 앱) FCM 토큰으로 찾고, 그때 &#x60;fcmToken&#x60;은 필수입니다(없으면 400 &#x60;request.invalid&#x60;, field &#x60;/fcmToken&#x60;, code &#x60;required&#x60;).   &#x60;installationId&#x60;를 처음 보내는 설치본은 같은 토큰으로 등록됐던 기기(설치 id 없음)를 이어받아 &#x60;id&#x60;와 알림 설정을 그대로 씁니다. * 처음 보는 기기면 만들고 201입니다. 알림 설정은 &#x60;not_asked&#x60;입니다. * 이미 있는 기기면 같은 &#x60;id&#x60;로 200입니다. 토큰과 platform을 보낸 값으로 바꾸고(&#x60;fcmToken&#x60;을 생략하면 토큰은 그대로), 비활성이었으면 다시 활성으로 바꿉니다.   FCM 토큰은 기기의 속성이라 토큰이 바뀌어도 같은 기기입니다. 그 토큰을 다른 기기가 갖고 있었으면 그 기기에서 토큰을 뗍니다. * 다른 계정의 기기였으면 요청한 계정으로 옮기고 알림 설정을 &#x60;not_asked&#x60;로 되돌립니다(D157 ④). 같은 계정이면 알림 설정을 그대로 둡니다. * 기기는 이 요청을 보낸 로그인 세션에 묶입니다. 그 세션이 로그아웃, 만료, 폐기되면 알림이 멈추고, 다시 로그인해 등록하면 새 세션에 묶입니다. * 한 계정의 활성 기기는 10대까지입니다. 넘으면 가장 오래 등록·갱신하지 않은 기기를 비활성으로 바꿉니다. * 알림을 받을지와 시각은 기기의 알림 설정이 정하고 &#x60;updateDeviceNotification&#x60;으로 고칩니다. 1.17.0 전 앱은 프로필의 &#x60;notification&#x60;으로 고칩니다. * &#x60;Idempotency-Key&#x60;를 보내면 24시간 안의 같은 키에는 처음 응답(201 포함)을 그대로 돌려줍니다. 키 없이 다시 보내면 위 규칙대로 200입니다.
  ///
  /// Parameters:
  /// * [deviceInput]
  /// * [idempotencyKey] - 같은 키로 다시 보내면 24시간 동안 같은 응답을 돌려줍니다(IETF draft-ietf-httpapi-idempotency-key-header).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Device] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Device>> registerDevice({
    required DeviceInput deviceInput,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/devices';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        if (idempotencyKey != null) r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(deviceInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Device? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Device, Device>(rawData, 'Device', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Device>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 지운 일기 되살리기
  /// 지운 일기를 되살립니다. 이미 살아 있는 일기면 그대로 200입니다. 내용을 비운 일기와 없는 일기(남의 일기 포함)는 404 &#x60;diary.not_found&#x60;, 그 날짜에 살아 있는 일기가 이미 10편이면 422 &#x60;diary.day_full&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Diary] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Diary>> restoreDiary({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries/{id}/restore'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Diary? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Diary, Diary>(rawData, 'Diary', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Diary>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 구매 복원
  /// 이 유저 계정의 RevenueCat 구매 목록으로 구매 장부를 다시 맞추고 광고 제거권을 처음부터 다시 계산합니다. 환불된 구매는 빼고 계산합니다. 장부에 없는 구매는 이 유저 계정의 것으로 적습니다. 다른 유저 계정이 주인인 구매는 주인을 바꾸거나 가져오지 않습니다(환불 사실만 장부에 맞춥니다). 장부에 있는데 이 유저 계정의 RevenueCat 목록에 없는 구매는 취소하지 않습니다. app은 RevenueCat &#x60;Purchases.logIn&#x60;에 &#x60;Me.accountId&#x60; 문자열(소문자 표준 UUID 표기)을 그대로 넘깁니다. 다른 표기면 server가 구매를 찾지 못합니다. RevenueCat 장애는 503 &#x60;billing.provider_unavailable&#x60;입니다.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Entitlements] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Entitlements>> restorePurchases({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/billing/restore';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Entitlements? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Entitlements, Entitlements>(
              rawData,
              'Entitlements',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Entitlements>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 지운 일정 되살리기
  /// 지운 일정을 되살립니다. 이미 살아 있는 일정이면 그대로 200입니다(같은 요청을 다시 보내도 같은 결과). 없는 일정(남의 일정 포함)은 404 &#x60;schedule.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Schedule] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Schedule>> restoreSchedule({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/schedules/{id}/restore'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Schedule? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Schedule, Schedule>(
              rawData,
              'Schedule',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Schedule>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 실패한 리포트 다시 만들기
  /// &#x60;status&#x60;가 &#x60;failed&#x60;인 리포트를 같은 사주 정보로 다시 만듭니다. 티켓을 더 쓰지 않습니다(1.18.0에서 더함). &#x60;failed&#x60;가 아니면 아무것도 바꾸지 않고 지금 상태를 그대로 돌려줍니다. 없거나 볼 수 없으면 404 &#x60;report.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [number] - 리포트 번호
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ContentReport] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ContentReport>> retryContentReport({
    required String number,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/content/reports/{number}/retry'.replaceAll(
      '{'
      r'number'
      '}',
      number.toString(),
    );
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'buyerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ContentReport? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ContentReport, ContentReport>(
              rawData,
              'ContentReport',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ContentReport>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// RevenueCat webhook
  /// RevenueCat이 부르는 주소입니다. app은 부르지 않습니다. Authorization 헤더는 RevenueCat에 설정한 값과 같은지 핸들러가 검증합니다(다르면 401 &#x60;auth.token_invalid&#x60;). 그래서 security와 parameter로 적지 않습니다. webhook은 신호로만 씁니다. 이벤트에서 계정을 찾아 RevenueCat 구매 목록으로 이용권을 다시 계산하며, 같은 &#x60;event.id&#x60;는 한 번만 처리합니다. 이벤트에서 계정 id를 찾지 못하거나 모르는 계정이면 기록만 하고 200입니다(재시도를 막음). &#x60;type&#x60;이 &#x60;TEST&#x60;인 이벤트도 기록만 하고 200입니다. 저장·동기화에 실패하면 500을 돌려주고 RevenueCat의 재전송에 맡깁니다.
  ///
  /// Parameters:
  /// * [body]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> revenuecatWebhook({
    required Object body,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/webhooks/revenuecat';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{'secure': <Map<String, String>>[], ...?extra},
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(body);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 로그인 제공자 떼기
  /// 현재 계정에서 로그인 제공자 연결을 지웁니다. 떼면 그 제공자로는 이 계정에 들어오지 못합니다. 마지막 연결이면 409 &#x60;auth.last_identity&#x60;, 현재 계정에 그 제공자 연결이 없으면 404 &#x60;auth.identity_not_found&#x60;입니다. 카카오·Apple 제공자 허가는 server가 취소를 시도하며, 실패해도 떼기는 성공입니다. LINE·Google 제공자 허가는 server도 app도 취소하지 않습니다(D95).
  ///
  /// Parameters:
  /// * [provider]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future]
  /// Throws [DioException] if API call or serialization fails
  Future<Response<void>> unlinkIdentity({
    required LoginProvider provider,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/identities/{provider}'.replaceAll(
      '{'
      r'provider'
      '}',
      provider.toString(),
    );
    final _options = Options(
      method: r'DELETE',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    return _response;
  }

  /// 기기 알림 고치기
  /// 이 기기의 아침 알림 설정을 통째로 바꾸고 기기를 돌려줍니다(D157 ③). 같은 계정의 다른 기기 설정은 바뀌지 않습니다. * 시각은 계정의 현재 시간대(프로필 &#x60;currentTimezone&#x60;) 기준입니다. * 자기 기기면 비활성이어도 바꿉니다. 없는 기기(남의 기기 포함)는 404 &#x60;device.not_found&#x60;입니다. * &#x60;status&#x60;와 &#x60;time&#x60;의 짝이 어긋나면 422 &#x60;request.inconsistent&#x60;입니다(프로필 &#x60;notification&#x60;과 같은 규칙). * 알림은 기기 알림이 &#x60;enabled&#x60;이고, 그 기기가 활성이며 등록한 로그인 세션이 살아 있고, 계정이 정상(삭제 진행 아님, 프로필 있음, 남은 필수 동의 없음)일 때만 보냅니다(D157 ④).
  ///
  /// Parameters:
  /// * [id]
  /// * [notificationSetting]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Device] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Device>> updateDeviceNotification({
    required String id,
    required NotificationSetting notificationSetting,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/devices/{id}/notification'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'PUT',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(notificationSetting);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Device? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Device, Device>(rawData, 'Device', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Device>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일기 고치기
  /// 일기 본문을 바꿉니다(전체 교체, 멱등). 날짜 기록(태그·&#x60;rulesetVersion&#x60;·가이드 질문)은 처음 쓸 때 기록한 값 그대로입니다. 엔진을 부르지 않습니다. 없거나 지운 일기(남의 일기 포함)는 404 &#x60;diary.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [diaryBodyInput]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Diary] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Diary>> updateDiary({
    required String id,
    required DiaryBodyInput diaryBodyInput,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/diaries/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'PUT',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(diaryBodyInput);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Diary? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Diary, Diary>(rawData, 'Diary', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Diary>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 프로필 수정
  /// 보낸 필드만 바꿉니다(JSON Merge Patch). &#x60;birth&#x60;와 &#x60;notification&#x60;은 통째로 바꿉니다. 기기 시간대가 바뀌면 app이 &#x60;currentTimezone&#x60;을 보내 알립니다. 프로필이 없으면 409 &#x60;profile.required&#x60;입니다. &#x60;currentTimezone&#x60;이나 &#x60;birth.timezone&#x60;이 IANA 이름이 아니면 422 &#x60;timezone.invalid&#x60;, &#x60;birth.place.cityId&#x60;가 도시 목록에 없으면 422 &#x60;city.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [profilePatch]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [ProfileResponse] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<ProfileResponse>> updateProfile({
    required ProfilePatch profilePatch,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/me/profile';
    final _options = Options(
      method: r'PATCH',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/merge-patch+json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(profilePatch);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    ProfileResponse? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<ProfileResponse, ProfileResponse>(
              rawData,
              'ProfileResponse',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<ProfileResponse>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// 일정 수정
  /// 보낸 필드만 바꿉니다(JSON Merge Patch). &#x60;allDay&#x60;를 true로 바꾸면 &#x60;time&#x60;이 지워집니다. 짝 위반(&#x60;allDay&#x60;·&#x60;time&#x60;)은 422 &#x60;request.inconsistent&#x60;입니다(&#x60;SchedulePatch&#x60; 참고). &#x60;memo&#x60;는 빈 문자열을 보내 지웁니다. 없는 일정(남의 일정 포함)은 404 &#x60;schedule.not_found&#x60;입니다.
  ///
  /// Parameters:
  /// * [id]
  /// * [schedulePatch]
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [Schedule] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<Schedule>> updateSchedule({
    required String id,
    required SchedulePatch schedulePatch,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/schedules/{id}'.replaceAll(
      '{'
      r'id'
      '}',
      id.toString(),
    );
    final _options = Options(
      method: r'PATCH',
      headers: <String, dynamic>{...?headers},
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {'type': 'http', 'scheme': 'bearer', 'name': 'bearerAuth'},
        ],
        ...?extra,
      },
      contentType: 'application/merge-patch+json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
      _bodyData = jsonEncode(schedulePatch);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _options.compose(_dio.options, _path),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    Schedule? _responseData;

    try {
      final rawData = _response.data;
      _responseData = rawData == null
          ? null
          : deserialize<Schedule, Schedule>(
              rawData,
              'Schedule',
              growable: true,
            );
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<Schedule>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }
}
