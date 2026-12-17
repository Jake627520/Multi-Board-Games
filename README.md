# Multi Board Games Platform（多棋類遊戲平台）

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/Jake627520/Multi-Board-Games/actions/workflows/ci.yml/badge.svg)](https://github.com/Jake627520/Multi-Board-Games/actions/workflows/ci.yml)
[![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-success.svg)](https://jake627520.github.io/Multi-Board-Games/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tests-vitest-brightgreen.svg)](tests/)
[![Version](https://img.shields.io/badge/Version-0.6.0-orange.svg)](package.json)

**[繁體中文](#繁體中文) | [简体中文](#简体中文) | [English](#english)**

---

## 繁體中文

高可擴充的多棋類抽象對弈平台，嚴格遵循三層解耦架構（UI 層、Core Session / Persistence 層、Game Engine 規則層）。全專案**零外部二進位素材**、**零傳染性依賴**，以規格導向（OpenSpec）與測試驅動（TDD）打造。

---

### 🌐 線上遊玩（Live Demo）

可以直接在瀏覽器線上遊玩本平台（GitHub Pages 自動部署）：
👉 **[https://jake627520.github.io/Multi-Board-Games/](https://jake627520.github.io/Multi-Board-Games/)**

---

### 🎮 目前支援棋種與功能

- **中國象棋 (Xiangqi)**：完整傳統規則（含將軍、困斃、長將判負、三次重複和棋、自然限招等）與中文傳統記譜，PvE 支援 Level 1（單層啟發式）與 Level 2（2-ply Minimax + Alpha-Beta 剪枝 + 走法排序，排序後的局面直接沿用）AI 切換。
- **五子棋 (Gomoku)**：$15 \times 15$ 棋盤，支援自由規則 (Freestyle) 與黑方禁手規則（三三、四四、長連禁手，成五優先；白方無禁手），具備精確五連金光高亮與 Level 2 Minimax（含鄰近剪枝、Alpha-Beta，以及根節點共用的 ε 視窗）AI。
- **半盤暗棋 (Banqi)**：$4 \times 8$ 隨機洗牌佈局，首翻決定執色、階級相剋、兵吃將、炮跳吃，具備完整的非完全資訊隱藏機制，PvE 支援 Level 1（進取：四次可見局面取樣後見子就吃）與 Level 2（穩健：只吃划算的子、避開明子與隔子炮）AI；Level 2 明顯較強，由配對對打測試守門。
- **黑白棋 (Reversi)**：$8 \times 8$ 標準開局。落子必須夾住並翻轉對方，無子可下則虛手，雙方都不能下時以子數分勝負（同數和局）。PvP 與 PvE；Level 1 為角邊位置評估，Level 2 為同一評估的 Minimax + Alpha-Beta。
- **四子棋 (Connect Four)**：$7 \times 6$。紅先，棋子落入該欄最低空位；橫、直、斜連四勝，滿盤未連則和。不抽出底子。PvE 的 Level 1 是一手視窗評估，Level 2 是深度 5 的 Minimax + Alpha-Beta。後手用黑子代替常見的黃子。
- **跳棋 (Chinese Checkers)**：標準 121 洞星盤，兩人對角（紅在下、先行）。一步走鄰洞，或連跳過相鄰棋子，跳可轉彎、可停。走滿對面十洞者勝。子進目標角後仍可離開。Level 1 看距離，Level 2 搜兩層。
- **鬥獸棋 (Jungle)**：$7 \times 9$，八獸有序，棋子都看得到。黑方先走，對應通行規則裡的藍方。鼠在陸上能吃象，獅虎可跳河，走入對方獸穴勝，無步可走負。Level 1 是子力與距離，Level 2 搜三層。
- **國際象棋 (Chess)**：白先。含王車易位、吃過路兵、升變、將軍、將死、逼和，以及三次重複、五十步、子力不足和局（條件成立即由棋盤宣布）。規則在本專案實作，不另加棋規套件。Level 1 是子力，Level 2 是深度 2、有節點上限的 Minimax。
- **圍棋 (Go)**：9 路，黑先。禁自殺、位置超劫。連棄兩手後以中國規則面積計分，白貼 7.5 目。不自動判斷死子。Level 1 是一手啟發式，Level 2 只對少數候選再看一手。
- **軍棋 (Junqi)**：兩人陸戰棋。軍旗入大本營、地雷限後兩排、炸彈不放前線、行營留空。暗子只給主人與投影；電腦只看得到自己的棋與已暴露的敵子。奪旗勝。
- **離線與語言**：可安裝的 PWA（相對路徑 service worker，配合 GitHub Pages）。介面預設繁體中文，可切換英文。每款遊戲有規則說明；2048、踩地雷、數獨、翻牌配對與猜字有依日期固定的今日挑戰。
- **雙人與電腦對戰**：支援本地雙人輪流（PvP）與單人對電腦（PvE，可自選先後手與難度，具備即時思考延遲）。
- **通用視角解耦 (Generic Player View)**：核心層實質分離權威全狀態（Authoritative Full State）與安全視角（ViewState），玩家看到的畫面與 AI 收到的輸入都不含未翻開棋子的兵種與陣營；權威狀態（以及存檔）本身必然包含，那是遊戲運作所需。
- **版本化存檔與管理 (Save Manager)**：
  - 支援本機存檔（GameSaveEnvelope v2，含完整棋譜；v1 舊檔仍可載入）與重放校驗。
  - 提供本機存檔管理面板：一鍵儲存（自訂名稱）、載入、重新命名、刪除與容量保護（每遊戲上限 20 筆）。
- **視覺化復盤回放 (Replay Controls)**：
  - 支援步譜單步前進/後退、進度滑桿拖曳跳轉、步譜項目點選跳轉。
  - 支援自動播放與 3 檔播放速度切換（慢 1.2s / 正常 0.8s / 快 0.4s），回放期間 AI 與操作安全互斥。
- **古典水墨視覺體系**：宣紙暖調底色、朱砂與水墨對比、雙層圓章象棋子與行楷楚河漢界；字體採用開源 Web 字型（Ma Shan Zheng / Noto Serif TC / Noto Sans TC，皆 OFL-1.1），無任何打包二進位素材。

---

### 🚀 快速一鍵啟動

### macOS / Linux
執行一鍵啟動腳本（自動檢查安裝依賴並啟動）：
```bash
./start-game.sh
```

### Windows
雙擊根目錄下的 `start-game.bat`，或在命令提示字元中執行：
```bat
start-game.bat
```

### 手動啟動

需要 **Node.js 22.12 以上**（CI 使用 Node.js 22，見 `.nvmrc`）。

```bash
npm install
npm run dev
```

瀏覽器訪問：`http://localhost:5173` 即可遊玩。Vite 沒有改連接埠，這是預設位址。

---

### 🧪 驗證與自動化測試

單元、整合與端對端測試都沒有被跳過的案例。`npm install` / `npm ci` 仍可能印出上游依賴的 deprecation 警告（目前是 jsdom 帶入的 `whatwg-encoding`）；那不是測試失敗。

```bash
# 單元與整合測試（Vitest；不含瀏覽器端對端）
npm run test

# 瀏覽器端對端測試（Playwright）。CI 會跑 Chromium 與 WebKit。
# 首次需要：npx playwright install --with-deps chromium webkit
npm run test:e2e

# TypeScript 靜態型別檢查
npx tsc --noEmit

# 生產環境打包（會再跑一次 tsc --noEmit，然後 vite build）
npm run build
```

---

### 🏛️ 系統架構圖

```text
                    Game Platform
                         │
              ┌──────────┴──────────┐
              │                     │
         Full State              View State
              │                     │
        Trusted Boundary       Public Boundary
              │                     │
       ┌──────┼──────┐        ┌─────┼──────┐
       │      │      │        │     │      │
      Save   Undo  Trusted   UI  Export  Public
                    Replay              Replay
```

### 原始碼目錄結構

```text
src/
├── main.tsx           # 進入點
├── App.tsx            # 平台殼層
├── styles.css         # 水墨樣式（倉庫內無二進位圖）
├── core/
│   ├── ai/            # 通用 AI 抽象介面 (AiPlayer) 與可注入亂數
│   ├── game/          # GameEngine、GameSession、GameRegistry
│   └── persistence/   # SaveManager、ReplayManager、Serialization Policy、本機存檔與自動存檔
├── games/
│   ├── banqi/         # 暗棋引擎、規則、視角投影 (projectBanqiView)
│   ├── gomoku/        # 五子棋引擎、規則、Level 1/2 AI、座標記譜
│   ├── reversi/       # 黑白棋引擎、規則、Level 1/2 AI、座標記譜
│   ├── connect4/      # 四子棋引擎、規則、Level 1/2 AI
│   ├── chinese-checkers/ # 跳棋引擎、規則、Level 1/2 AI
│   ├── jungle/        # 鬥獸棋引擎、規則、Level 1/2 AI
│   ├── xiangqi/       # 象棋引擎、規則、Level 1/2 AI、中文記譜
│   ├── shared/        # 跨棋種共用：FEN 式盤面編碼、棋子代碼、緊湊欄位、局面雜湊
│   └── registry.ts    # 遊戲註冊中心（註冊象棋、五子棋、暗棋、黑白棋、四子棋、跳棋、鬥獸棋）
└── ui/
    ├── XiangqiBoard.tsx   # 象棋盤（GomokuBoard、BanqiBoard 在 components/）
    ├── components/    # 棋盤與側欄 (GameHome, BoardSidePanel, SaveManagerPanel, ReplayControls…)
    ├── hooks/         # useGameSession、useCoarsePointer、useTapConfirmPlacement
    ├── board-props.ts
    ├── confirm-discard.ts
    ├── last-game.ts
    ├── move-cells.ts
    └── saved-ui.ts
```

---

### License & IP（授權與合規聲明）

- **專案授權**：[MIT License](LICENSE) (c) 2026 Jake627520
- **法律告示**：[NOTICE.md](NOTICE.md)（傳統棋類規則屬公有領域，本專案聲明零二進位素材）
- **第三方套件依賴**：[docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md)（直接依賴全數為 MIT / Apache-2.0；間接依賴皆為寬鬆授權：MIT / MIT-0 / ISC / BSD / Apache-2.0，另有一筆僅開發期使用的 CC-BY-4.0 相容性資料集）
- **智慧財產政策**：[docs/COPYRIGHT_POLICY.md](docs/COPYRIGHT_POLICY.md)

---

## 简体中文

基于 TypeScript 构建的多棋类对弈平台，严格遵循三层解耦架构（UI 层、Core Session / Persistence 层、Game Engine 规则层）。全项目零外部二进制素材、零传染性开源依赖，以规格导向（OpenSpec）与测试驱动（TDD）开发。

### 🌐 在线试玩（Live Demo）

可通过浏览器直接在线游玩（GitHub Pages 自动部署）：  
👉 **[https://jake627520.github.io/Multi-Board-Games/](https://jake627520.github.io/Multi-Board-Games/)**

### 🎮 支持棋种与功能

- **中国象棋 (Xiangqi)**：完整传统规则（含将军、困毙、长将判负、三次重复和棋、自然限招等）与标准中文记谱；PvE 支持 Level 1（启发式）与 Level 2（2-ply Minimax + Alpha-Beta 剪枝 + 走法排序，排序后的局面直接沿用）AI。
- **五子棋 (Gomoku)**：$15 \times 15$ 棋盘，支持无禁手自由规则 (Freestyle) 与黑方禁手规则（三三、四四、长连禁手，成五优先；白方无禁手），具备获胜五连高亮与 Level 2 Minimax（邻域搜索剪枝、Alpha-Beta，以及根节点共用的 ε 窗口）AI。
- **半盘暗棋 (Banqi)**：$4 \times 8$ 随机洗牌布局，首翻定色、阶级相克、兵吃将、炮跳吃，具备严格的不完全信息隐藏机制；PvE 支持 Level 1（进取：四次可见局面取样）与 Level 2（稳健：避开明子与隔子炮）AI；Level 2 明显更强，由配对对打测试守门。
- **黑白棋 (Reversi)**：$8 \times 8$ 标准开局。落子必须夹住并翻转对方，无子可下则虚手，双方都不能下时以子数分胜负（同数和棋）。PvP 与 PvE；Level 1 为角边位置评估，Level 2 为同一评估的 Minimax + Alpha-Beta。
- **四子棋 (Connect Four)**：$7 \times 6$。红先，棋子落入该列最低空位；横、直、斜连四胜，满盘未连则和。不抽出底子。Level 1 是一手窗口评估，Level 2 是深度 5 的 Minimax + Alpha-Beta。后手用黑子代替常见的黄子。
- **跳棋 (Chinese Checkers)**：标准 121 洞星盘，两人对角（红在下、先行）。一步走邻洞，或连跳过相邻棋子。走满对面十洞者胜。Level 1 看距离，Level 2 搜两层。
- **斗兽棋 (Jungle)**：$7 \times 9$，八兽有序，棋子可见。黑方先走，对应通行规则里的蓝方。鼠在陆上能吃象，狮虎可跳河，走入对方兽穴胜，无步可走负。Level 1 是子力与距离，Level 2 搜三层。
- **国际象棋 (Chess)**：白先。含王车易位、吃过路兵、升变、将军、将死、逼和，以及三次重复、五十步、子力不足和局。规则在本仓库实现。Level 1 是子力，Level 2 是有节点上限的两层搜索。
- **围棋 (Go)**：9 路，黑先。禁自杀、位置超劫。连弃两手后按中国规则数面积，白贴 7.5 目。不自动判断死子。
- **军棋 (Junqi)**：两人陆战棋。军旗进大本营，地雷只放后两排，炸弹不放前线。暗子不进入对手画面，电脑也读不到未暴露的敌方阶级。夺旗胜。
- **离线与语言**：可安装的 PWA，资源路径相对，以配合 GitHub Pages。界面默认繁体中文，可切换英文。每款游戏有规则说明；2048、扫雷、数独、翻牌与猜词有按日期固定的每日挑战。
- **对战模式**：支持本地双人轮流（PvP）与人机对战（PvE，支持先后手、难度选择及思考延迟模拟）。
- **通用视角隔离 (Generic Player View)**：核心层解耦权威全状态（Full State）与玩家安全视角（ViewState），玩家看到的画面与 AI 收到的输入都不含未翻开棋子的兵种与阵营；权威状态（以及存档）本身必然包含，那是游戏运作所需。
- **版本化存档管理 (Save Manager)**：
  - 本地存档（GameSaveEnvelope v2，含完整棋谱；v1 旧档仍可加载）与重放校验。
  - 存档管理面板：支持保存、读取、重命名、删除与容量保护（单游戏上限 20 条）。
- **复盘回放控制 (Replay Controls)**：
  - 支持单步前进/后退、进度条拖拽跳转、历史步谱项点击跳转。
  - 支持自动播放与 3 档调速（0.4s / 0.8s / 1.2s），回放期间锁定走子操作与 AI 计算。
- **水墨视觉风格**：宣纸底色、朱砂与水墨对标、双层圆印棋子，字体均使用开源 Web 字体（OFL-1.1），无任何打包二进制图片资源。

### 🚀 快速启动

#### macOS / Linux
运行一键启动脚本（自动检查依赖并启动）：
```bash
./start-game.sh
```

#### Windows
双击根目录下的 `start-game.bat`，或在命令行运行：
```bat
start-game.bat
```

#### 手动运行

需要 **Node.js 22.12 以上**（CI 使用 Node.js 22，见 `.nvmrc`）。

```bash
npm install
npm run dev
```
本地访问：`http://localhost:5173`。Vite 未改端口，这是默认地址。

### 🧪 测试与验证

单元、集成与端到端测试都没有被跳过的用例。`npm install` / `npm ci` 仍可能打印上游依赖的 deprecation 警告（目前来自 jsdom 带入的 `whatwg-encoding`）；那不是测试失败。

```bash
# 单元与集成测试（Vitest；不含浏览器端到端）
npm run test

# 浏览器端到端测试（Playwright）。CI 会跑 Chromium 与 WebKit。
# 首次需要：npx playwright install --with-deps chromium webkit
npm run test:e2e

# 静态类型检查
npx tsc --noEmit

# 生产环境打包（会再跑一次 tsc --noEmit，然后 vite build）
npm run build
```

### 📄 许可与合规

- **项目许可**：[MIT License](LICENSE) © 2026 Jake627520
- **法律告示**：[NOTICE.md](NOTICE.md)（传统棋类规则属公有领域，本项目声明零二进制素材）
- **第三方依赖**：[docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md)（直接依赖全部为 MIT / Apache-2.0；间接依赖均为宽松许可：MIT / MIT-0 / ISC / BSD / Apache-2.0，另有一项仅开发期使用的 CC-BY-4.0 兼容性数据集）
- **知识产权政策**：[docs/COPYRIGHT_POLICY.md](docs/COPYRIGHT_POLICY.md)

---

## English

A decoupled, extensible board game platform written in TypeScript, strictly adhering to a three-tier architecture (UI layer, Core Session / Persistence layer, and Game Engine rule layer). Zero external binary assets, zero restrictive dependencies, built with OpenSpec and Test-Driven Development (TDD).

### 🌐 Live Demo

Play directly in your browser (deployed via GitHub Pages):  
👉 **[https://jake627520.github.io/Multi-Board-Games/](https://jake627520.github.io/Multi-Board-Games/)**

### 🎮 Supported Games & Features

- **Xiangqi (Chinese Chess)**: Full traditional rules (check, checkmate, stalemate, perpetual check restrictions, threefold repetition, move counters) and Chinese algebraic notation. PvE supports Level 1 (heuristic) and Level 2 (2-ply Minimax + Alpha-Beta pruning + move ordering, reusing the ordered position) AI.
- **Gomoku**: $15 \times 15$ board. Supports Freestyle rules and Renju-style Black forbidden moves (double-three, double-four, overline; five-in-a-row takes precedence; no restrictions for White). Features winning five-in-a-row highlights and Level 2 Minimax AI with proximity pruning and one shared root alpha window.
- **Banqi (Half Chess)**: $4 \times 8$ randomized initial layout. First reveal determines player color, strict piece hierarchy (soldiers capture generals), and cannon jump-captures. Built-in hidden-information security model. PvE supports Level 1 (Aggressive: four visible determinizations) and Level 2 (Cautious: avoids revealed attackers and cannon jumps) AI; Level 2 is clearly stronger, enforced by a paired-games test.
- **Reversi**: $8 \times 8$ standard opening. A move must flank and flip opponent discs; a player with no move passes. When neither side can move, the higher disc count wins and an equal count draws. PvP and PvE. Level 1 is a corner-and-edge evaluation; Level 2 searches it with minimax and alpha-beta.
- **Connect Four**: $7 \times 6$. Red drops first into the lowest empty cell. Four in a row wins; a full board draws. Pieces are not popped out. Black stands in for yellow. Level 1 is a one-ply window score; Level 2 is depth-5 minimax with alpha-beta.
- **Chinese Checkers**: the standard 121-hole star, two players on opposite corners (red at the bottom moves first). A turn is a step or a chain of jumps. Fill the opposite corner to win. Pieces may leave the goal. Level 1 scores distance; Level 2 searches two plies.
- **Jungle**: $7 \times 9$, eight ranked animals, all visible. Black moves first, standing in for the published blue side. The rat captures the elephant from land, lions and tigers leap the river, entering the enemy den wins, and a side with no move loses. Level 1 scores material and distance; Level 2 searches three plies.
- **Chess**: White moves first. Castling, en passant, promotion, check, checkmate, stalemate, and draws by threefold repetition, the fifty-move rule, and insufficient material. The rules live in this repo. Level 1 is material; Level 2 is a depth-2 search with a node cap.
- **Go**: 9×9, Black first. No suicide, positional superko. After two passes, Chinese area scoring with 7.5 komi for White. Dead stones are not removed automatically.
- **Junqi**: Two-player Luzhanqi. The flag starts in a headquarters, mines stay in the back two rows, and bombs stay off the front line. Hidden ranks are omitted from the opponent's view and from the computer. Capturing the flag wins.
- **Offline and language**: Installable PWA with relative asset paths for GitHub Pages. Traditional Chinese is the default; English is available. Every game has a rules page. 2048, Minesweeper, Sudoku, Memory Match, and Wordle have a date-seeded daily challenge.
- **Game Modes**: Local 2-Player pass-and-play (PvP) and vs Computer (PvE) with side selection, difficulty settings, and simulated thinking delay.
- **View State Decoupling**: Structural separation between authoritative `FullState` and sanitized `ViewState`. Neither the player's view nor the AI's input contains an unrevealed piece's identity or side; the authoritative state, and saves, necessarily do, since the game runs on it.
- **Save Manager**:
  - Local persistence (`GameSaveEnvelope v2`, carrying the full move history; v1 saves still load) with replay validation.
  - In-game save management: save, load, rename, delete, and slot capping (20 saves per game).
- **Replay Controls**:
  - Step forward/backward, scrubber seeking, and move-list click-to-jump.
  - Auto-play with 3-speed toggle (0.4s / 0.8s / 1.2s), with player input and AI execution locked during review.
- **Theme & Assets**: Ink-and-wash aesthetic using pure CSS and open-source web fonts (OFL-1.1). Zero bundled binary image assets.

### 🚀 Quick Start

#### macOS / Linux
Run the startup script:
```bash
./start-game.sh
```

#### Windows
Run `start-game.bat` or execute in terminal:
```bat
start-game.bat
```

#### Manual Start

Requires **Node.js 22.12 or newer** (CI uses Node.js 22; see `.nvmrc`).

```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite's port is left at the default.

### 🧪 Verification & Tests

No unit, integration, or end-to-end test is skipped. `npm install` / `npm ci` can still print an upstream deprecation warning (currently `whatwg-encoding`, pulled in by jsdom). That warning is not a test failure.

```bash
# Unit and integration tests (Vitest; does not run browser e2e)
npm run test

# Browser end-to-end tests (Playwright). CI runs Chromium and WebKit.
# First time: npx playwright install --with-deps chromium webkit
npm run test:e2e

# TypeScript type check
npx tsc --noEmit

# Production build (runs tsc --noEmit again, then vite build)
npm run build
```

---

### 📄 License & Compliance

- **Project License**: [MIT License](LICENSE) © 2026 Jake627520
- **Legal Notice**: [NOTICE.md](NOTICE.md) (Traditional board game rules in public domain; zero bundled binary assets)
- **Third-Party Dependencies**: [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md) (Direct dependencies MIT / Apache-2.0; indirect dependencies MIT / MIT-0 / ISC / BSD / Apache-2.0, plus one development-only CC-BY-4.0 browser-compatibility dataset)
- **Copyright Policy**: [docs/COPYRIGHT_POLICY.md](docs/COPYRIGHT_POLICY.md)

