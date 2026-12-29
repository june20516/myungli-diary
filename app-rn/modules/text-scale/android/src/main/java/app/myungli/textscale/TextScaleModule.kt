package app.myungli.textscale

import android.content.Context
import android.content.res.Configuration
import android.graphics.Typeface
import android.graphics.fonts.FontStyle
import android.os.Build
import android.text.Spanned
import android.text.TextPaint
import android.text.style.MetricAffectingSpan
import android.util.TypedValue
import android.view.Choreographer
import android.widget.TextView
import com.facebook.react.common.assets.ReactFontManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val FONTS_PATH = "fonts"

/** 글 view에 글이 들어오기를 기다리는 프레임 수. */
private const val MOUNT_FRAMES = 30

class TextScaleModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var hasPreparedFonts = false

  override fun definition() = ModuleDefinition {
    Name("TextScale")

    Function("scale") { size: Float ->
      val metrics = context.resources.displayMetrics
      TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, metrics) / metrics.density
    }

    Function("isBoldText") {
      isBoldText().also { if (it) prepareFonts() }
    }

    AsyncFunction("fitEllipsis") { viewTag: Int ->
      fitEllipsis(viewTag, MOUNT_FRAMES)
    }.runOnQueue(Queues.MAIN)
  }

  /**
   * RN은 글꼴을 글에만 입히고 글 view에는 주지 않아, view가 말줄임표의 자리를 기본 글꼴의 폭으로 잡습니다. 그보다
   * 넓은 글꼴의 말줄임표는 끝이 잘리므로 글의 첫 글꼴과 크기를 view에도 줍니다.
   */
  private fun fitEllipsis(viewTag: Int, framesLeft: Int) {
    val view = appContext.findView<TextView>(viewTag)
    val text = view?.text as? Spanned
    if (text == null) {
      if (framesLeft == 0) return
      Choreographer.getInstance().postFrameCallback { fitEllipsis(viewTag, framesLeft - 1) }
      return
    }
    val paint = TextPaint(view.paint)
    text.getSpans(0, 1, MetricAffectingSpan::class.java).forEach { it.updateMeasureState(paint) }
    view.typeface = paint.typeface
    view.setTextSize(TypedValue.COMPLEX_UNIT_PX, paint.textSize)
  }

  private fun isBoldText(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return false
    val adjustment = context.resources.configuration.fontWeightAdjustment
    return adjustment != Configuration.FONT_WEIGHT_ADJUSTMENT_UNDEFINED &&
      adjustment >= FontStyle.FONT_WEIGHT_BOLD - FontStyle.FONT_WEIGHT_NORMAL
  }

  /**
   * RN은 굵은 텍스트 설정이 켜지면 글꼴의 굵기에 300을 더해 요청하고, 글꼴이 그보다 많이 가늘면 획을 두껍게 합니다.
   * 파일에서 바로 읽은 Bold는 1000을 요청받아 한 번 더 두꺼워집니다. 직접 등록한 글꼴은 보통 굵기로 다뤄 700을
   * 요청하므로, Bold는 그대로이고 굵은 파일이 없는 글꼴만 두꺼워집니다.
   */
  private fun prepareFonts() {
    if (hasPreparedFonts) return
    hasPreparedFonts = true
    val assets = context.assets
    for (file in assets.list(FONTS_PATH).orEmpty()) {
      val typeface = Typeface.createFromAsset(assets, "$FONTS_PATH/$file")
      ReactFontManager.getInstance().addCustomFont(file.substringBeforeLast('.'), typeface)
    }
  }
}
