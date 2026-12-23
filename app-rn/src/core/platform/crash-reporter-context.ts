import { createContext } from 'react';

import type { CrashReporter } from './crash-reporter';

/** 화면이 그리다 난 오류를 보고할 곳. 앱 뿌리에서 줍니다. 없으면(시험, 카탈로그) 보고하지 않습니다. */
export const CrashReporterContext = createContext<CrashReporter | null>(null);
