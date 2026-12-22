import { requireOptionalNativeModule } from 'expo';

const nativeModule = requireOptionalNativeModule<{ databaseDirectory: string }>('DatabaseBackup');

/** iOS에서 이 앱의 DB를 두는, 백업에서 뺀 폴더의 경로. iOS가 아니면 undefined입니다. */
export const iosDatabaseDirectory = nativeModule?.databaseDirectory;
