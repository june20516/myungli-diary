import ExpoModulesCore
import SwiftUI

/// 자식을 SwiftUI의 `.blur`로 흐립니다. UIKit에는 뷰 자신을 흐리는 공개 API가 없습니다.
class TargetBlurView: ExpoView {
  private let content = UIView()
  private let model = BlurModel()
  private let host: UIHostingController<BlurredContent>

  required init(appContext: AppContext? = nil) {
    host = UIHostingController(rootView: BlurredContent(content: content, model: model))
    super.init(appContext: appContext)
    // 안전 영역만큼 내용이 밀리지 않게 합니다.
    host.safeAreaRegions = []
    host.view.backgroundColor = .clear
    addSubview(host.view)
  }

  func setSigma(_ sigma: Double) {
    model.sigma = sigma
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
    content.frame = bounds
  }

  override func mountChildComponentView(_ childComponentView: UIView, index: Int) {
    content.insertSubview(childComponentView, at: index)
  }

  override func unmountChildComponentView(_ childComponentView: UIView, index: Int) {
    childComponentView.removeFromSuperview()
  }
}

private class BlurModel: ObservableObject {
  @Published var sigma: Double = 0
}

private struct BlurredContent: View {
  let content: UIView
  @ObservedObject var model: BlurModel
  @Environment(\.displayScale) private var displayScale

  var body: some View {
    HostedView(view: content).blur(radius: drawnSigma(model.sigma, scale: displayScale))
  }
}

private struct HostedView: UIViewRepresentable {
  let view: UIView

  func makeUIView(context: Context) -> UIView { view }
  func updateUIView(_ uiView: UIView, context: Context) {}
}
