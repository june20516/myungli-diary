import type { QueryClient } from '@tanstack/react-query';

import type { AccountServices } from './account-services';
import type { EntryController } from './entry/entry-controller';

import type { ApiClient } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { TokenStore } from '@/core/api/token-store';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import { forgetReceived } from '@/core/query/query-client';
import { clearAccountData, type Database } from '@/core/storage/app-database';
import { createAccountDelete } from '@/features/account/application/account-delete';
import { createAccountMerge } from '@/features/account/application/account-merge';
import { createLoginMethods } from '@/features/account/application/login-methods';
import { createAccountLinkRepository } from '@/features/account/data/account-link-repository';
import type { Authenticate } from '@/features/auth/application/provider-authenticator';
import { profileCopyOptions, profileOptions } from '@/features/profile/application/profile-queries';

/** 로그인 수단, 계정 합치기, 계정 삭제 화면이 쓰는 것. */
export function createIdentityServices(options: {
  api: ApiClient;
  tokens: TokenStore;
  database: Database;
  client: QueryClient;
  entry: EntryController;
  authenticate: Authenticate;
  currentAccount: () => AccountServices | null;
  reporter: CrashReporter;
}) {
  const { api, tokens, database, client, entry, authenticate, currentAccount, reporter } = options;
  const links = createAccountLinkRepository(api);
  const loginMethods = createLoginMethods({ links, authenticate, client, reporter });
  const { queryKey: profileCopyKey } = profileCopyOptions(null);

  /** 합친 프로필을 받아 앱의 언어와 시간대를 맞춥니다. 받지 못하면 합치기 전 사본을 버립니다. */
  async function takeProfile({ hasProfile }: components['schemas']['Me']): Promise<void> {
    const account = currentAccount();
    const isTaken =
      account !== null &&
      hasProfile &&
      (await client.query(profileOptions(account.profile)).then(
        () => true,
        // 예상 밖 오류는 QueryClient가 보고합니다.
        () => false,
      ));
    if (!isTaken) await client.resetQueries({ queryKey: profileCopyKey });
  }

  /**
   * 계정 id가 그대로여도 기록과 프로필이 바뀌었으므로, 이 기기에 남은 것을 버리고 다시 받게 합니다. 프로필 사본은 새
   * 것이 올 때까지 둡니다. 비우면 그동안 화면이 기기 언어로 바뀝니다.
   */
  async function takeMerged(me: components['schemas']['Me']): Promise<void> {
    try {
      clearAccountData(database);
    } catch (error) {
      reportError(reporter, error);
    }
    void forgetReceived(client, { keep: [profileCopyKey, loginMethods.linked.queryKey] });
    void takeProfile(me);
    // 갈래를 계산하지 못해도 합치기는 끝났습니다. 오류는 진입 계산이 보고하고, 다음 계산이 맞춥니다.
    await entry.applyMe(me);
  }

  return {
    loginMethods,
    /** 합치기 화면을 열 때마다 하나씩 만듭니다. */
    createMerge: () => createAccountMerge({ links, authenticate, onMerged: takeMerged, reporter }),
    deleteAccount: createAccountDelete({ api, tokens, reporter }),
  };
}
