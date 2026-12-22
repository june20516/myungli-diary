import ExpoModulesCore

public class TargetBlurModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TargetBlur")

    View(TargetBlurView.self) {
      Prop("sigma") { (view: TargetBlurView, sigma: Double) in
        view.setSigma(sigma)
      }
    }
  }
}
