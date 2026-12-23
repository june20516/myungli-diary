import { useRouter } from 'expo-router';
import { useState } from 'react';

import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { haptics } from '@/design/interaction/haptics';
import { ContactForm } from '@/features/contact/presentation/contact-form';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';

export default function ContactRoute() {
  const { contactBarTitle } = useMessages();
  return (
    <InnerPage screenId="contact" title={contactBarTitle}>
      <AccountScreen>{(account) => <Contact account={account} />}</AccountScreen>
    </InnerPage>
  );
}

function Contact({ account: { inquiries } }: { account: AccountServices }) {
  const router = useRouter();
  const [send] = useState(inquiries.createSender);
  return (
    <ContactForm
      onSend={async (inquiry) => {
        await send(inquiry);
        haptics.light();
        inquiries.sentNotice.leave();
        // 구매 내역에서 열었어도 설정으로 갑니다(V55).
        router.dismissTo(pathOf('settings'));
      }}
    />
  );
}
