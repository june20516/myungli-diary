package app.myungli.targetblur

import android.graphics.Rect
import kotlin.math.ceil

/** 내용이 끝나는 자리의 바깥을 무엇으로 볼지. */
internal enum class BlurEdge { TRANSPARENT, MIRROR }

/** 흐림이 번지는 데까지 사방으로 넓힌 자리. */
internal fun Rect.spreadBy(sigma: Float): Rect {
  val margin = ceil(sigma * 3).toInt()
  return Rect(left - margin, top - margin, right + margin, bottom + margin)
}
