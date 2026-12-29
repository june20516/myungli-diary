package app.myungli.flutterdata

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/** SQLite가 DB 옆에 두는 파일들. 앱이 쓰다가 꺼졌으면 본 파일만으로는 온전하지 않습니다. */
private val FILE_SUFFIXES = listOf("", "-journal", "-wal", "-shm")

/** Flutter 앱의 DB(drift)와 보안값을 읽습니다. */
class FlutterDataModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FlutterData")

    AsyncFunction("databaseModifiedAt") { name: String ->
      val files = databaseFiles(name)
      if (files.first().exists()) files.maxOf { it.lastModified() }.toDouble() else null
    }

    AsyncFunction("copyDatabase") { name: String ->
      deleteCopies(name)
      val copies = copyFiles(name)
      databaseFiles(name).zip(copies).filter { (file, _) -> file.exists() }
        .forEach { (file, copy) -> file.copyTo(copy) }
      copies.first().path
    }

    AsyncFunction("deleteDatabaseCopy") { name: String -> deleteCopies(name) }

    AsyncFunction("readSecureValue") { key: String -> readFlutterSecureValue(context, key) }
  }

  /** Flutter의 문서 폴더(`getApplicationDocumentsDirectory`)입니다. 없는 파일도 들어 있습니다. */
  private fun databaseFiles(name: String) = filesIn("${context.applicationInfo.dataDir}/app_flutter", name)

  private fun copyFiles(name: String) = filesIn("${context.cacheDir}", name)

  private fun filesIn(directory: String, name: String) =
    FILE_SUFFIXES.map { File(directory, "$name.sqlite$it") }

  private fun deleteCopies(name: String) {
    copyFiles(name).forEach { it.delete() }
  }
}
