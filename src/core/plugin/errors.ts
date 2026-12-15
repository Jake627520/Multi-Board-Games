/** 註冊期的 manifest 不合法。這是呼叫端的錯誤，不是某一款棋載入失敗。 */
export class PluginManifestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PluginManifestError";
  }
}

/**
 * 載入期的未知拋出轉成 Error。
 * 不把非 Error 的值字串化：那個值有可能是局面物件。
 */
export function toError(error: unknown): Error {
  if (error instanceof Error) return error;
  return new Error("Unknown plugin load error");
}
