package app.myungli.targetblur

import android.content.Context
import android.graphics.Canvas
import android.graphics.Rect
import android.os.Build
import android.view.View
import android.view.ViewParent
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * 자식을 흐립니다. Android 12부터는 GPU로, 그 아래와 그림 파일로 그릴 때는 비트맵으로 흐립니다.
 * 비트맵 방식은 하드웨어 비트맵(사진)을 그릴 수 없으므로 글자와 도형에만 씁니다.
 */
class TargetBlurView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private var sigmaPx = 0f
  private val bitmapBlur = BitmapBlur()
  private val gpuBlur = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) GpuBlur() else null

  init {
    clipChildren = false
    clipToPadding = false
  }

  fun setSigma(sigma: Float) {
    val next = drawnSigmaPx(sigma, resources.displayMetrics.density)
    if (next == sigmaPx) return
    sigmaPx = next
    invalidate()
  }

  // 자식의 크기와 위치는 React Native가 정합니다. LinearLayout이 다시 재거나 놓으면 글의 줄바꿈이 틀어집니다.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  // 투명도를 주면 Android는 뷰 크기의 층에 그려 밖으로 번진 흐림을 자릅니다. RN의 다른 뷰처럼 층을 쓰지 않습니다.
  override fun hasOverlappingRendering(): Boolean = false

  override fun dispatchDraw(canvas: Canvas) {
    if (sigmaPx == 0f || width == 0 || height == 0) {
      super.dispatchDraw(canvas)
      return
    }
    val area = Rect(0, 0, width, height).spreadBy(sigmaPx)
    if (gpuBlur != null && canvas.isHardwareAccelerated) {
      gpuBlur.draw(canvas, area, sigmaPx, BlurEdge.TRANSPARENT) { super.dispatchDraw(it) }
    } else {
      bitmapBlur.draw(canvas, area, sigmaPx, BlurEdge.TRANSPARENT) { super.dispatchDraw(it) }
    }
  }

  // 비트맵은 자식이 바뀌어도 저절로 바뀌지 않아 다시 그립니다. 불리는 함수가 Android 8에서 바뀌었습니다.
  override fun onDescendantInvalidated(child: View, target: View) {
    super.onDescendantInvalidated(child, target)
    if (gpuBlur == null) invalidate()
  }

  @Deprecated("Android 7에서만 불립니다.")
  override fun invalidateChildInParent(location: IntArray?, dirty: Rect?): ViewParent? {
    if (gpuBlur == null) invalidate()
    @Suppress("DEPRECATION")
    return super.invalidateChildInParent(location, dirty)
  }
}
