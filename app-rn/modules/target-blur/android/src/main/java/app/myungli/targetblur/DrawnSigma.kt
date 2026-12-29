package app.myungli.targetblur

/**
 * 화면에 그릴 표준편차(px). Flutter의 렌더러(Impeller의 `ScaleSigma`)처럼 픽셀로 큰 흐림일수록 조금 줄입니다.
 * 디자인 값 `sigma`는 그 렌더러로 보고 정했습니다. `density`는 화면의 배율입니다.
 */
internal fun drawnSigmaPx(sigma: Float, density: Float): Float {
  val pixels = (sigma * density).coerceIn(0f, 500f)
  return pixels * (1 - 0.0034f * pixels + 0.0000034f * pixels * pixels)
}
