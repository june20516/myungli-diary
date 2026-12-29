export function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { resolve(String(reader.result).split(",")[1] ?? ""); };
    reader.onerror = () => { reject(reader.error ?? new Error("파일을 읽지 못함")); };
    reader.readAsDataURL(blob);
  });
}
