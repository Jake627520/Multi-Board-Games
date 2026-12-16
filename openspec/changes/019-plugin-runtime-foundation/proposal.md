# Change Proposal: 019-plugin-runtime-foundation

Superseded for puzzle loading by change 023 and `openspec/specs/puzzle-runtime/spec.md`. This proposal still records the original decision: puzzle and realtime were names only.

## 1. Why

多棋類平台目前用一份封閉的 `GameId`、一個同步 `GameRegistry`，以及 `App.tsx` 裡另一張棋盤對照表，把中國象棋、五子棋、暗棋接進同一個殼層。三款棋都實作同一個 `GameEngine` 契約：象棋與五子棋是完全資訊的回合制，暗棋則在同一個契約上用 `projectView` 藏起未翻開的棋子。

2.0 要能依棋種接上不同的 runtime，而不是逼每一款棋去實作同一個萬能 plugin 介面。這個切片先把「這是哪一款棋、它屬於哪一種 runtime、載入失敗時怎麼停在那一款」立起來，並把現有三款棋接上去。行為（首頁卡片、棋盤、對戰模式、存檔、復盤、悔棋、AI 觀察）維持不變。

## 2. Goal

- 每一款已註冊的棋都有一份 Plugin Manifest：`id`、`name`、`version`、`category`、`runtime`、`capabilities`，以及首頁卡片已經在用的展示欄位。
- Plugin Registry 能列出 manifest、依 id 解析某一款，並執行載入生命週期。
- 載入生命週期只實作已經有消費者的兩種 runtime：
  - `turn-based`：中國象棋、五子棋。既有 `GameEngine` 就是這個契約，adapter 包住它，不取代它。
  - `hidden-info`：暗棋。adapter 的觀察入口必須走 `projectView`，不得把權威局面原樣交出去。
- `puzzle` 與 `realtime` 可以出現在 manifest 的 runtime 名稱裡，但這個切片不實作這兩種遊戲迴圈，也不加佔位棋種。
- 單一棋種載入失敗（同步丟出或 Promise 拒絕）只標記那一款，並在殼層顯示該棋的錯誤。其他棋種仍可列出、仍可進入。這是同一個執行緒上的錯誤隔離，不是安全沙箱。
- 在現有 Vite / React 設定下，棋盤與引擎以動態 `import()` 延遲載入，不重寫目錄、不改 `GameSession`。

## 3. Non-Goals

- 新棋種（Connect Four、Reversi、Checkers、Animal Chess、謎題、街機）。
- AI 搜尋升級（迭代加深、置換表、Zobrist、Web Worker）。
- 線上對戰、PWA、收藏、搜尋、統計。
- 把目錄重構成 `src/app`、`src/platform`、`src/ai`。
- 改規則、AI 強度或存檔格式。暗棋的 localStorage 存檔仍是明文；hidden-info runtime 不表示存檔是保密的。
- 實作 puzzle 或 realtime 的遊戲迴圈，或為它們加入佔位棋。
- 把同一執行緒的 try/catch 做成沙箱、iframe 或獨立 realm。

## 4. Acceptance Checks

1. 象棋、五子棋、暗棋各有一份通過驗證的 manifest，欄位含 id、name、version、category、runtime、capabilities；展示文案與既有引擎一致。
2. Registry 依註冊順序列出這三份 manifest，並能依 id 解析。
3. 不合法的 manifest 在註冊時被拒絕，且不會留下半筆註冊。
4. 載入結果：象棋與五子棋是 `turn-based`，暗棋是 `hidden-info`。兩種 adapter 不是同一個要求所有方法的介面。
5. 暗棋 hidden-info 觀察結果不含未翻開棋子的 `player`、`type`、`rank`，且不是權威局面物件本身。
6. `puzzle` 與 `realtime` 是合法的 runtime 名稱；載入它們會失敗，且不會呼叫該筆 loader（沒有遊戲迴圈）。
7. 單一棋種載入失敗不會讓 `loadAll` 丟出，也不會阻止其他棋種載入；殼層顯示該棋的錯誤，首頁與其餘棋種仍可使用。
8. 既有 `GameRegistry` / `GameEngine` 契約、存檔格式，以及首頁、對戰模式、棋盤、復盤、悔棋、AI 觀察的既有測試保持通過。
