package app.myungli.targetblur

import android.content.Context
import android.graphics.Canvas
import android.graphics.Rect
import android.os.Build
import android.view.ViewGroup
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * 뒤에 있는 `BackdropSourceView`를 흐려서 보여 줍니다. 자기나 조상의 형제 가운데 가장 가까운 것을 씁니다.
 * Android 11 이하는 비트맵으로 흐리므로 `BackdropSourceView` 안에 하드웨어 비트맵(사진)을 둘 수 없습니다.
 */
class BackdropBlurView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private var sigmaPx = 0f
  private var source: BackdropSourceView? = null
  private val bitmapBlur = BitmapBlur()
  private val gpuBlur = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) GpuBlur() else null

  fun setSigma(sigma: Float) {
    sigmaPx = drawnSigmaPx(sigma, resources.displayMetrics.density)
    invalidate()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    source = findSource()?.also { it.addBlur(this) }
  }

  override fun onDetachedFromWindow() {
    source?.removeBlur(this)
    source = null
    super.onDetachedFromWindow()
  }

  override fun dispatchDraw(canvas: Canvas) {
    val behind = source ?: return
    if (sigmaPx == 0f) return
    val (dx, dy) = offsetOf(behind)
    // 화면 밖에는 그린 것이 없습니다. 흐림이 번지는 데까지만, 그 안에서 그립니다.
    val area = Rect(0, 0, width, height).spreadBy(sigmaPx)
    if (!area.intersect(dx, dy, dx + behind.width, dy + behind.height)) return
    val drawBehind = { content: Canvas ->
      content.translate(dx.toFloat(), dy.toFloat())
      behind.drawContentTo(content)
    }
    val saved = canvas.save()
    canvas.clipRect(0, 0, width, height)
    if (gpuBlur != null && canvas.isHardwareAccelerated) {
      gpuBlur.draw(canvas, area, sigmaPx, BlurEdge.MIRROR, drawBehind)
    } else {
      bitmapBlur.draw(canvas, area, sigmaPx, BlurEdge.MIRROR, drawBehind)
    }
    canvas.restoreToCount(saved)
  }

  private fun findSource(): BackdropSourceView? =
    generateSequence(parent as? ViewGroup) { it.parent as? ViewGroup }
      .flatMap { group -> (0 until group.childCount).asSequence().map(group::getChildAt) }
      .filterIsInstance<BackdropSourceView>()
      .firstOrNull()

  /** 이 뷰에서 본 `other`의 왼쪽 위. */
  private fun offsetOf(other: BackdropSourceView): Pair<Int, Int> {
    val mine = IntArray(2).also(::getLocationInWindow)
    val theirs = IntArray(2).also(other::getLocationInWindow)
    return Pair(theirs[0] - mine[0], theirs[1] - mine[1])
  }
}
