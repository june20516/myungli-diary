package app.myungli.textscale

import android.util.TypedValue
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class TextScaleModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TextScale")

    Function("scale") { size: Float ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val metrics = context.resources.displayMetrics
      TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, metrics) / metrics.density
    }
  }
}
