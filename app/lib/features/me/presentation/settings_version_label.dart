import 'package:flutter/widgets.dart';
import 'package:myungli_diary/design/theme/myungli_tokens.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';

/// 설정 목록 맨 아래 현재 앱 버전(D154).
///
/// 설정 줄 아래 보조 글자라 캡션(`captionMd`)과 보조 글자색으로 가운데 둡니다(AQ3-A2).
/// [slot]은 채우는 IA 슬롯 id(`settings.version.label` 또는 `-staging`)입니다.
class SettingsVersionLabel extends StatelessWidget {
  /// 표기를 만듭니다.
  const new({required this.text, required this.slot, super.key});

  /// 보일 글자.
  final String text;

  /// 채우는 IA 슬롯 id.
  final String slot;

  @override
  Widget build(BuildContext context) {
    final tokens = context.tokens;
    return Padding(
      padding: const EdgeInsets.only(top: Space.s24),
      child: Semantics(
        identifier: slot,
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: tokens.typography.captionMd.copyWith(
            color: tokens.colors.textSecondary,
          ),
        ),
      ),
    );
  }
}
