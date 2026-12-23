import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { type Answer, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, goTo, prepareFlowTest, press } from '../support/onboarding';

import { messagesByLanguage } from '@/core/l10n/messages';
import { SUPPORT_EMAIL } from '@/features/contact/model/inquiry';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const MESSAGE = 'contact.message.field';
const EMAIL = 'contact.email.field';
const SEND = 'contact.send.cta';
const INQUIRY = '결제한 광고 제거권이 보이지 않아요.';

beforeEach(() => {
  prepareFlowTest();
});
afterEach(endFlowTest);

async function openContact(answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  await goTo('settings');
  await press('settings.row.contact');
  return app;
}

async function fill({ message = INQUIRY, email = 'me@example.com' } = {}): Promise<void> {
  await fireEvent.changeText(screen.getByTestId(MESSAGE), message);
  await fireEvent.changeText(screen.getByTestId(EMAIL), email);
}

/** 첫 문의만 `failure`로 답하고, 받은 요청 키를 모읍니다. */
function failingFirst(failure: () => Response) {
  const keys: (string | null)[] = [];
  const answer: Answer = (request) => {
    if (pathOfRequest(request) !== '/v1/support/inquiries') return null;
    keys.push(request.headers.get('Idempotency-Key'));
    return keys.length === 1 ? failure() : null;
  };
  return { keys, answer };
}

test('안내, 함께 보내는 정보, 직접 보낼 주소를 보입니다', async () => {
  covers({ exits: ['settings>contact'], decisions: ['D102'] });
  await openContact();
  expectAppBarTitle('contact', ko.contactBarTitle);
  expect(screen.getByText(ko.contactIntroBody)).toBeTruthy();
  expect(screen.getByText(ko.contactAttachedNotice)).toBeTruthy();
  expect(screen.getByTestId('contact.address.note')).toHaveTextContent(
    ko.contactAddressNote({ email: SUPPORT_EMAIL }),
  );
  expect(screen.getByTestId('contact.address.note')).toHaveProp('selectable', true);
});

test('둘 다 적어야 보낼 수 있고, 메일 주소가 틀리면 보내지 않고 그 칸을 가리킵니다', async () => {
  const app = await openContact();
  expect(screen.getByTestId(SEND)).toBeDisabled();
  await fill({ message: '   ' });
  expect(screen.getByTestId(SEND)).toBeDisabled();
  await fill({ email: 'not-an-email' });
  await press(SEND);
  expect(screen.getByText(ko.contactEmailInvalid)).toBeTruthy();
  expect(app.server.requestsOf('createInquiry')).toHaveLength(0);
  await fill();
  expect(screen.queryByText(ko.contactEmailInvalid)).toBeNull();
});

test('기기 정보와 함께 보내고, 설정으로 돌아가 알립니다', async () => {
  covers({ exits: ['contact>settings'] });
  const app = await openContact();
  await fill({ email: ' me@example.com ' });
  await press(SEND);
  const [sent] = app.server.requestsOf('createInquiry');
  expect(sent?.body).toEqual({
    message: INQUIRY,
    replyEmail: 'me@example.com',
    appVersion: expect.any(String) as string,
    os: expect.any(String) as string,
    deviceModel: expect.any(String) as string,
  });
  expect(sent?.headers.get('Idempotency-Key')).toBeTruthy();
  expect(screen.queryByTestId('contact')).toBeNull();
  expect(screen).toHavePathname('/settings');
  expect(screen.getByText(ko.contactSentToast)).toBeTruthy();
});

describe('보내지 못하면', () => {
  test('쓴 글을 지키고, 그대로 다시 보내면 같은 키입니다', async () => {
    covers({ states: ['contact:error'] });
    const { keys, answer } = failingFirst(() => problemResponse(503, 'service.unavailable'));
    await openContact(answer);
    await fill();
    await press(SEND);
    expect(screen.getByText(ko.contactSendFailed)).toBeTruthy();
    expect(screen.getByTestId(MESSAGE)).toHaveProp('value', INQUIRY);
    await press(SEND);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(screen).toHavePathname('/settings');
  });

  test('글을 고쳐 보내면 새 키입니다', async () => {
    const { keys, answer } = failingFirst(() => problemResponse(503, 'service.unavailable'));
    await openContact(answer);
    await fill();
    await press(SEND);
    await fill({ message: '다른 문의입니다.' });
    await press(SEND);
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });

  test('server가 메일 주소를 거절하면 그 칸에 알립니다', async () => {
    const rejection = {
      ...{ status: 400, code: 'request.invalid', title: 'x', traceId: 't' },
      errors: [{ field: '/replyEmail', code: 'format' }],
    };
    const { answer } = failingFirst(
      () =>
        new Response(JSON.stringify(rejection), {
          status: 400,
          headers: { 'Content-Type': 'application/problem+json' },
        }),
    );
    await openContact(answer);
    await fill();
    await press(SEND);
    expect(screen.getByText(ko.contactEmailInvalid)).toBeTruthy();
    expect(screen.getByTestId('contact')).toBeTruthy();
  });
});
