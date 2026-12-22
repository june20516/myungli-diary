package app.myungli.targetblur

import android.graphics.Canvas
import android.graphics.Rect
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.Shader
import android.os.Build
import androidx.annotation.RequiresApi

/**
 * 내용을 따로 가진 `RenderNode`에 그리고 거기에 흐림을 겁니다.
 * React Native가 속성을 바꿀 때마다 뷰의 `RenderEffect`를 지우므로 뷰에는 걸 수 없습니다.
 */
@RequiresApi(Build.VERSION_CODES.S)
internal class GpuBlur {
  private val node = RenderNode("TargetBlur")

  /** `area`는 내용이 있는 자리(뷰 좌표)입니다. */
  fun draw(canvas: Canvas, area: Rect, sigma: Float, edge: BlurEdge, drawContent: (Canvas) -> Unit) {
    node.setPosition(area)
    node.setRenderEffect(blurEffect(sigma, edge))
    val content = node.beginRecording()
    try {
      content.translate(-area.left.toFloat(), -area.top.toFloat())
      drawContent(content)
    } finally {
      node.endRecording()
    }
    canvas.drawRenderNode(node)
  }

  private fun blurEffect(sigma: Float, edge: BlurEdge): RenderEffect? {
    // RenderEffect는 반지름을 받아 sigma = 0.57735 * 반지름 + 0.5로 바꿉니다.
    val radius = (sigma - 0.5f) / 0.57735f
    val tileMode = when (edge) {
      BlurEdge.TRANSPARENT -> Shader.TileMode.DECAL
      BlurEdge.MIRROR -> Shader.TileMode.MIRROR
    }
    return if (radius > 0f) RenderEffect.createBlurEffect(radius, radius, tileMode) else null
  }
}
