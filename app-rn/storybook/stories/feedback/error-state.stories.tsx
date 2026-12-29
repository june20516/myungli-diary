import { Box, noop, story } from '../../story';

import { type AppError, OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import { ErrorState } from '@/design/components/feedback/error-state';

export default { title: '피드백/error-state' };

const failure = (name: string, error: AppError) =>
  story(name, () => (
    <Box height={360}>
      <ErrorState error={error} onRetry={noop} />
    </Box>
  ));

export const Generic = failure('generic', new TimeoutError());
export const Offline = failure('offline', new OfflineError());
export const WithTraceId = failure(
  '문의 번호 (길게 눌러 복사)',
  new ProblemError({ code: 'x', status: 500, fieldErrors: [], traceId: 'trace-abc-123' }),
);
