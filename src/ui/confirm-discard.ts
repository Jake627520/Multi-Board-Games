import { currentLocale, translate } from "../i18n";

/**
 * 破壞性操作（重新開始 / 切模式 / 換執方 / 換規則）的共用確認。
 *
 * 只在「對局進行中」才問：有棋譜且尚未結束。已結束的對局沒有東西可丟
 * （自動存檔在結束時就清掉了，與 App 離開確認用同一個判準），
 * 對一局下完的棋問「確定要放棄嗎」是不實的警告。
 */
const ACTION_KEYS = {
  重新開始: "confirm.restart",
  切換對戰模式: "confirm.mode",
  更換執方: "confirm.side",
  載入存檔: "confirm.load",
  更換先後手: "confirm.first",
  更換規則模式: "confirm.rules",
} as const;

export function confirmDiscardGame(inProgress: boolean, action: string): boolean {
  if (!inProgress) return true;
  const key = ACTION_KEYS[action as keyof typeof ACTION_KEYS];
  const locale = currentLocale();
  const phrase = key ? translate(locale, key) : action;
  return window.confirm(translate(locale, "confirm.discard", { action: phrase }));
}
