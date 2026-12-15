# Change 019 Design: Plugin Manifest, Registry, and Runtime Adapters

## 1. What stays

三層架構不變：UI（`src/ui`）、Session / Persistence（`src/core/game/session.ts` 與 `src/core/persistence`）、各棋引擎（`src/games/<game>`）。

`GameEngine<State, Move, ViewState>` 繼續是回合制契約，也繼續是暗棋權威狀態與視角投影的契約。`GameSession`、存檔、復盤、`useGameSession` 的 AI 觀察路徑（暗棋收到 `projectView` 的結果）都不改。

`GameRegistry`（`src/core/game/registry.ts`）與 `createGameRegistry()` 維持同步的引擎表，既有測試繼續靠它。首頁不再向這張表要引擎物件。

## 2. Shape

不新增 `IGamePlugin`。一款棋不必實作一套所有 runtime 共用的方法。

```text
PluginManifest          靜態描述（首頁卡片不需要載入引擎）
        │
PluginRegistry          list / resolve / load
        │  load() 只拿回該棋自己的 GameEngine
        ▼
Runtime adapter         由 manifest.runtime 選擇，平台包上去
        ├── turn-based    { kind, engine }
        └── hidden-info   { kind, engine, observe }
```

`puzzle` 與 `realtime` 只存在於 `RuntimeKind`。Registry 在呼叫 loader 之前就拒絕它們。

各棋的註冊是 `{ manifest, load }`。`load` 的工作只有建立那款棋已經存在的引擎。Adapter 是平台的，不是棋種要去 implement 的介面。

| 棋種 | runtime | adapter 做的事 |
| --- | --- | --- |
| 中國象棋 | turn-based | 持有 `createXiangqiEngine()` |
| 五子棋 | turn-based | 持有 `createGomokuEngine()`（預設自由規則；棋盤仍按規則模式自己建引擎） |
| 暗棋 | hidden-info | 持有 `createBanqiEngine()`，`observe` 呼叫 `projectView`，並拒絕回傳權威局面物件本身 |

展示文案（名稱、中英簡介、盤面尺寸、latinName、accent）改由 manifest 持有，引擎從 manifest 讀取。首頁卡片與棋盤標題因此不會各寫一份。

## 3. Load lifecycle

狀態：`idle` → `loading` → `ready` 或 `failed`。

- 成功會快取。同一個 id 的進行中載入共用一個 Promise。
- 失敗會記在該 id 上。下一次 `load(id)` 會再試，不會把失敗永久卡死。
- `load` 與 `loadAll` 都不因單款失敗而 reject。同步拋錯與 rejected Promise 都收成 `{ ok: false, error }`。
- 未註冊的 id 同樣回傳失敗結果，不丟出。

殼層（`loadPlayableGame`）平行等待「插件 runtime」與「棋盤動態 import」。兩者任一失敗，都不掛上棋盤，改顯示該棋的錯誤與「再試一次 / 回首頁」。其他卡片與切換器仍用 manifest 清單，不依賴這次載入。

這只包住載入當下的例外。它擋不住無窮迴圈、也擋不住插件去改全域狀態或讀明文 localStorage。規格與程式註解都必須這樣寫，不能把它說成沙箱。

## 4. Lazy loading

`src/games/plugins.ts` 與 `src/ui/board-loader.ts` 使用動態 `import()`。`App` 不再靜態 import 三個引擎或三個棋盤，所以進入點不必先把三款棋的規則打進同一包。Vite 現有設定即可切 chunk，不改建置工具。

棋盤元件仍自己 `createXEngine()`。原因：五子棋的引擎跟規則模式綁在一起，而且現有棋盤測試是直接掛棋盤、不經過殼層。殼層的責任是「這款棋的 runtime 載入成功才把棋盤掛上」，不是把 session 搬進 App。

## 5. Capabilities

三款棋現在都聲明：`singlePlayer`、`localMultiplayer`、`ai`、`save`、`replay`、`undo`、`offline`。

- `offline` 的意思是對局不需要遊戲伺服器。沒有 service worker，也不把這件事說成 PWA。
- `hints` 是合法能力名稱，但三款棋都不聲明：平台沒有提示功能。
- 不聲明線上對戰。

`version` 使用目前平台版本 `0.6.0`。`category` 是 `board`。

## 6. Risks

- 殼層載入與棋盤內部會各建一次引擎。引擎沒有對局狀態，狀態仍在棋盤的 `GameSession`。多一次建置不改變規則。
- 進入棋盤多一個載入畫面。既有「點了立刻看到棋盤」的元件測試改為等待棋盤出現，斷言不變。
- 插件清單（manifest + engine loader）與棋盤 loader 是兩份對照。`loadPlayableGame` 對三個 id 的測試負責抓「只登記一邊」。
- 暗棋存檔仍是明文。hidden-info 只約束 UI 與 AI 的觀察物件。
