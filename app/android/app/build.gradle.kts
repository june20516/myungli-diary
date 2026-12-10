import groovy.json.JsonSlurper
import java.util.Base64
import java.util.Properties
import java.util.UUID

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// 로그인 제공자 공개 식별자(결정 A81). Dart(--dart-define-from-file)와 같은 파일을 읽습니다.
// 값이 비면 어떤 링크와도 맞지 않는 자리 값을 넣어 manifest가 늘 유효하게 합니다.
@Suppress("UNCHECKED_CAST")
val authConfig = JsonSlurper().parse(file("../../config/auth.json")) as Map<String, String>

fun authValue(key: String): String = authConfig[key]?.trim().orEmpty()

// 환경 파일(config/env/<env>.json, 결정 A97)의 값. Flutter가 --dart-define-from-file 값을
// -Pdart-defines(항목마다 "키=값"의 base64, 쉼표로 이음)로 넘깁니다. 넘기지 않았으면 빈 값입니다.
val dartDefines: Map<String, String> =
    (findProperty("dart-defines") as String?).orEmpty()
        .split(',')
        .filter { it.isNotBlank() }
        .map { String(Base64.getDecoder().decode(it), Charsets.UTF_8) }
        .filter { '=' in it }
        .associate { it.substringBefore('=') to it.substringAfter('=') }

fun envValue(key: String): String = dartDefines[key]?.trim().orEmpty()

// release 업로드 키(결정 A94). 저장소 밖 보관 폴더(D98, docs/local-values.md K1)에서 읽습니다.
// 파일이 없으면 release 빌드는 실패합니다(app-Q1-9). debug 키로 서명한 release가 debug 지문을
// 등록한 환경의 App Link를 받지 않게 하려는 것이고, debug 빌드에는 영향이 없습니다.
val localValuesDir =
    System.getenv("MYUNGLI_LOCAL_DIR")?.takeIf { it.isNotBlank() }
        ?: "${System.getProperty("user.home")}/.config/myungli"
val uploadKeyFile = file("$localValuesDir/app/shared/key.properties")
val uploadKey: Properties? =
    if (uploadKeyFile.isFile) {
        Properties().apply { uploadKeyFile.inputStream().use { load(it) } }
    } else {
        null
    }

fun uploadKeyValue(name: String): String =
    uploadKey?.getProperty(name)?.takeIf { it.isNotBlank() }
        ?: throw GradleException("$uploadKeyFile 에 $name 값이 없습니다(README \"staging 빌드\").")

android {
    namespace = "app.myungli.diary"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        // flutter_local_notifications(아침 알림 채널)가 요구합니다.
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "app.myungli.diary"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
        // Patrol E2E: instrumentation 실행기와 테스트마다 앱 데이터 초기화
        testInstrumentationRunner = "pl.leancode.patrol.PatrolJUnitRunner"
        testInstrumentationRunnerArguments["clearPackageData"] = "true"
        val kakaoKey = authValue("KAKAO_NATIVE_APP_KEY")
        manifestPlaceholders["kakaoScheme"] =
            if (kakaoKey.isEmpty()) "kakao-unconfigured" else "kakao$kakaoKey"
        manifestPlaceholders["appLinkHost"] =
            envValue("APP_LINK_HOST").ifEmpty { "unconfigured.invalid" }
    }

    testOptions {
        execution = "ANDROIDX_TEST_ORCHESTRATOR"
    }

    signingConfigs {
        if (uploadKey != null) {
            create("upload") {
                storeFile = uploadKeyFile.parentFile.resolve(uploadKeyValue("storeFile"))
                storePassword = uploadKeyValue("storePassword")
                keyAlias = uploadKeyValue("keyAlias")
                keyPassword = uploadKeyValue("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("upload")
        }
    }
}

// 설정 단계가 아니라 release 산출물을 만드는 작업이 실제로 불릴 때만 멈춥니다(debug 빌드, 분석은 그대로).
gradle.taskGraph.whenReady {
    val buildsRelease =
        allTasks.any { task ->
            task.project == project &&
                (task.name == "assembleRelease" || task.name == "bundleRelease")
        }
    if (uploadKey == null && buildsRelease) {
        throw GradleException(
            "업로드 키가 없어 release를 만들지 않습니다: $uploadKeyFile (README \"staging 빌드\", app-Q1-9)",
        )
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

// LINE SDK 5.11이 끌어오는 kotlin-android-extensions-runtime 1.7.20의 kotlinx.android.parcel은
// RevenueCat이 끌어오는 kotlin-parcelize-runtime 2.x에 함께 들어 있어 클래스가 겹칩니다(A98).
// LINE SDK와 그 플러그인은 이 라이브러리의 클래스를 참조하지 않습니다.
configurations.configureEach {
    exclude(group = "org.jetbrains.kotlin", module = "kotlin-android-extensions-runtime")
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
    androidTestUtil("androidx.test:orchestrator:1.5.1")
    // 스플래시를 API 23부터 Android 12 SplashScreen과 같은 모습으로(design 결정 V150).
    implementation("androidx.core:core-splashscreen:1.2.0")

    // SDK가 끌어오는 낡은 라이브러리를 알려진 취약점을 고친 버전으로 올립니다(#1254). SDK를 올려
    // 함께 해소되면 이 줄을 지웁니다(LINE SDK Android 5.13.0까지 Picasso 2.8 그대로).
    constraints {
        // LINE SDK(Picasso 2.8) → OkHttp 3.10.0, CVE-2021-0341(고친 버전 4.9.2, app-Q1-10).
        implementation("com.squareup.okhttp3:okhttp:4.12.0")
        // 광고 SDK(androidx ads-adservices-java) → Guava 31.1, CVE-2020-8908, CVE-2023-2976,
        // CVE-2026-102554(고친 버전 33.7.2, app-Q1-11).
        implementation("com.google.guava:guava:33.8.0-android")
    }
}

// Crashlytics mapping file id(#739, 결정 A105). Android Crashlytics는 이 리소스(build ID)가 없으면
// 시작하지 않고(com.google.firebase.crashlytics.RequireBuildId 기본값), 같은 id로 올린 R8 mapping으로
// 스택을 풉니다. 앱은 google-services 없이 Dart로 Firebase를 초기화하므로(A93) Crashlytics Gradle
// 플러그인 대신 release 빌드마다 새 id를 만들어 넣고, mapping은 tool/upload_crashlytics_symbols.sh가
// Firebase CLI(crashlytics:mappingfile:upload)로 이 파일과 함께 올립니다.
abstract class CrashlyticsMappingIdTask : DefaultTask() {
    @get:OutputDirectory
    abstract val outputDirectory: DirectoryProperty

    @TaskAction
    fun write() {
        val values = outputDirectory.get().dir("values").asFile
        values.mkdirs()
        // 빌드마다 새 값입니다. 같은 id가 다른 mapping을 가리키지 않게 합니다.
        val id = UUID.randomUUID().toString().replace("-", "")
        values.resolve(MAPPING_ID_FILE).writeText(
            """
            |<?xml version="1.0" encoding="utf-8"?>
            |<!-- build.gradle.kts가 release 빌드마다 만듭니다(#739). commit하지 않습니다. -->
            |<resources xmlns:tools="http://schemas.android.com/tools">
            |    <string name="com.google.firebase.crashlytics.mapping_file_id" tools:ignore="UnusedResources" translatable="false">$id</string>
            |</resources>
            |
            """.trimMargin(),
        )
    }

    companion object {
        const val MAPPING_ID_FILE = "crashlytics_mapping_file_id.xml"
    }
}

androidComponents {
    onVariants(selector().withBuildType("release")) { variant ->
        val name = variant.name.replaceFirstChar { it.uppercase() }
        val task =
            tasks.register<CrashlyticsMappingIdTask>("generate${name}CrashlyticsMappingId") {
                outputs.upToDateWhen { false }
            }
        variant.sources.res?.addGeneratedSourceDirectory(task, CrashlyticsMappingIdTask::outputDirectory)
    }
}
