import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isConsentVersionMismatch } from '../application/consent-agreement';

import type { AppError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { openEnumValues } from '@/core/api/gen/schema';
import { isKnown } from '@/core/api/open-enum';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { FailureNotice } from '@/design/components/feedback/failure-notice';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import { CheckCard } from '@/design/components/input/check-row';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type ConsentDocument = components['schemas']['ConsentDocument'];

const knownDocuments = openEnumValues['ConsentDocument.document'];
type KnownDocument = (typeof knownDocuments)[number];

/** 필수 문서 동의(D50). 모두 체크해야 동의할 수 있고, 끝나면 진입 갈래가 다음 화면을 엽니다. */
export function ConsentForm({
  documents,
  onAgree,
  onView,
}: {
  /** 동의할 문서와 버전. 앱이 모르는 문서는 그리지도 보내지도 않습니다(A66). */
  documents: readonly ConsentDocument[];
  onAgree: (documents: ConsentDocument[]) => Promise<void>;
  /** 문서의 원문을 봅니다. */
  onView: () => void;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const [checked, setChecked] = useState<ReadonlySet<KnownDocument>>(new Set());
  const [failure, setFailure] = useState<AppError | null>(null);
  const { isSubmitting, submit } = useSubmit((error) => {
    setFailure(error);
    // 새로 받은 문서를 다시 확인하게 합니다.
    if (isConsentVersionMismatch(error)) setChecked(new Set());
  });

  const rows = documents.flatMap(({ document, version }) =>
    isKnown(knownDocuments, document) ? [{ document, version }] : [],
  );
  const isAllChecked = rows.length > 0 && rows.every(({ document }) => checked.has(document));

  function toggle(document: KnownDocument, isChecked: boolean): void {
    const next = new Set(checked);
    if (isChecked) next.add(document);
    else next.delete(document);
    setChecked(next);
  }

  function agree(): void {
    setFailure(null);
    void submit(() => onAgree(rows));
  }

  return (
    <OnboardingPageLayout
      actions={
        <>
          {failure && (
            <FailureNotice
              testID="consent.error"
              text={errorMessage(messages, failure)}
              style={styles.failure}
            />
          )}
          <PrimaryButton
            testID="consent.cta.agree"
            label={messages.consentCtaAgree}
            loading={isSubmitting}
            onPress={isAllChecked ? agree : undefined}
          />
        </>
      }
    >
      <AppText
        testID="consent.title.head"
        type="title"
        color={colors.textPrimary}
        accessibilityRole="header"
      >
        {messages.consentTitleHead}
      </AppText>
      <View style={styles.documents}>
        {rows.map(({ document }) => (
          <CheckCard
            key={document}
            slotId={`consent.required.label.${document}`}
            label={documentLabel(messages, document)}
            isChecked={checked.has(document)}
            onChange={
              isSubmitting
                ? undefined
                : (isChecked) => {
                    toggle(document, isChecked);
                  }
            }
            // 만 14세 확인은 원문 페이지가 없습니다(D127 ④).
            view={
              document === 'age_14' ? undefined : { label: messages.consentView, onPress: onView }
            }
          />
        ))}
      </View>
    </OnboardingPageLayout>
  );
}

const documentLabel = (messages: Messages, document: KnownDocument): string =>
  ({
    terms: messages.consentRequiredLabelTerms,
    privacy: messages.consentRequiredLabelPrivacy,
    age_14: messages.consentRequiredLabelAge,
  })[document];

const styles = StyleSheet.create({
  documents: { marginTop: space.s24, gap: space.s12 },
  failure: { marginBottom: space.s16 },
});
