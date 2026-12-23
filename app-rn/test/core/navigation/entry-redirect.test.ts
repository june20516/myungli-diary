import { iaScreens } from '@/core/ia/gen/ia-screens';
import { entryRedirect } from '@/core/navigation/entry-redirect';
import { type EntryState, entryStates } from '@/core/navigation/entry-state';

const from = (entry: EntryState | null, location: string) => entryRedirect({ entry, location });
const leaveLaunch = (entry: EntryState, pending: string) =>
  entryRedirect({ entry, location: '/launch', pending });
const onboardingSteps = [
  '/onboard-call',
  '/onboard-birth',
  '/onboard-time',
  '/onboard-gender',
  '/birthplace',
];

test('아직 계산 전이면 launch로 모읍니다', () => {
  expect(from(null, '/today')).toBe('/launch');
  expect(from(null, '/no-such-screen')).toBe('/launch');
  expect(from(null, '/launch')).toBeNull();
});

test('업데이트가 필요하면 어디서든 force-update입니다', () => {
  expect(from('forceUpdate', '/today')).toBe('/force-update');
  expect(from('forceUpdate', '/calc-basis')).toBe('/force-update');
  expect(from('forceUpdate', '/force-update')).toBeNull();
});

describe('로그아웃 상태', () => {
  test.each(['/today', '/event-edit', '/event-edit?date=2026-10-20'])(
    '로그인 뒤 화면(%s)은 welcome으로 보냅니다',
    (location) => {
      expect(from('signedOut', location)).toBe('/welcome');
    },
  );
  test.each(['/onboard-gender', '/calc-basis', '/login'])('%s은 그대로 둡니다', (location) => {
    expect(from('signedOut', location)).toBeNull();
  });
});

test('약관 동의 전에는 consent와 legal만 엽니다', () => {
  expect(from('consentRequired', '/today')).toBe('/consent');
  expect(from('consentRequired', '/calc-basis')).toBe('/consent');
  expect(from('consentRequired', '/consent')).toBeNull();
  expect(from('consentRequired', '/legal')).toBeNull();
});

test.each(['/legal/licenses', '/legal/license?name=react'])(
  '%s은 legal을 열 수 있는 곳에서만 엽니다(A200)',
  (location) => {
    for (const entry of entryStates) {
      expect(from(entry, location) === null).toBe(from(entry, '/legal') === null);
    }
  },
);

describe('프로필이 없는 상태', () => {
  test('온보딩으로 보냅니다', () => {
    expect(from('profileRequired', '/today')).toBe('/onboard-call');
    expect(from('profileRequired', '/login')).toBe('/onboard-call');
  });
  test.each([...onboardingSteps, '/legal', '/calc-basis'])('%s은 그대로 둡니다', (location) => {
    expect(from('profileRequired', location)).toBeNull();
  });
  // 다시 평가할 때의 위치가 login이 아니라 그 아래에 쌓인 화면일 수 있습니다.
  test.each(['/login', '/welcome'])(
    '로그인이 프로필을 저장하는 동안은 %s에 둡니다(A79)',
    (location) => {
      expect(
        entryRedirect({ entry: 'profileRequired', location, isLoginCompleting: true }),
      ).toBeNull();
    },
  );
  test('저장하는 중이어도 다른 갈래면 보냅니다', () => {
    expect(
      entryRedirect({ entry: 'consentRequired', location: '/login', isLoginCompleting: true }),
    ).toBe('/consent');
  });
});

test('이 기기의 알림이 정해지지 않았으면 notify-ask만 엽니다(A17)', () => {
  expect(from('notifyAskRequired', '/today')).toBe('/notify-ask');
  expect(from('notifyAskRequired', '/calc-basis')).toBe('/notify-ask');
  expect(from('notifyAskRequired', '/launch')).toBe('/notify-ask');
  expect(from('notifyAskRequired', '/notify-ask')).toBeNull();
});

describe('프로필이 있는 상태', () => {
  test.each(['/welcome', '/notify-ask', '/consent', ...onboardingSteps])(
    '끝난 갈래의 %s은 today로 보냅니다',
    (location) => {
      expect(from('ready', location)).toBe('/today');
    },
  );
  test.each(onboardingSteps)('%s은 수정 모드면 그대로 둡니다(A19)', (location) => {
    expect(from('ready', `${location}?mode=edit`)).toBeNull();
  });
  test.each(['/legal', '/calc-basis', '/event-edit?date=2026-10-20'])(
    '%s은 그대로 둡니다',
    (location) => {
      expect(from('ready', location)).toBeNull();
    },
  );
});

describe('launch를 떠날 때', () => {
  test('갈래의 첫 화면으로 보냅니다', () => {
    expect(from('signedOut', '/launch')).toBe('/welcome');
    expect(from('ready', '/launch')).toBe('/today');
    expect(from('profileRequired', '/launch')).toBe('/onboard-call');
  });

  test.each(['/calendar', '/today', '/onboard-call?mode=edit'])(
    '기억한 %s이 허용되면 query까지 그대로 갑니다',
    (pending) => {
      expect(leaveLaunch('ready', pending)).toBe(pending);
    },
  );

  test.each([
    ['signedOut', '/today', '/welcome'],
    ['notifyAskRequired', '/today', '/notify-ask'],
    ['ready', '/welcome', '/today'],
    ['ready', '/onboard-call', '/today'],
  ] as const)('%s에서 허용되지 않는 %s 대신 첫 화면으로 갑니다', (entry, pending, home) => {
    expect(leaveLaunch(entry, pending)).toBe(home);
  });

  test.each(['/auth/apple', '/launch', '/day-sheet'])(
    '기억한 %s은 page 화면이 아니라 첫 화면으로 갑니다',
    (pending) => {
      expect(leaveLaunch('ready', pending)).toBe('/today');
    },
  );

  test('launch가 아닌 곳에서는 기억한 목적지를 쓰지 않습니다', () => {
    expect(entryRedirect({ entry: 'ready', location: '/welcome', pending: '/calendar' })).toBe(
      '/today',
    );
  });
});

test.each([
  ['ready', '/today'],
  ['signedOut', '/welcome'],
] as const)('IA에 없는 경로는 %s의 첫 화면으로 보냅니다', (entry, home) => {
  expect(from(entry, '/auth/apple')).toBe(home);
  expect(from(entry, '/no-such-screen')).toBe(home);
});

const pages = iaScreens.filter(({ presentation }) => presentation === 'page');
test.each([null, ...entryStates])('%s에서 어느 화면에서 시작해도 멈춥니다', (entry) => {
  for (const { id } of pages) {
    const next = from(entry, `/${id}`);
    // 보낸 곳에서 다시 보내지 않으면 돌지 않습니다. launch는 한 번 더 갑니다.
    if (next !== null) expect(from(entry, next)).toBeNull();
  }
});
