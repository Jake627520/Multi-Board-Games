export function registerServiceWorker(): void {
  const env = (import.meta as ImportMeta & { env?: { PROD?: boolean; BASE_URL?: string } }).env;
  if (!env?.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    const base = env.BASE_URL || "./";
    navigator.serviceWorker.register(`${base}sw.js`).catch(() => {
      /* 註冊失敗時遊戲仍可在線上玩。離線只是少了快取。 */
    });
  });
}
