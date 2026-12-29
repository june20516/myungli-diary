import { Box, noop, story } from '../../story';

import { PrimaryButton, type PrimaryButtonProps } from '@/design/components/action/primary-button';

export default { title: '동작/primary-button' };

const labels = { filled: '다음', quiet: '건너뛰기', destructive: '지우기' } as const;

const button = (
  variant: keyof typeof labels,
  state: '기본' | 'disabled' | 'loading',
  props: Pick<PrimaryButtonProps, 'loading' | 'onPress'> = { onPress: noop },
) =>
  story(`${variant}/${state}`, () => (
    <Box>
      <PrimaryButton label={labels[variant]} variant={variant} {...props} />
    </Box>
  ));

export const Filled = button('filled', '기본');
export const FilledDisabled = button('filled', 'disabled', {});
export const FilledLoading = button('filled', 'loading', { onPress: noop, loading: true });
export const Quiet = button('quiet', '기본');
export const QuietDisabled = button('quiet', 'disabled', {});
export const QuietLoading = button('quiet', 'loading', { onPress: noop, loading: true });
export const Destructive = button('destructive', '기본');
export const DestructiveDisabled = button('destructive', 'disabled', {});
export const DestructiveLoading = button('destructive', 'loading', {
  onPress: noop,
  loading: true,
});
