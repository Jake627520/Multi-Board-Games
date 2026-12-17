import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ORIGINAL_MESSAGES } from "./original-games";

export type Locale = "zh-Hant" | "en";

const STORAGE_KEY = "mbg-locale";

const MESSAGES = {
  "app.title": { "zh-Hant": "多棋類遊戲平台", en: "Multi Board Games" },
  "app.home": { "zh-Hant": "← 回首頁 Home", en: "← Home" },
  "app.language": { "zh-Hant": "English", en: "中文" },
  "app.confirmNew": {
    "zh-Hant": "這個棋種有尚未結束的棋局，開新局會放棄它。確定要開新局嗎？",
    en: "This game has an unfinished session. Starting a new one discards it. Continue?",
  },
  "app.confirmSwitch": {
    "zh-Hant": "本局無法自動保存，切換遊戲會放棄目前棋局。確定要離開嗎？",
    en: "This session cannot be saved automatically. Switching games discards it. Leave?",
  },
  "app.confirmHome": {
    "zh-Hant": "本局無法自動保存，回首頁會放棄目前棋局。確定要離開嗎？",
    en: "This session cannot be saved automatically. Going home discards it. Leave?",
  },
  "load.failed": { "zh-Hant": "{name} 無法載入", en: "{name} failed to load" },
  "load.body": {
    "zh-Hant": "這個棋種載入失敗，其他棋種仍可使用。",
    en: "This game failed to load. The others are still available.",
  },
  "load.retry": { "zh-Hant": "再試一次", en: "Try again" },
  "load.home": { "zh-Hant": "回首頁", en: "Home" },
  "home.lede": {
    "zh-Hant": "棋類、謎題、休閒、街機。選一種開始，或接續上一局。",
    en: "Board games, puzzles, casual games, and arcade games. Choose one, or resume the last one.",
  },
  "home.resume": { "zh-Hant": "繼續上次的{name}", en: "Resume {name}" },
  "home.resumeCard": { "zh-Hant": "▶ 繼續未完成的棋局 Resume", en: "▶ Resume unfinished game" },
  "home.pvp": { "zh-Hant": "👥 雙人對戰", en: "Two Players" },
  "home.pvpEn": { "zh-Hant": "Two Players", en: "Two Players" },
  "home.pve": { "zh-Hant": "🤖 對戰電腦", en: "vs Computer" },
  "home.pveEn": { "zh-Hant": "vs Computer", en: "vs Computer" },
  "home.play": { "zh-Hant": "開始", en: "Play" },
  "home.playEn": { "zh-Hant": "Play", en: "Play" },
  "home.solo": { "zh-Hant": "單人", en: "Solo" },
  "home.two": { "zh-Hant": "雙人", en: "Two Players" },
  "home.today": { "zh-Hant": "今日挑戰", en: "Daily" },
  "home.todayEn": { "zh-Hant": "Today", en: "Daily" },
  "home.rules": { "zh-Hant": "規則", en: "Rules" },
  "status.turn": { "zh-Hant": "輪到：", en: "Turn:" },
  "status.thinking": { "zh-Hant": "（電腦思考中...）", en: "(Computer is thinking...)" },
  "status.check": { "zh-Hant": "將軍！", en: "Check!" },
  "status.win": { "zh-Hant": "🎉 {player} 獲勝！", en: "🎉 {player} wins!" },
  "status.draw": { "zh-Hant": "🤝 雙方和局", en: "🤝 Draw" },
  "status.undo": { "zh-Hant": "悔棋", en: "Undo" },
  "status.reset": { "zh-Hant": "重新開始", en: "Restart" },
  "status.undoReplay": { "zh-Hant": "復盤中無法悔棋，請先離開復盤", en: "Undo is disabled during replay." },
  "status.resetReplay": { "zh-Hant": "復盤中無法重新開始，請先離開復盤", en: "Restart is disabled during replay." },
  "status.replayHint": {
    "zh-Hant": "復盤中：悔棋與重新開始已停用，離開復盤後才能操作。",
    en: "Replay: undo and restart are disabled until you leave replay.",
  },
  "history.header": { "zh-Hant": "對局步譜（{count} 步）", en: "Moves ({count})" },
  "history.replay": { "zh-Hant": " · 回放中", en: " · replaying" },
  "replay.step": { "zh-Hant": "{current} / {total} 步", en: "{current} / {total}" },
  "switcher.label": { "zh-Hant": "選擇遊戲", en: "Choose a game" },
  "switcher.aria": { "zh-Hant": "選擇棋類遊戲", en: "Choose a game" },
  "sound.on": { "zh-Hant": "聲音開", en: "Sound on" },
  "sound.off": { "zh-Hant": "聲音關", en: "Sound off" },
  "sound.mute": { "zh-Hant": "關閉聲音 Mute", en: "Mute" },
  "sound.unmute": { "zh-Hant": "打開聲音 Unmute", en: "Unmute" },
  "sound.volume": { "zh-Hant": "音量", en: "Volume" },
  "mode.pvp": { "zh-Hant": "👥 雙人對戰 (PvP)", en: "Two Players (PvP)" },
  "mode.pve": { "zh-Hant": "🤖 對戰電腦 (PvE)", en: "vs Computer (PvE)" },
  "mode.side": { "zh-Hant": "玩家執方：", en: "Your side:" },
  "ai.heading": { "zh-Hant": "電腦難度：", en: "Computer:" },
  "ai.l1": { "zh-Hant": "Level 1 (啟發式)", en: "Level 1 (heuristic)" },
  "ai.l2": { "zh-Hant": "Level 2 (Minimax)", en: "Level 2 (Minimax)" },
  "save.title": { "zh-Hant": "📁 本機存檔管理", en: "Local saves" },
  "save.placeholder": { "zh-Hant": "存檔備註名稱（可選）", en: "Save name (optional)" },
  "save.empty": { "zh-Hant": "目前無本機存檔", en: "No local saves" },
  "save.load": { "zh-Hant": "載入", en: "Load" },
  "save.delete": { "zh-Hant": "刪除", en: "Delete" },
  "save.rename": { "zh-Hant": "改名", en: "Rename" },
  "save.renameBtn": { "zh-Hant": "重新命名", en: "Rename" },
  "save.ok": { "zh-Hant": "確定", en: "OK" },
  "save.cancel": { "zh-Hant": "取消", en: "Cancel" },
  "save.write": { "zh-Hant": "儲存目前局", en: "Save this game" },
  "error.heading": { "zh-Hant": "棋盤發生錯誤", en: "The board hit an error" },
  "error.retryLabel": { "zh-Hant": "開新局", en: "New game" },
  "replay.open": { "zh-Hant": "🎬 復盤回放本局", en: "Replay this game" },
  "confirm.discard": {
    "zh-Hant": "{action}會放棄目前尚未結束的棋局，已走的棋步與自動存檔都會清除。確定要繼續嗎？",
    en: "{action} discards the unfinished game, including moves and the autosave. Continue?",
  },
  "confirm.restart": { "zh-Hant": "重新開始", en: "Restart" },
  "confirm.mode": { "zh-Hant": "切換對戰模式", en: "Changing the opponent" },
  "confirm.side": { "zh-Hant": "更換執方", en: "Changing sides" },
  "confirm.load": { "zh-Hant": "載入存檔", en: "Loading a save" },
  "error.title": { "zh-Hant": "這個棋種的棋盤崩潰了", en: "This board crashed" },
  "error.body": {
    "zh-Hant": "這個棋種的棋盤崩潰了。為避免重新整理後又載入同一份壞存檔而反覆崩潰，已清除這個棋種的自動存檔（手動存檔不受影響）。",
    en: "This board crashed. Its autosave was cleared so a reload does not restore the broken session. Manual saves are unchanged.",
  },
  "error.retry": { "zh-Hant": "重新開始這一局", en: "Start this game again" },
  "tutorial.close": { "zh-Hant": "關閉", en: "Close" },
  "tutorial.title": { "zh-Hant": "怎麼玩", en: "How to play" },
  "daily.banner": { "zh-Hant": "今日挑戰 {date}", en: "Daily challenge {date}" },
  "chess.white": { "zh-Hant": "白方", en: "White" },
  "chess.black": { "zh-Hant": "黑方", en: "Black" },
  "chess.promote": { "zh-Hant": "升變成", en: "Promote to" },
  "chess.checkmate": { "zh-Hant": "將死", en: "Checkmate" },
  "chess.stalemate": { "zh-Hant": "逼和", en: "Stalemate" },
  "chess.repetition": { "zh-Hant": "三次重複和局", en: "Threefold repetition" },
  "chess.fifty": { "zh-Hant": "五十步和局", en: "Fifty-move draw" },
  "chess.material": { "zh-Hant": "子力不足和局", en: "Insufficient material" },
  "go.black": { "zh-Hant": "黑棋", en: "Black" },
  "go.white": { "zh-Hant": "白棋", en: "White" },
  "go.pass": { "zh-Hant": "棄權", en: "Pass" },
  "go.score": { "zh-Hant": "黑 {black} · 白 {white} + 貼目 {komi}", en: "Black {black} · White {white} + {komi} komi" },
  "junqi.red": { "zh-Hant": "紅方", en: "Red" },
  "junqi.black": { "zh-Hant": "黑方", en: "Black" },
  "junqi.auto": { "zh-Hant": "隨機佈陣", en: "Random setup" },
  "junqi.ready": { "zh-Hant": "佈置完成", en: "Ready" },
  "junqi.handoff": { "zh-Hant": "請交給對方。對方準備好再看棋。", en: "Hand the device over. The other player should look only when ready." },
  "junqi.look": { "zh-Hant": "我準備好看棋", en: "I am ready to look" },
  "junqi.pool": { "zh-Hant": "待佈的棋", en: "Pieces to place" },
  "player.red": { "zh-Hant": "紅方", en: "Red" },
  "player.black": { "zh-Hant": "黑方", en: "Black" },
  "player.white": { "zh-Hant": "白方", en: "White" },
  ...ORIGINAL_MESSAGES,
} as const;

export type MessageKey = keyof typeof MESSAGES;

let activeLocale: Locale = "zh-Hant";

export function currentLocale(): Locale {
  return activeLocale;
}

export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const template: string = MESSAGES[key][locale];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

interface I18nValue {
  readonly locale: Locale;
  readonly setLocale: (locale: Locale) => void;
  readonly t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue>({
  locale: "zh-Hant",
  setLocale: () => undefined,
  t: (key, vars) => translate("zh-Hant", key, vars),
});

function readLocale(): Locale {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "zh-Hant";
  } catch {
    return "zh-Hant";
  }
}

export function I18nProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(readLocale);
  useEffect(() => {
    activeLocale = locale;
    document.documentElement.lang = locale === "en" ? "en" : "zh-Hant";
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      /* 隱私模式無法記住語言時，這一頁仍然用目前選擇。 */
    }
    return () => {
      activeLocale = "zh-Hant";
      document.documentElement.lang = "zh-Hant";
    };
  }, [locale]);
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => translate(locale, key, vars),
    }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
