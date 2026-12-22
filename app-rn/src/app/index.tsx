import { View } from 'react-native';

/** 화면을 옮기기 전까지 두는 빈 첫 화면입니다. */
export default function BlankScreen() {
  return <View style={{ flex: 1 }} testID="blank" />;
}
