package app.myungli.targetblur

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class TargetBlurModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TargetBlur")

    View(TargetBlurView::class) {
      Prop("sigma") { view: TargetBlurView, sigma: Float -> view.setSigma(sigma) }
    }

    View(BackdropSourceView::class) {
      Name("BackdropSource")
    }

    View(BackdropBlurView::class) {
      Name("BackdropBlur")
      Prop("sigma") { view: BackdropBlurView, sigma: Float -> view.setSigma(sigma) }
    }
  }
}
