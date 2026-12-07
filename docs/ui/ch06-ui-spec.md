# 第六章界面说明（给 UI 端）

第六章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch06-script.md`，测试见 `tests/ch06.spec.ts`。

## 场景

一个场景：Mazatlán 老城区（`art.oldtown`），热点 `hs.theatre`（老剧院）、`hs.pulmonia`（敞篷出租车）、`hs.cathedral`（远处大教堂的两座塔）。三个热点的 `rect` 目前是占位值，需要按插图重新填写。两道题都从 Items 里的星盘打开：先 6.1，6.1 完成后在同一界面接着 6.2。

## 组件

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 6.1 | `HistoryCheck`（新，`src/ui/HistoryWidgets.tsx`） | `visit`：和 5.1 相同的问题卡和三个按钮（`visit-<id>`），这一阶段不显示提交按钮。`check`：剧院门口的说明牌（石牌样式的 HTML 卡片，标题加三行字）；下方 NOVA 的四条笔记，带编号，每条两个按钮 `note-<id>-right` / `note-<id>-wrong`（`aria-pressed` 表示选中，再点一次取消）；四条都选好后 Check 可按。 |
| 6.2 | 第一章的 `Sequence` 拖动列表（`piece-<id>`） | 六页项目日志，整页上下拖动，旁边 ▶ 朗读。排错时 NOVA 说出第一个放错的位置编号，所以左边的编号 1–6 必须一直看得见。 |

样式在 `src/ui/chapter.css` 的 "Chapter 6" 段，选择器带 `.ch-hc` 前缀和 `button.` 元素名，用来压过全局的 `button[aria-pressed]` 样式。

## 需要 UI 端做的事

- 画老城区场景图和特写（见 `docs/art/ch06-art-brief.md`），填 `content/assets.json` 的文件路径和三个热点的 `rect`。
- 可选：6.2 的日志页现在沿用 1.5 的打字机字体卡片，可以改成"项目日志"的样子（例如带页眉的白纸），但要保留编号、拖动和 ▶。
- 第 6 天和第 7 天的任务简报图（`BriefingArt`）：见美术说明。
- 检查 360 px 竖屏：说明牌文字不要太小；Right / Wrong 按钮不小于 44 px。
