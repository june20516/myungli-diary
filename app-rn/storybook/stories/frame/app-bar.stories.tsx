import { noop, story } from '../../story';

import { DraftIndicator } from '@/design/components/diary/draft-indicator';
import { AppBar, EditAppBar } from '@/design/components/frame/app-bar';

export default { title: '화면 틀/app-bar' };

const settings = { icon: 'gear', label: '설정', onPress: noop } as const;
const save = { label: '저장', onPress: noop };

export const TabRoot = story('tab-root', () => <AppBar title="오늘" actions={[settings]} />);

export const Edit = story('edit(제목, 저장 글자)', () => (
  <EditAppBar title="일기 쓰기" onBack={noop} action={save} />
));

export const EditSaving = story('edit(쓰는 중 초안 상태, 저장 중)', () => (
  <EditAppBar
    title="일기 쓰기"
    onBack={noop}
    status={<DraftIndicator state="local" label="임시 저장" length={39} />}
    action={{ ...save, isSaving: true }}
  />
));

export const EditEmpty = story('edit(쓴 것 없음)', () => (
  <EditAppBar title="일기 쓰기" onBack={noop} action={{ ...save, isDisabled: true }} />
));

export const Inner = story('inner', () => (
  <AppBar title="일기" onBack={noop} actions={[settings]} />
));
