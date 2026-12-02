# 交接文件
- `server.js`：HTTP、API（/api/create、join、action）、SSE（/api/events）、靜態檔、/healthz
- `game/roles.js`：角色、夜晚順序、語音台詞。**新增角色**：加進 ROLES；有夜間行動就加 NIGHT_ORDER、CALLS，並在 engine.js 的 `nightAct` 加一段、`view()` 的 `act` 加所需資料。
- `game/rules.js`：預設規則(DEFAULT_RULES)、可選值(RULE_OPTS)、`resolveNight`、`checkWin`。**新增規則**：三處同步＋public/app.js 的 NAMES/OPTS。
- `game/engine.js`：Room 類別（大廳→發牌→夜晚→白天→結束）與 `view()`（每人專屬畫面，防偷看）。
- **修改台詞**：roles.js 的 CALLS，以及 engine.js 內的 `this.say(...)`。**修改時間**：engine.js 頂端 DEF_TIME（毫秒）。
- `public/`：app.js（畫面）、style.css、index.html。
- 狀態只在記憶體；伺服器重啟，進行中的局會消失。
