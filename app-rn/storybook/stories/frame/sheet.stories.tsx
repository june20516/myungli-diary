import { View } from 'react-native';

import { Box, story } from '../../story';

import { PrimaryButton } from '@/design/components/action/primary-button';
import type { SheetSize } from '@/design/components/frame/sheet';
import { useSheets } from '@/design/components/frame/sheet-host';
import { AppText } from '@/design/text/app-text';

export default { title: '화면 틀/sheet' };

const Sentence = ({ children }: { children: string }) => (
  <View style={{ alignItems: 'center', paddingVertical: 16 }}>
    <AppText type="bodyUi">{children}</AppText>
  </View>
);

function Content() {
  const sheets = useSheets();
  return (
    <>
      <Sentence>시트 내용</Sentence>
      <PrimaryButton
        variant="quiet"
        label="더 깊이"
        onPress={() => {
          void sheets.open({
            size: 'half',
            label: '더 깊이',
            content: () => <Sentence>한 단계 더 깊이(sheet.stack)</Sentence>,
          });
        }}
      />
    </>
  );
}

function Opener({ size }: { size: SheetSize }) {
  const sheets = useSheets();
  const label = `${size} 시트 열기`;
  return (
    <Box>
      <PrimaryButton
        label={label}
        onPress={() => {
          void sheets.open({ size, label, content: () => <Content /> });
        }}
      />
    </Box>
  );
}

export const Half = story('half · 안에서 한 겹 더', () => <Opener size="half" />);
export const Full = story('full', () => <Opener size="full" />);
