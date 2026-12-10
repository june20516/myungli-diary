package app.myungli.diary

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        registerSettingsChannel(flutterEngine)
    }

    /**
     * 기기 설정의 이 앱 알림 설정을 여는 채널(D157 ⑥). Android 8.0(API 26) 이상은 앱 알림
     * 설정, 그 아래는 앱 정보 화면을 엽니다. 이름은 Dart `ChannelNotificationSettingsOpener.channel`과
     * 같습니다.
     */
    private fun registerSettingsChannel(flutterEngine: FlutterEngine) {
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "app.myungli.diary/settings")
            .setMethodCallHandler { call, result ->
                if (call.method != "openNotificationSettings") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                } else {
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                        .setData(Uri.fromParts("package", packageName, null))
                }
                try {
                    startActivity(intent)
                    result.success(null)
                } catch (error: Exception) {
                    result.error("unavailable", error.javaClass.simpleName, null)
                }
            }
    }
}
