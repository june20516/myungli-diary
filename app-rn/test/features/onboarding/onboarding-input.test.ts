import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { openTestDatabase } from '../../support/node-database';

import { TokenStore } from '@/core/api/token-store';
import { clearSignedOutData } from '@/core/storage/app-database';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import { createOnboardingInput } from '@/features/onboarding/application/onboarding-input';
import {
  createOnboardingDraftStore,
  type OnboardingDraftStore,
} from '@/features/onboarding/data/onboarding-draft-store';
import { EMPTY_DRAFT, type OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';

const draft: OnboardingDraft = {
  ...EMPTY_DRAFT,
  honorific: '하늘',
  date: { year: 1990, month: 5, day: 17 },
};
const named = (honorific: string): OnboardingDraft => ({ ...EMPTY_DRAFT, honorific });

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 10));

/** 열 때까지 기다리게 하는 문. */
function createGate() {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
}

/** `overrides`로 저장소의 일부를 늦추거나 실패하게 합니다. */
function setUp(
  overrides: (saved: OnboardingDraftStore) => Partial<OnboardingDraftStore> = () => ({}),
) {
  const database = openTestDatabase();
  const saved = createOnboardingDraftStore(database);
  const tokens = new TokenStore(createMemorySecureStore());
  const reporter = new FakeCrashReporter();
  const drafts = { ...saved, ...overrides(saved) };
  const input = createOnboardingInput({ drafts, tokens, reporter });
  return { database, saved, tokens, reporter, input };
}

describe('저장', () => {
  test('없으면 null, 쓰면 마지막 값 하나, 지우면 다시 null입니다', async () => {
    const { database, saved } = setUp();
    expect(await saved.read()).toBeNull();
    await saved.write(draft);
    await saved.write(named('바다'));
    expect(await saved.read()).toEqual(named('바다'));
    expect(await database.getAllAsync('SELECT id FROM onboarding_inputs')).toHaveLength(1);
    await saved.clear();
    expect(await saved.read()).toBeNull();
  });

  test('로그아웃 정리가 지웁니다', async () => {
    const { database, saved } = setUp();
    await saved.write(draft);
    clearSignedOutData(database);
    expect(await saved.read()).toBeNull();
  });

  test('깨진 행은 없는 것으로 봅니다', async () => {
    const { database, saved } = setUp();
    await saved.write(draft);
    database.execSync(`UPDATE onboarding_inputs SET json = '{"v":2}'`);
    expect(await saved.read()).toBeNull();
  });
});

describe('지금 값', () => {
  test('저장한 입력이 있으면 이어서, 없으면 빈 입력으로 시작합니다', async () => {
    const { input, saved } = setUp();
    await saved.write(draft);
    expect(await input.load()).toEqual(draft);
    expect(input.store.getState()).toEqual(draft);
    expect(await setUp().input.load()).toEqual(EMPTY_DRAFT);
  });

  test('바꾸면 바로 저장하고, 다른 값은 남깁니다', async () => {
    const { input, saved } = setUp();
    await saved.write(draft);
    await input.update({ gender: 'male' });
    expect(input.store.getState()).toEqual({ ...draft, gender: 'male' });
    expect(await saved.read()).toEqual({ ...draft, gender: 'male' });
  });

  test('읽기 전에 겹쳐 바꿔도 앞의 변경을 잃지 않습니다', async () => {
    const { input, saved } = setUp();
    await Promise.all([input.update({ honorific: '하늘' }), input.update({ gender: 'male' })]);
    expect(await saved.read()).toEqual({ ...named('하늘'), gender: 'male' });
  });

  test('앞선 쓰기가 늦어도 마지막 값이 저장됩니다', async () => {
    const gate = createGate();
    const { input, saved } = setUp((store) => ({
      write: async (value) => {
        if (value.honorific === '하나') await gate.opened;
        await store.write(value);
      },
    }));
    const writes = [input.update({ honorific: '하나' }), input.update({ honorific: '둘' })];
    await settleAll();
    gate.open();
    await Promise.all(writes);
    expect(await saved.read()).toEqual(named('둘'));
  });

  test('저장하지 못해도 바꾼 값은 남고, 다음 저장은 이어집니다', async () => {
    let fails = true;
    const { input, saved } = setUp((store) => ({
      write: (value) => (fails ? Promise.reject(new Error('가득 참')) : store.write(value)),
    }));
    await expect(input.update({ honorific: '하나' })).rejects.toThrow('가득 참');
    expect(input.store.getState()).toEqual(named('하나'));
    fails = false;
    await input.update({ gender: 'male' });
    expect(await saved.read()).toEqual({ ...named('하나'), gender: 'male' });
  });

  test('비우면 값과 행이 없어집니다', async () => {
    const { input, saved } = setUp();
    await input.update({ honorific: '하늘' });
    await input.clear();
    expect(input.store.getState()).toEqual(EMPTY_DRAFT);
    expect(await saved.read()).toBeNull();
  });
});

describe('로그아웃', () => {
  test('값과 행을 비웁니다', async () => {
    const { input, saved, tokens } = setUp();
    await input.update({ honorific: '하늘' });
    await tokens.signOut();
    await settleAll();
    expect(input.store.getState()).toEqual(EMPTY_DRAFT);
    expect(await saved.read()).toBeNull();
  });

  test('쓰는 중이던 행을 지우고, 기다리던 쓰기는 건너뜁니다', async () => {
    const gate = createGate();
    const written: OnboardingDraft[] = [];
    const { input, saved, tokens } = setUp((store) => ({
      write: async (value) => {
        written.push(value);
        await gate.opened;
        await store.write(value);
      },
    }));
    const writes = [input.update({ honorific: '하나' }), input.update({ honorific: '둘' })];
    await settleAll();
    await tokens.signOut();
    gate.open();
    await Promise.all(writes);
    await settleAll();
    expect(written).toEqual([named('하나')]);
    expect(await saved.read()).toBeNull();
    expect(input.store.getState()).toEqual(EMPTY_DRAFT);
  });

  test('처음 읽는 중이면 읽은 행도, 읽기를 기다리던 변경도 쓰지 않습니다', async () => {
    const gate = createGate();
    const { input, saved, tokens } = setUp((store) => ({
      read: async () => {
        const row = await store.read();
        await gate.opened;
        return row;
      },
    }));
    await saved.write(draft);
    const loading = input.load();
    const updating = input.update({ gender: 'male' });
    await settleAll();
    await tokens.signOut();
    gate.open();
    expect(await loading).toEqual(EMPTY_DRAFT);
    await updating;
    await settleAll();
    expect(input.store.getState()).toEqual(EMPTY_DRAFT);
    expect(await saved.read()).toBeNull();
  });

  test('지우지 못하면 요약만 보고합니다', async () => {
    const { tokens, reporter } = setUp(() => ({
      clear: () => Promise.reject(new Error('잠김')),
    }));
    await tokens.signOut();
    await settleAll();
    expect(reporter.errors).toHaveLength(1);
  });
});
