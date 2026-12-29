import type { Linter } from 'eslint';

export function featureNames(featuresDir: string): string[];
export function featureBoundaries(features: readonly string[]): Linter.Config[];
