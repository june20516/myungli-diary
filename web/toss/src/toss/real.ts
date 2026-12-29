// 토스 SDK를 부르는 유일한 파일입니다(eslint가 다른 곳의 import를 막음).
import { Clipboard, Device, Environment, File, IAP, Share, Storage, User, getPlatformOS } from "@apps-in-toss/web-framework";
import { APP_NAME } from "../config.ts";
import { purchaseFailure } from "./errors.ts";
import type { PurchaseResult, TossPort } from "./port.ts";

const PURCHASE_FEATURES = [IAP.getProductItemList, IAP.createOneTimePurchaseOrder, IAP.getPendingOrders, IAP.completeProductGrant];

function purchase(sku: string, grant: (orderId: string) => Promise<boolean>): Promise<PurchaseResult> {
  return new Promise((resolve) => {
    let release: (() => void) | undefined;
    const finish = (result: PurchaseResult) => {
      resolve(result);
      release?.();
      release = undefined;
    };
    release = IAP.createOneTimePurchaseOrder({
      options: { sku, processProductGrant: ({ orderId }) => grant(orderId) },
      onEvent: ({ data }) => { finish({ ok: true, orderId: data.orderId }); },
      onError: (error) => { finish({ ok: false, reason: purchaseFailure(error) }); },
    });
  });
}

export const realToss: TossPort = {
  authCode: async () => (await User.createAnonymousKeyAuthCode()).code,
  canPurchase: () => PURCHASE_FEATURES.every((feature) => feature.isSupported()),
  products: async () => {
    const { products } = await IAP.getProductItemList();
    return products.map(({ sku, displayName, displayAmount }) => ({ sku, displayName, displayAmount }));
  },
  purchase,
  pendingOrders: async () => (await IAP.getPendingOrders()).orders.map(({ orderId, sku }) => ({ orderId, sku })),
  completeGrant: async (orderId) => {
    if (!(await IAP.completeProductGrant({ params: { orderId } }))) throw new Error("토스가 지급 완료를 받지 않음");
  },
  storage: { get: Storage.getItem, set: Storage.setItem, remove: Storage.removeItem },
  share: async (text) => {
    const link = await Share.createLink({ path: `intoss://${APP_NAME}` });
    await Share.sendMessage({ message: `${text}\n${link}` });
  },
  saveFile: async ({ base64, name, mimeType }) => {
    // 오래된 토스 앱은 오류 없이 아무 일도 하지 않습니다.
    if (!File.saveBase64.isSupported()) throw new Error("파일을 저장할 수 없는 토스 앱");
    await File.saveBase64({ data: base64, fileName: name, mimeType });
  },
  copyText: (text) => Clipboard.setText(text),
  platform: getPlatformOS,
  openUrl: (url) => Device.openURL(url),
  openAppUpdate: async () => { await Environment.openAppUpdateDialog(); },
};
