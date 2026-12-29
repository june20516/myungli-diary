import { usePathname } from 'expo-router';
import { use, useEffect } from 'react';

import { isScreenId } from '@/core/ia/ia';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';

/** 보고 있는 화면이 바뀔 때마다 IA 화면 id를 흔적으로 남깁니다. query는 남기지 않습니다(D64 ②). */
export function ScreenBreadcrumbs() {
  const reporter = use(CrashReporterContext);
  const screenId = usePathname().slice(1);
  useEffect(() => {
    if (isScreenId(screenId)) reporter?.breadcrumb(screenId);
  }, [reporter, screenId]);
  return null;
}
