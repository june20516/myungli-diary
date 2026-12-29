import { requireNativeModule } from 'expo';

/**
 * 같은 기기에 남은 Flutter 앱의 데이터를 읽습니다. 옛 파일과 옛 보안값은 고치거나 지우지 않습니다.
 * 강제 업데이트일부터 1개월 뒤 이 모듈을 지웁니다(계획 7-3).
 */
export interface FlutterData {
  /** DB를 마지막으로 고친 시각(unix 밀리초). 파일이 없으면 null입니다. */
  databaseModifiedAt(name: string): Promise<number | null>;
  /** DB를 임시 폴더에 복사하고 그 경로를 돌려줍니다. */
  copyDatabase(name: string): Promise<string>;
  /** `copyDatabase`가 만든 복사본을 지웁니다. */
  deleteDatabaseCopy(name: string): Promise<void>;
  /** 보안 저장소의 값. 없으면 null이고, 있는데 읽지 못하면 던집니다. */
  readSecureValue(key: string): Promise<string | null>;
}

export const deviceFlutterData = (): FlutterData => requireNativeModule<FlutterData>('FlutterData');
