import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/splash/splash_open_gate.dart';
import 'package:myungli_diary/app/splash/splash_open_spec.dart';
import 'package:myungli_diary/core/platform/native_splash.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/design/interaction/motion_prefs.dart';
import 'package:myungli_diary/design/interaction/patterns.dart';
import 'package:myungli_diary/design/theme/myungli_tokens.dart';

/// 앱 내용 위에 스플래시 열림 애니메이션을 한 번 얹습니다(D157 ⑦ 개정, design 결정 V151).
///
/// 정적 네이티브 스플래시가 끝나면 같은 자리, 같은 크기의 닫힌 책에서 시작해 책이 커지고
/// 표지와 속지 두 장이 넘어가 펼친 면이 됩니다. 진입 계산이 끝나면(오류 포함) 펼친 책 위로
/// [child]가 `appear.seep`으로 스며들고 덮개는 사라집니다. 둘 중 늦게 끝나는 쪽을 기다립니다.
///
/// * 동작 줄이기: 닫힌 책 그대로 있다가 [child]가 투명도만으로 나타납니다.
/// * 기기 준비의 창(광고 동의): [SplashOpenGate.clearForWindow]가 오면 펼친 끝 모습 뒤 책을
///   `disappear.seep`으로 거두고 바탕만 남깁니다. 창은 그 위에 뜹니다.
/// * 층 그림을 읽기 전에는 첫 프레임을 미뤄 네이티브 스플래시가 그대로 보이게 합니다.
///   [imageWait]가 지나도 다 읽지 못하면 기다리지 않습니다.
/// * 움직임은 네이티브 스플래시가 걷힌 뒤 시작합니다([NativeSplash], #1699).
///
/// 덮개는 누름을 막지 않고 스크린리더가 읽지 않습니다. launch 화면의 "불러오는 중"은
/// 그대로 읽힙니다.
class SplashOpenHost extends ConsumerStatefulWidget {
  /// [child](앱 내용) 위에 열림 애니메이션을 얹습니다.
  const new({required this.child, this.preload = precacheLayers, super.key});

  /// 앱 내용.
  final Widget child;

  /// 층 그림을 미리 읽습니다. 테스트가 읽기를 늦출 때만 바꿉니다.
  final Future<void> Function(BuildContext context) preload;

  /// 층 그림 asset을 모두 이미지 캐시에 읽어 둡니다.
  static Future<void> precacheLayers(BuildContext context) => Future.wait([
    for (final asset in SplashOpenSpec.assets)
      precacheImage(AssetImage(asset), context),
  ]);

  /// 층 그림을 기다리는 한계.
  static const Duration imageWait = Duration(seconds: 1);

  /// 덮개를 찾는 테스트용 키.
  static const Key overlayKey = ValueKey('splash.open');

  @override
  ConsumerState<SplashOpenHost> createState() => _SplashOpenHostState();
}

class _SplashOpenHostState extends ConsumerState<SplashOpenHost>
    with TickerProviderStateMixin {
  late final AnimationController _open = AnimationController(
    vsync: this,
    duration: SplashOpenSpec.openEnd,
  )..addStatusListener((_) => _advance());
  late final AnimationController _clear = AnimationController(
    vsync: this,
    duration: InteractionPattern.disappearSeep.duration,
  )..addStatusListener(_onCleared);
  late final AnimationController _seep = AnimationController(
    vsync: this,
    duration: InteractionPattern.appearSeep.duration,
  )..addStatusListener(_onSeeped);

  late final SplashOpenGate _gate = ref.read(splashOpenGateProvider.notifier);
  Timer? _imageTimer;
  bool _firstFrameDeferred = false;
  bool _imagesRequested = false;
  bool _ready = false;
  bool _gone = false;
  MotionPrefs _prefs = const MotionPrefs(
    reduceMotion: false,
    reduceTransparency: false,
    lowEnd: false,
  );

  @override
  void initState() {
    super.initState();
    _gate.attach();
    RendererBinding.instance.deferFirstFrame();
    _firstFrameDeferred = true;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _prefs = MotionPrefs.of(context);
    if (!_imagesRequested) {
      _imagesRequested = true;
      _imageTimer = Timer(SplashOpenHost.imageWait, _onImagesReady);
      unawaited(widget.preload(context).whenComplete(_onImagesReady));
    }
  }

  void _onImagesReady() {
    if (!mounted || _ready) return;
    _imageTimer?.cancel();
    _allowFirstFrame();
    setState(() => _ready = true);
    if (!_prefs.reduceMotion) unawaited(_openAfterNativeSplash());
    _advance();
  }

  /// 네이티브 스플래시가 걷힌 뒤 열림 시계를 시작합니다(#1699). 그 전에 시작하면 첫 프레임이
  /// 그려지는 동안 커짐이 진행돼, 걷히는 스플래시 위에 이미 커진 책이 겹쳐 보입니다. 그때까지는
  /// 네이티브 스플래시와 같은 자리, 같은 크기의 닫힌 책(값 0)입니다.
  Future<void> _openAfterNativeSplash() async {
    await ref.read(nativeSplashProvider).untilGone();
    if (mounted && _open.isDismissed) _open.forward();
  }

  void _allowFirstFrame() {
    if (!_firstFrameDeferred) return;
    _firstFrameDeferred = false;
    RendererBinding.instance.allowFirstFrame();
  }

  /// 펼친 끝 모습에 닿았는지. 동작 줄이기면 닫힌 책이 끝 모습입니다.
  bool get _opened => _ready && (_prefs.reduceMotion || _open.isCompleted);

  /// 조건이 갖춰진 다음 단계를 시작합니다. 빌드 중에 움직임을 시작하지 않도록 프레임 뒤에
  /// 부릅니다.
  void _advance() {
    if (!mounted || _gone || !_opened) return;
    final clearRequested = ref.read(splashOpenGateProvider);
    if (clearRequested && _clear.isDismissed) {
      _clear.forward();
      return;
    }
    if (clearRequested && !_clear.isCompleted) return;
    final entry = ref.read(entryStateProvider);
    if (!entry.isLoading && _seep.isDismissed) _seep.forward();
  }

  void _onCleared(AnimationStatus status) {
    if (status.isCompleted) {
      _gate.markCleared();
      _advance();
    }
  }

  void _onSeeped(AnimationStatus status) {
    if (!status.isCompleted) return;
    _gate.detach();
    setState(() => _gone = true);
  }

  @override
  void dispose() {
    _imageTimer?.cancel();
    _allowFirstFrame();
    _gate.detach();
    _open.dispose();
    _clear.dispose();
    _seep.dispose();
    super.dispose();
  }

  bool get _noBlur => _prefs.reduceMotion || _prefs.lowEnd;

  @override
  Widget build(BuildContext context) {
    // 바뀐 알림이 다른 위젯의 빌드 중에 올 수 있어 움직임은 그 뒤에 시작합니다.
    ref
      ..listen(entryStateProvider, (_, _) => scheduleMicrotask(_advance))
      ..listen(splashOpenGateProvider, (_, _) => scheduleMicrotask(_advance));
    return Stack(
      fit: StackFit.expand,
      children: [
        // 스며드는 동안만 흐림을 겁니다. 내용의 위젯 트리 모양은 늘 같게 둡니다.
        AnimatedBuilder(
          animation: _seep,
          child: widget.child,
          builder: (context, child) {
            final sigma = _gone || _noBlur || !_seep.isAnimating
                ? 0.0
                : PatternValues.appearBlur * (1 - _seepEased);
            return ImageFiltered(
              enabled: sigma > 0,
              imageFilter: ui.ImageFilter.blur(
                sigmaX: sigma,
                sigmaY: sigma,
                tileMode: TileMode.decal,
              ),
              child: child,
            );
          },
        ),
        if (!_gone)
          IgnorePointer(
            child: ExcludeSemantics(
              child: AnimatedBuilder(
                key: SplashOpenHost.overlayKey,
                animation: Listenable.merge([_open, _clear, _seep]),
                builder: (context, _) => Opacity(
                  opacity: 1 - _seepEased,
                  child: ColoredBox(
                    color: context.tokens.colors.bgBase,
                    child: _ready ? _book() : null,
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  double get _seepEased =>
      InteractionPattern.appearSeep.curve.transform(_seep.value);

  Widget _book() {
    final cleared = InteractionPattern.disappearSeep.curve.transform(
      _clear.value,
    );
    if (cleared >= 1) return const SizedBox.expand();
    final frame = SplashOpenSpec.frameAt(_open.duration! * _open.value);
    final blur = _noBlur ? 0.0 : PatternValues.appearBlur * cleared;
    return Opacity(
      opacity: 1 - cleared,
      child: ImageFiltered(
        enabled: blur > 0,
        imageFilter: ui.ImageFilter.blur(
          sigmaX: blur,
          sigmaY: blur,
          tileMode: TileMode.decal,
        ),
        child: Center(child: SplashOpenBook(frame: frame)),
      ),
    );
  }
}

/// 한 때의 열림 모습을 스플래시 288 캔버스에 그립니다.
class SplashOpenBook extends StatelessWidget {
  /// [frame] 모습을 그립니다.
  const new({required this.frame, super.key});

  /// 그릴 모습.
  final SplashOpenFrame frame;

  static const Rect _layer = SplashOpenSpec.layerRect;

  @override
  Widget build(BuildContext context) {
    const pages = SplashOpenSpec.pagesRect;
    return SizedBox.square(
      dimension: SplashOpenSpec.canvas,
      child: Transform.scale(
        scale: frame.scale,
        child: Transform.translate(
          offset: Offset(frame.slideX, 0),
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              _place(
                Opacity(
                  opacity: frame.shadowLeftOpacity,
                  child: _image(SplashOpenSpec.shadowLeft),
                ),
              ),
              _place(_image(SplashOpenSpec.bookBase)),
              Positioned.fromRect(
                rect: pages,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        SplashOpenSpec.shadeColor.withValues(
                          alpha: frame.shadeAlpha,
                        ),
                        SplashOpenSpec.shadeColor.withValues(alpha: 0),
                      ],
                      stops: const [0, SplashOpenSpec.shadeExtent],
                    ),
                  ),
                ),
              ),
              for (final flip in frame.flips) _place(_flip(flip)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _place(Widget child) =>
      Positioned.fromRect(rect: _layer, child: child);

  Widget _flip(SplashFlip flip) {
    final matrix = Matrix4.identity()
      ..setEntry(3, 2, -1 / SplashOpenSpec.perspective)
      ..rotateY(flip.rotation);
    final b = flip.brightness;
    return Transform(
      transform: matrix,
      origin: Offset(SplashOpenSpec.hingeX - _layer.left, _layer.height / 2),
      child: ColorFiltered(
        colorFilter: ColorFilter.matrix([
          b, 0, 0, 0, 0, //
          0, b, 0, 0, 0, //
          0, 0, b, 0, 0, //
          0, 0, 0, 1, 0, //
        ]),
        child: _image(flip.showsBack ? flip.layer.back : flip.layer.front),
      ),
    );
  }

  Widget _image(String asset) =>
      Image(image: AssetImage(asset), fit: BoxFit.fill, gaplessPlayback: true);
}
