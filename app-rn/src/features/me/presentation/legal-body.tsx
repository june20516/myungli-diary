import { use } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { legalDocumentUrl } from '../application/legal-links';

import type { components } from '@/core/api/gen/schema';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { reportError } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { openExternalBrowser } from '@/core/platform/external-browser';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { type AsyncState, failedWithoutValue } from '@/design/components/feedback/screen-state';
import { useToast } from '@/design/components/feedback/toast';
import { useLoadErrorToast } from '@/design/components/feedback/use-load-error-toast';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { space } from '@/design/tokens/gen/tokens';

type LegalLinks = components['schemas']['LegalLinks'];

/**
 * 약관과 정책(A61, D80). 문서는 화면 언어로 앱 밖 브라우저에서 엽니다. 주소를 받는 동안 두 문서 줄은 꺼지고, 받지
 * 못했으면 눌러 다시 받습니다.
 */
export function LegalBody({
  links,
  onReload,
  onOpenLicenses,
}: {
  links: AsyncState<LegalLinks>;
  onReload: () => unknown;
  onOpenLicenses: () => void;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const showToast = useToast();
  const reporter = use(CrashReporterContext);
  const openOnce = useSingleOpen();
  const { bottom } = useSafeAreaInsets();
  useLoadErrorToast(links.error);

  async function openDocument(address: string): Promise<void> {
    try {
      await openExternalBrowser(legalDocumentUrl(address, language));
    } catch (error) {
      if (reporter) reportError(reporter, error);
      showToast(messages.errorUnexpected);
    }
  }

  function pressOf(document: keyof LegalLinks): (() => void) | undefined {
    const address = links.data?.[document];
    if (address !== undefined) {
      return () => {
        openOnce(() => openDocument(address));
      };
    }
    return failedWithoutValue(links) ? () => void onReload() : undefined;
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.list, { paddingBottom: space.s24 + bottom }]}
    >
      <SettingsGroup>
        <SettingsRow
          testID="legal.row.terms"
          variant="navigate"
          label={messages.legalTermsLabel}
          onPress={pressOf('terms')}
        />
        <SettingsRow
          testID="legal.row.privacy"
          variant="navigate"
          label={messages.legalPrivacyLabel}
          onPress={pressOf('privacy')}
        />
        <SettingsRow
          testID="legal.row.licenses"
          variant="navigate"
          label={messages.legalLicensesLabel}
          onPress={onOpenLicenses}
        />
      </SettingsGroup>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.s20, paddingTop: space.s8 },
});
