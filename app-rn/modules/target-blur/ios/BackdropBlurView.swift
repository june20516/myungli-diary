import ExpoModulesCore
import UIKit

/// 뒤에 있는 화면을 표준편차 `sigma`로 흐립니다.
///
/// OS 흐림(`UIVisualEffectView`)은 반경을 고를 수 없고 색과 채도를 함께 바꿉니다. 그래서 흐림 필터만 남겨 반경을
/// 바꾸고, 색을 얹는 층은 숨깁니다. OS가 이 구조를 바꾸면 아무것도 고치지 않아 보통의 OS 흐림으로 보입니다.
class BackdropBlurView: ExpoView {
  private let effectView = UIVisualEffectView(effect: UIBlurEffect(style: .regular))
  private var sigma: Double = 0

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    addSubview(effectView)
  }

  func setSigma(_ sigma: Double) {
    self.sigma = sigma
    setNeedsLayout()
  }

  private var sigmaToDraw: Double { drawnSigma(sigma, scale: traitCollection.displayScale) }

  override func layoutSubviews() {
    super.layoutSubviews()
    // OS 흐림은 자기 틀 안만 봅니다. 가장자리에도 바깥의 색이 섞이도록 흐림이 닿는 만큼 넓히고 틀에서 자릅니다.
    let reach = -3 * sigmaToDraw
    effectView.frame = bounds.insetBy(dx: reach, dy: reach)
    effectView.layoutIfNeeded()
    keepOnlyBlur()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    keepOnlyBlur()
  }

  // 밝기나 대비 설정이 바뀌면 OS가 필터와 색 층을 다시 만듭니다.
  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    DispatchQueue.main.async { [weak self] in self?.keepOnlyBlur() }
  }

  private func keepOnlyBlur() {
    let parts = effectView.subviews.filter { $0 !== effectView.contentView }
    let blurred = parts.lazy.compactMap { part in (part.layer.filters?.first(where: self.isBlur) as? NSObject).map { (part, $0) } }
    guard let (blurPart, blur) = blurred.first else { return }
    blur.setValue(sigmaToDraw, forKey: "inputRadius")
    blurPart.layer.filters = [blur]
    for part in parts where part !== blurPart { part.isHidden = true }
  }

  private func isBlur(_ filter: Any) -> Bool {
    guard let filter = filter as? NSObject, filter.responds(to: Selector(("name"))) else { return false }
    return filter.value(forKey: "name") as? String == "gaussianBlur"
  }
}
