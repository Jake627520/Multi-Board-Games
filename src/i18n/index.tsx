import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ORIGINAL_MESSAGES } from "./original-games";
import { htmlLang, isLocale, type Locale } from "./locale";

export type { Locale };
export { LOCALES, LOCALE_NATIVE_NAME, isLocale, showsLatinSubtitle, usesTraditionalChrome } from "./locale";
export { gameDescription, gameName } from "./games";

const STORAGE_KEY = "mbg-locale";

const MESSAGES = {
  "app.title": { "zh-Hant": "多棋類遊戲平台", en: "Multi Board Games", ja: "ボードゲーム集", ko: "보드게임 모음" },
  "app.home": { "zh-Hant": "← 回首頁 Home", en: "← Home", ja: "← ホーム", ko: "← 홈" },
  "app.language": { "zh-Hant": "語言", en: "Language", ja: "言語", ko: "언어" },
  "app.confirmNew": {
    "zh-Hant": "這個棋種有尚未結束的棋局，開新局會放棄它。確定要開新局嗎？",
    en: "This game has an unfinished session. Starting a new one discards it. Continue?",
    ja: "このゲームには終わっていない対局があります。新しく始めると、その対局は破棄されます。続けますか？",
    ko: "이 게임에 끝나지 않은 판이 있습니다. 새 판을 시작하면 그 판은 버려집니다. 계속할까요?",
  },
  "app.confirmSwitch": {
    "zh-Hant": "本局無法自動保存，切換遊戲會放棄目前棋局。確定要離開嗎？",
    en: "This session cannot be saved automatically. Switching games discards it. Leave?",
    ja: "この対局は自動保存できません。ゲームを切り替えると破棄されます。離れますか？",
    ko: "이 판은 자동 저장되지 않습니다. 게임을 바꾸면 버려집니다. 나갈까요?",
  },
  "app.confirmHome": {
    "zh-Hant": "本局無法自動保存，回首頁會放棄目前棋局。確定要離開嗎？",
    en: "This session cannot be saved automatically. Going home discards it. Leave?",
    ja: "この対局は自動保存できません。ホームへ戻ると破棄されます。離れますか？",
    ko: "이 판은 자동 저장되지 않습니다. 홈으로 가면 버려집니다. 나갈까요?",
  },
  "load.failed": { "zh-Hant": "{name} 無法載入", en: "{name} failed to load", ja: "{name} を読み込めませんでした", ko: "{name}을(를) 불러오지 못했습니다" },
  "load.body": {
    "zh-Hant": "這個棋種載入失敗，其他棋種仍可使用。",
    en: "This game failed to load. The others are still available.",
    ja: "このゲームの読み込みに失敗しました。ほかのゲームは使えます。",
    ko: "이 게임을 불러오지 못했습니다. 다른 게임은 그대로 쓸 수 있습니다.",
  },
  "load.retry": { "zh-Hant": "再試一次", en: "Try again", ja: "再試行", ko: "다시 시도" },
  "load.home": { "zh-Hant": "回首頁", en: "Home", ja: "ホーム", ko: "홈" },
  "load.loading": { "zh-Hant": "正在載入{name}", en: "Loading {name}", ja: "{name}を読み込み中", ko: "{name} 불러오는 중" },
  "load.ready": {
    "zh-Hant": "棋盤準備好就會出現。",
    en: "The board will appear when it is ready.",
    ja: "盤の準備ができ次第表示されます。",
    ko: "판이 준비되면 나타납니다.",
  },
  "home.lede": {
    "zh-Hant": "棋類、謎題、休閒、街機。選一種開始，或接續上一局。",
    en: "Board games, puzzles, casual games, and arcade games. Choose one, or resume the last one.",
    ja: "ボードゲーム、パズル、カジュアル、アーケード。ひとつ選んで始めるか、前回の続きから。",
    ko: "보드게임, 퍼즐, 캐주얼, 아케이드. 하나를 골라 시작하거나 지난 판을 이어 하세요.",
  },
  "home.resume": { "zh-Hant": "繼續上次的{name}", en: "Resume {name}", ja: "{name}の続き", ko: "{name} 이어하기" },
  "home.resumeCard": { "zh-Hant": "▶ 繼續未完成的棋局 Resume", en: "▶ Resume unfinished game", ja: "▶ 途中の対局を再開", ko: "▶ 끝나지 않은 판 이어하기" },
  "home.pvp": { "zh-Hant": "👥 雙人對戰", en: "Two Players", ja: "2人対戦", ko: "2인 대전" },
  "home.pvpEn": { "zh-Hant": "Two Players", en: "Two Players", ja: "Two Players", ko: "Two Players" },
  "home.pve": { "zh-Hant": "🤖 對戰電腦", en: "vs Computer", ja: "コンピュータ対戦", ko: "컴퓨터 대전" },
  "home.pveEn": { "zh-Hant": "vs Computer", en: "vs Computer", ja: "vs Computer", ko: "vs Computer" },
  "home.play": { "zh-Hant": "開始", en: "Play", ja: "スタート", ko: "시작" },
  "home.playEn": { "zh-Hant": "Play", en: "Play", ja: "Play", ko: "Play" },
  "home.solo": { "zh-Hant": "單人", en: "Solo", ja: "一人", ko: "혼자" },
  "home.two": { "zh-Hant": "雙人", en: "Two Players", ja: "二人", ko: "둘이" },
  "home.today": { "zh-Hant": "今日挑戰", en: "Daily", ja: "今日の挑戦", ko: "오늘의 도전" },
  "home.todayEn": { "zh-Hant": "Today", en: "Daily", ja: "Daily", ko: "Daily" },
  "home.rules": { "zh-Hant": "規則", en: "Rules", ja: "ルール", ko: "규칙" },
  "home.resumeAria": { "zh-Hant": "繼續未完成的{name} Resume", en: "Resume unfinished {name}", ja: "途中の{name}を再開", ko: "끝나지 않은 {name} 이어하기" },
  "home.newAria": { "zh-Hant": "{name}：開新局", en: "{name}: new game", ja: "{name}：新しい対局", ko: "{name}: 새 판" },
  "home.startAria": { "zh-Hant": "{name}：開始", en: "{name}: start", ja: "{name}：開始", ko: "{name}: 시작" },
  "home.chooseAria": { "zh-Hant": "{name}：選擇對手", en: "{name}: choose an opponent", ja: "{name}：相手を選ぶ", ko: "{name}: 상대 선택" },
  "home.playAria": { "zh-Hant": "開始 {name} Play", en: "Play {name}", ja: "{name}を始める", ko: "{name} 시작" },
  "home.twoAria": { "zh-Hant": "雙人 {name} Two Players", en: "Two players, {name}", ja: "{name}を二人で", ko: "{name} 둘이" },
  "home.pvpAria": { "zh-Hant": "雙人對戰 {name} Two Players", en: "Two players, {name}", ja: "{name}を2人対戦", ko: "{name} 2인 대전" },
  "home.pveAria": { "zh-Hant": "對戰電腦 {name} vs Computer", en: "Play {name} against the computer", ja: "{name}をコンピュータと対戦", ko: "{name} 컴퓨터 대전" },
  "status.turn": { "zh-Hant": "輪到：", en: "Turn:", ja: "手番：", ko: "차례:" },
  "status.thinking": { "zh-Hant": "（電腦思考中...）", en: "(Computer is thinking...)", ja: "（コンピュータが考え中...）", ko: "(컴퓨터가 생각 중...)" },
  "status.check": { "zh-Hant": "將軍！", en: "Check!", ja: "王手！", ko: "장군!" },
  "status.win": { "zh-Hant": "🎉 {player} 獲勝！", en: "🎉 {player} wins!", ja: "🎉 {player}の勝ち！", ko: "🎉 {player} 승리!" },
  "status.draw": { "zh-Hant": "🤝 雙方和局", en: "🤝 Draw", ja: "🤝 引き分け", ko: "🤝 무승부" },
  "status.undo": { "zh-Hant": "悔棋", en: "Undo", ja: "待った", ko: "무르기" },
  "status.reset": { "zh-Hant": "重新開始", en: "Restart", ja: "やり直す", ko: "다시 시작" },
  "status.undoReplay": { "zh-Hant": "復盤中無法悔棋，請先離開復盤", en: "Undo is disabled during replay.", ja: "再生中は待ったできません。先に再生を終了してください。", ko: "다시보기 중에는 무를 수 없습니다. 먼저 다시보기를 끝내세요." },
  "status.resetReplay": { "zh-Hant": "復盤中無法重新開始，請先離開復盤", en: "Restart is disabled during replay.", ja: "再生中はやり直せません。先に再生を終了してください。", ko: "다시보기 중에는 다시 시작할 수 없습니다. 먼저 다시보기를 끝내세요." },
  "status.replayHint": {
    "zh-Hant": "復盤中：悔棋與重新開始已停用，離開復盤後才能操作。",
    en: "Replay: undo and restart are disabled until you leave replay.",
    ja: "再生中：待ったとやり直しは使えません。再生を終了してから操作してください。",
    ko: "다시보기 중: 무르기와 다시 시작은 다시보기를 끝낸 뒤에 쓸 수 있습니다.",
  },
  "history.header": { "zh-Hant": "對局步譜（{count} 步）", en: "Moves ({count})", ja: "棋譜（{count}手）", ko: "기보 ({count}수)" },
  "history.replay": { "zh-Hant": " · 回放中", en: " · replaying", ja: " · 再生中", ko: " · 다시보기 중" },
  "replay.step": { "zh-Hant": "{current} / {total} 步", en: "{current} / {total}", ja: "{current} / {total}", ko: "{current} / {total}" },
  "switcher.label": { "zh-Hant": "選擇遊戲", en: "Choose a game", ja: "ゲームを選ぶ", ko: "게임 선택" },
  "switcher.aria": { "zh-Hant": "選擇棋類遊戲", en: "Choose a game", ja: "ゲームを選ぶ", ko: "게임 선택" },
  "sound.on": { "zh-Hant": "聲音開", en: "Sound on", ja: "音オン", ko: "소리 켜짐" },
  "sound.off": { "zh-Hant": "聲音關", en: "Sound off", ja: "音オフ", ko: "소리 꺼짐" },
  "sound.mute": { "zh-Hant": "關閉聲音 Mute", en: "Mute", ja: "消音", ko: "음소거" },
  "sound.unmute": { "zh-Hant": "打開聲音 Unmute", en: "Unmute", ja: "消音解除", ko: "음소거 해제" },
  "sound.volume": { "zh-Hant": "音量", en: "Volume", ja: "音量", ko: "음량" },
  "mode.pvp": { "zh-Hant": "👥 雙人對戰 (PvP)", en: "Two Players (PvP)", ja: "2人対戦 (PvP)", ko: "2인 대전 (PvP)" },
  "mode.pve": { "zh-Hant": "🤖 對戰電腦 (PvE)", en: "vs Computer (PvE)", ja: "コンピュータ対戦 (PvE)", ko: "컴퓨터 대전 (PvE)" },
  "mode.side": { "zh-Hant": "玩家執方：", en: "Your side:", ja: "あなたの側：", ko: "내 편:" },
  "ai.heading": { "zh-Hant": "電腦難度：", en: "Computer:", ja: "コンピュータ：", ko: "컴퓨터:" },
  "ai.l1": { "zh-Hant": "Level 1 (啟發式)", en: "Level 1 (heuristic)", ja: "レベル1（ヒューリスティック）", ko: "레벨 1 (휴리스틱)" },
  "ai.l2": { "zh-Hant": "Level 2 (Minimax)", en: "Level 2 (Minimax)", ja: "レベル2（Minimax）", ko: "레벨 2 (Minimax)" },
  "save.title": { "zh-Hant": "📁 本機存檔管理", en: "Local saves", ja: "端末のセーブ", ko: "기기 저장" },
  "save.placeholder": { "zh-Hant": "存檔備註名稱（可選）", en: "Save name (optional)", ja: "セーブ名（任意）", ko: "저장 이름 (선택)" },
  "save.empty": { "zh-Hant": "目前無本機存檔", en: "No local saves", ja: "セーブはまだありません", ko: "저장된 판이 없습니다" },
  "save.load": { "zh-Hant": "載入", en: "Load", ja: "読み込む", ko: "불러오기" },
  "save.delete": { "zh-Hant": "刪除", en: "Delete", ja: "削除", ko: "삭제" },
  "save.rename": { "zh-Hant": "改名", en: "Rename", ja: "名前変更", ko: "이름 바꾸기" },
  "save.renameBtn": { "zh-Hant": "重新命名", en: "Rename", ja: "名前を変更", ko: "이름 바꾸기" },
  "save.ok": { "zh-Hant": "確定", en: "OK", ja: "OK", ko: "확인" },
  "save.cancel": { "zh-Hant": "取消", en: "Cancel", ja: "キャンセル", ko: "취소" },
  "save.write": { "zh-Hant": "儲存目前局", en: "Save this game", ja: "この対局を保存", ko: "이 판 저장" },
  "error.heading": { "zh-Hant": "棋盤發生錯誤", en: "The board hit an error", ja: "盤でエラーが起きました", ko: "판에서 오류가 났습니다" },
  "error.retryLabel": { "zh-Hant": "開新局", en: "New game", ja: "新しい対局", ko: "새 판" },
  "replay.open": { "zh-Hant": "🎬 復盤回放本局", en: "Replay this game", ja: "この対局を再生", ko: "이 판 다시보기" },
  "confirm.discard": {
    "zh-Hant": "{action}會放棄目前尚未結束的棋局，已走的棋步與自動存檔都會清除。確定要繼續嗎？",
    en: "{action} discards the unfinished game, including moves and the autosave. Continue?",
    ja: "{action}すると、終わっていない対局の着手と自動セーブが消えます。続けますか？",
    ko: "{action}하면 끝나지 않은 판의 수와 자동 저장이 지워집니다. 계속할까요?",
  },
  "confirm.restart": { "zh-Hant": "重新開始", en: "Restart", ja: "やり直し", ko: "다시 시작" },
  "confirm.mode": { "zh-Hant": "切換對戰模式", en: "Changing the opponent", ja: "対戦相手の変更", ko: "상대 변경" },
  "confirm.side": { "zh-Hant": "更換執方", en: "Changing sides", ja: "持ち側の変更", ko: "편 변경" },
  "confirm.load": { "zh-Hant": "載入存檔", en: "Loading a save", ja: "セーブの読み込み", ko: "저장 불러오기" },
  "error.title": { "zh-Hant": "這個棋種的棋盤崩潰了", en: "This board crashed", ja: "この盤が停止しました", ko: "이 판이 멈췄습니다" },
  "error.body": {
    "zh-Hant": "這個棋種的棋盤崩潰了。為避免重新整理後又載入同一份壞存檔而反覆崩潰，已清除這個棋種的自動存檔（手動存檔不受影響）。",
    en: "This board crashed. Its autosave was cleared so a reload does not restore the broken session. Manual saves are unchanged.",
    ja: "この盤が停止しました。再読み込みで同じ壊れた対局が戻らないよう、このゲームの自動セーブを消しました。手動セーブはそのままです。",
    ko: "이 판이 멈췄습니다. 새로고침 뒤에도 같은 깨진 판이 돌아오지 않도록 이 게임의 자동 저장을 지웠습니다. 직접 저장한 판은 그대로입니다.",
  },
  "error.retry": { "zh-Hant": "重新開始這一局", en: "Start this game again", ja: "このゲームをやり直す", ko: "이 게임 다시 시작" },
  "tutorial.close": { "zh-Hant": "關閉", en: "Close", ja: "閉じる", ko: "닫기" },
  "tutorial.title": { "zh-Hant": "怎麼玩", en: "How to play", ja: "遊び方", ko: "하는 법" },
  "daily.banner": { "zh-Hant": "今日挑戰 {date}", en: "Daily challenge {date}", ja: "今日の挑戦 {date}", ko: "오늘의 도전 {date}" },
  "chess.white": { "zh-Hant": "白方", en: "White", ja: "白", ko: "백" },
  "chess.black": { "zh-Hant": "黑方", en: "Black", ja: "黒", ko: "흑" },
  "chess.promote": { "zh-Hant": "升變成", en: "Promote to", ja: "成る駒", ko: "승급" },
  "chess.checkmate": { "zh-Hant": "將死", en: "Checkmate", ja: "チェックメイト", ko: "체크메이트" },
  "chess.stalemate": { "zh-Hant": "逼和", en: "Stalemate", ja: "ステイルメイト", ko: "스테일메이트" },
  "chess.repetition": { "zh-Hant": "三次重複和局", en: "Threefold repetition", ja: "同一局面三回の引き分け", ko: "동형반복 무승부" },
  "chess.fifty": { "zh-Hant": "五十步和局", en: "Fifty-move draw", ja: "50手ルールの引き分け", ko: "50수 무승부" },
  "chess.material": { "zh-Hant": "子力不足和局", en: "Insufficient material", ja: "駒不足の引き分け", ko: "기물 부족 무승부" },
  "chess.boardAria": { "zh-Hant": "8x8 國際象棋盤", en: "Chess board, 8 by 8", ja: "八×八のチェス盤", ko: "8×8 체스판" },
  "go.black": { "zh-Hant": "黑棋", en: "Black", ja: "黒", ko: "흑" },
  "go.white": { "zh-Hant": "白棋", en: "White", ja: "白", ko: "백" },
  "go.pass": { "zh-Hant": "棄權", en: "Pass", ja: "パス", ko: "패스" },
  "go.score": { "zh-Hant": "黑 {black} · 白 {white} + 貼目 {komi}", en: "Black {black} · White {white} + {komi} komi", ja: "黒 {black} · 白 {white} + コミ {komi}", ko: "흑 {black} · 백 {white} + 덤 {komi}" },
  "go.boardAria": { "zh-Hant": "9x9 圍棋盤", en: "Go board, 9 by 9", ja: "九路の碁盤", ko: "9줄 바둑판" },
  "junqi.red": { "zh-Hant": "紅方", en: "Red", ja: "赤", ko: "빨강" },
  "junqi.black": { "zh-Hant": "黑方", en: "Black", ja: "黒", ko: "검정" },
  "junqi.auto": { "zh-Hant": "隨機佈陣", en: "Random setup", ja: "ランダム配置", ko: "무작위 배치" },
  "junqi.ready": { "zh-Hant": "佈置完成", en: "Ready", ja: "配置完了", ko: "배치 완료" },
  "junqi.handoff": { "zh-Hant": "請交給對方。對方準備好再看棋。", en: "Hand the device over. The other player should look only when ready.", ja: "端末を相手に渡してください。相手は準備ができてから見てください。", ko: "기기를 상대에게 넘기세요. 상대는 준비된 뒤에만 보세요." },
  "junqi.look": { "zh-Hant": "我準備好看棋", en: "I am ready to look", ja: "見る準備ができました", ko: "볼 준비가 됐습니다" },
  "junqi.pool": { "zh-Hant": "待佈的棋", en: "Pieces to place", ja: "未配置の駒", ko: "배치할 말" },
  "junqi.boardAria": { "zh-Hant": "軍棋盤", en: "Junqi board", ja: "陸軍棋の盤", ko: "육군기 판" },
  "junqi.hidden": { "zh-Hant": "暗子", en: "hidden", ja: "伏せ駒", ko: "숨긴 말" },
  "player.red": { "zh-Hant": "紅方", en: "Red", ja: "赤", ko: "빨강" },
  "player.black": { "zh-Hant": "黑方", en: "Black", ja: "黒", ko: "검정" },
  "player.white": { "zh-Hant": "白方", en: "White", ja: "白", ko: "흰색" },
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

export function messageKeys(): readonly MessageKey[] {
  return Object.keys(MESSAGES) as MessageKey[];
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
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : "zh-Hant";
  } catch {
    return "zh-Hant";
  }
}

export function I18nProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(readLocale);
  useEffect(() => {
    activeLocale = locale;
    document.documentElement.lang = htmlLang(locale);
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
