package app.myungli.targetblur

import android.content.Context
import android.graphics.Canvas
import android.graphics.Rect
import android.graphics.RenderNode
import android.os.Build
import android.view.View
import android.view.ViewParent
import androidx.annotation.RequiresApi
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** `BackdropBlurView` 뒤로 비칠 화면입니다. 그린 것을 남겨 두어 흐림이 다시 쓰게 합니다. */
class BackdropSourceView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val snapshot = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Snapshot() else null
  private val blurs = mutableSetOf<View>()

  fun addBlur(blur: View) = blurs.add(blur)

  fun removeBlur(blur: View) = blurs.remove(blur)

  /** 지금 보이는 모습을 `canvas`에 그립니다. */
  fun drawContentTo(canvas: Canvas) {
    background?.draw(canvas)
    if (canvas.isHardwareAccelerated && snapshot?.drawTo(canvas) == true) return
    super.dispatchDraw(canvas)
  }

  // 자식의 크기와 위치는 React Native가 정합니다. LinearLayout이 다시 재거나 놓으면 글의 줄바꿈이 틀어집니다.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun dispatchDraw(canvas: Canvas) {
    if (snapshot == null || !canvas.isHardwareAccelerated) {
      super.dispatchDraw(canvas)
      return
    }
    snapshot.record(width, height) { super.dispatchDraw(it) }
    snapshot.drawTo(canvas)
  }

  // 뒤 화면이 바뀌면 흐린 모습도 다시 그립니다. 불리는 함수가 Android 8에서 바뀌었습니다.
  override fun onDescendantInvalidated(child: View, target: View) {
    super.onDescendantInvalidated(child, target)
    blurs.forEach { it.invalidate() }
  }

  @Deprecated("Android 7에서만 불립니다.")
  override fun invalidateChildInParent(location: IntArray?, dirty: Rect?): ViewParent? {
    blurs.forEach { it.invalidate() }
    @Suppress("DEPRECATION")
    return super.invalidateChildInParent(location, dirty)
  }
}

@RequiresApi(Build.VERSION_CODES.S)
private class Snapshot {
  private val node = RenderNode("BackdropSource")

  fun record(width: Int, height: Int, drawContent: (Canvas) -> Unit) {
    node.setPosition(0, 0, width, height)
    val content = node.beginRecording()
    try {
      drawContent(content)
    } finally {
      node.endRecording()
    }
  }

  /** 아직 그린 것이 없으면 false입니다. */
  fun drawTo(canvas: Canvas): Boolean {
    if (!node.hasDisplayList()) return false
    canvas.drawRenderNode(node)
    return true
  }
}
