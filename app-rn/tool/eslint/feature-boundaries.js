const { existsSync, readdirSync } = require('node:fs');

/** `src/features/` 아래의 기능 이름. */
function featureNames(featuresDir) {
  if (!existsSync(featuresDir)) return [];
  return readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** 다른 기능의 한 층을 가져오는 import 경로(별칭과 상대 경로 모두). */
function importsLayerOf(otherFeatures, layer, message) {
  const names = otherFeatures.join('|');
  return { regex: `^(?:@/features/|(?:\\.\\./)+)(?:${names})/${layer}(?:/|$)`, message };
}

/**
 * 기능 사이의 경계를 ESLint 설정으로 만듭니다(Flutter `feature_layering_test` 대응).
 * - 어느 층에서도 다른 기능의 `data`를 가져오지 않습니다.
 * - `presentation`은 다른 기능의 `presentation`을 가져오지 않습니다.
 */
function featureBoundaries(features) {
  return features.flatMap((feature) => {
    const others = features.filter((name) => name !== feature);
    if (others.length === 0) return [];

    const noData = importsLayerOf(
      others,
      'data',
      '다른 기능의 data는 가져오지 않습니다. 값 타입은 model, 동작은 application에 둡니다.',
    );
    const noPresentation = importsLayerOf(
      others,
      'presentation',
      '다른 기능의 presentation은 가져오지 않습니다. application으로 참조합니다.',
    );
    const restrict = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });
    return [
      { files: [`src/features/${feature}/**/*.{ts,tsx}`], rules: restrict([noData]) },
      {
        files: [`src/features/${feature}/presentation/**/*.{ts,tsx}`],
        rules: restrict([noData, noPresentation]),
      },
    ];
  });
}

module.exports = { featureBoundaries, featureNames };
