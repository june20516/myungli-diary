import CoreGraphics

/// 화면에 그릴 표준편차. Flutter의 렌더러(Impeller의 `ScaleSigma`)처럼 픽셀로 큰 흐림일수록 조금 줄입니다.
/// 디자인 값 `sigma`는 그 렌더러로 보고 정했습니다. `scale`은 화면의 배율입니다.
func drawnSigma(_ sigma: Double, scale: CGFloat) -> Double {
  let pixels = min(max(0, sigma) * scale, 500)
  return pixels * (1 - 0.0034 * pixels + 0.0000034 * pixels * pixels) / scale
}
