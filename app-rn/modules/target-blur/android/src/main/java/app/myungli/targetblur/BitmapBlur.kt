package app.myungli.targetblur

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.Rect
import android.graphics.RectF
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.sqrt

/** 내용을 줄인 비트맵에 그려 가우시안으로 흐린 뒤 제자리에 늘여 그립니다. */
internal class BitmapBlur {
  private var bitmap: Bitmap? = null
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG)

  /** `area`는 내용이 있는 자리(뷰 좌표)입니다. */
  fun draw(canvas: Canvas, area: Rect, sigma: Float, edge: BlurEdge, drawContent: (Canvas) -> Unit) {
    // 많이 흐릴수록 작게 그려도 차이가 보이지 않습니다.
    val shrink = maxOf(1f, sigma / WORKING_SIGMA)
    val target = obtainBitmap(ceil(area.width() / shrink).toInt(), ceil(area.height() / shrink).toInt())
    val content = Canvas(target)
    content.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
    content.scale(1 / shrink, 1 / shrink)
    content.translate(-area.left.toFloat(), -area.top.toFloat())
    drawContent(content)

    // 줄였다가 늘여 그리는 것만으로도 (배율² / 4)만큼 분산이 더해져 그만큼 덜 흐립니다.
    val stretched = if (shrink > 1f) shrink * shrink / 4 else 0f
    blur(target, sqrt(sigma * sigma - stretched) / shrink, edge)
    val left = area.left.toFloat()
    val top = area.top.toFloat()
    val bounds = RectF(left, top, left + target.width * shrink, top + target.height * shrink)
    canvas.drawBitmap(target, null, bounds, paint)
  }

  private fun obtainBitmap(width: Int, height: Int): Bitmap {
    bitmap?.let { if (it.width == width && it.height == height) return it }
    return Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).also { bitmap = it }
  }

  private fun blur(target: Bitmap, sigma: Float, edge: BlurEdge) {
    val width = target.width
    val height = target.height
    val source = IntArray(width * height)
    val turned = IntArray(width * height)
    target.getPixels(source, 0, width, 0, 0, width, height)
    val kernel = gaussianKernel(sigma)
    blurRows(source, turned, width, height, kernel, edge)
    blurRows(turned, source, height, width, kernel, edge)
    target.setPixels(source, 0, width, 0, 0, width, height)
  }

  private companion object {
    const val WORKING_SIGMA = 1.5f
  }
}

/** 가운데부터 한쪽 절반의 가중치입니다. 양쪽을 더하면 1입니다. */
internal fun gaussianKernel(sigma: Float): FloatArray {
  val radius = ceil(sigma * 3).toInt()
  val half = FloatArray(radius + 1) { exp(-(it * it) / (2 * sigma * sigma)) }
  val total = half[0] + 2 * half.drop(1).sum()
  return FloatArray(half.size) { half[it] / total }
}

/** 줄마다 흐리고 행과 열을 바꿔 적습니다. 두 번 부르면 가로와 세로가 모두 흐려지고 방향이 돌아옵니다. */
internal fun blurRows(
  source: IntArray,
  turned: IntArray,
  width: Int,
  height: Int,
  kernel: FloatArray,
  edge: BlurEdge,
) {
  for (y in 0 until height) {
    for (x in 0 until width) {
      var alpha = 0f
      var red = 0f
      var green = 0f
      var blue = 0f
      for (offset in 1 - kernel.size until kernel.size) {
        val at = if (edge == BlurEdge.MIRROR) mirrored(x + offset, width) else x + offset
        if (at < 0 || at >= width) continue
        val color = source[y * width + at]
        // getPixels는 투명도를 곱하지 않은 색을 주므로, 투명한 점의 색이 번지지 않게 곱해서 더합니다.
        val weight = kernel[if (offset < 0) -offset else offset] * (color ushr 24)
        alpha += weight
        red += weight * (color shr 16 and 0xff)
        green += weight * (color shr 8 and 0xff)
        blue += weight * (color and 0xff)
      }
      turned[x * height + y] =
        if (alpha == 0f) 0
        else Color.argb(
          (alpha + 0.5f).toInt(),
          (red / alpha + 0.5f).toInt(),
          (green / alpha + 0.5f).toInt(),
          (blue / alpha + 0.5f).toInt(),
        )
    }
  }
}

/** 줄 밖의 자리를 끝에서 접어 줄 안의 자리로 바꿉니다. */
internal fun mirrored(at: Int, length: Int): Int {
  val folded = Math.floorMod(at, length * 2)
  return if (folded < length) folded else length * 2 - 1 - folded
}
