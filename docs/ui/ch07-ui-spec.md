# 第七章界面说明（给 UI 端）

第七章已经可以完整玩通。界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。

- 剧本：`docs/chapters/ch07-script.md`
- 浏览器测试：`tests/ch07.spec.ts`

## 场景

一个场景：Puerto Vallarta 海边（`art.bay`）。

- 热点：`hs.snorkel`（浮潜船）、`hs.seahorse`（Malecón 上的海马雕像）、`hs.pelicans`（码头上的鹈鹕）。
- 三个热点的 `rect` 目前是占位值，需要按插图重新填写。
- 两道题都从 Items 里的星盘打开：先 7.1，7.1 完成后在同一界面接着 7.2。

## 组件

两个组件都在 `src/ui/SeaWidgets.tsx`，样式在 `src/ui/chapter.css` 的 "Chapter 7" 段。

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 7.1 | `Observation`（类型 `observation`） | `visit`：和 5.1 相同的问题卡（`visit-<id>`），不显示底部按钮。`card`：三个问题，每题一组可多选的选项按钮（`pick-<id>`）；选 We couldn't go 时上方显示礁石插图 `art.reef`（还没有图时显示一句占位文字）；底部按钮 Send to the Star Compass，三题都至少选一项才能按。 |
| 7.2 | `ReefSim`（类型 `reef-sim`） | 数据都在 `context.reef`：`plan`、`day`、`last`、`counts`（与 `species` 同顺序）、`below`（低于安全线的物种）、`rulesOpen`、`asking`。<br>`goal`：底部按钮 Send to NOVA。<br>`run`：两个按钮 Next day（事件 `p.7.2.next`）和 Skip to day 10（事件 `p.7.2.skip`），不显示底部按钮，不自动播放。<br>`rules`：四张规则卡（`rule-<id>`，可多选），底部按钮 Update rules。<br>`ask`：NOVA 在对话区问能不能移走动物，用对话区的两个选项按钮回答，不显示底部按钮。 |

## 7.2 的图表

- 五根柱子各画一条安全线（虚线）。低于安全线的柱子变红（`.ch-reef-low`）。
- 柱子下面写数量、名字和 "safe line N"。
- 食物链现在只是四句文字（`eats`），可以换成五种生物的图标加箭头，但文字要保留，不能只靠图。

## 需要 UI 端做的事

- **插图：** 画海边场景和特写，填 `content/assets.json` 的文件路径和三个热点的 `rect`，要求见 `docs/art/ch07-art-brief.md`。
- **礁石插图 `art.reef`：** 7.1 的离线备用方案，孩子去不了浮潜时靠它记录，出发前必须有。
- **第 8 天的任务简报图（`BriefingArt`）：** 第 7 章结案页会显示，要求见美术说明。
- **旁白：** `scripts/narration-chapter.mjs` 加上 ch07，并在 `ChapterView.tsx` 的 `hasChapterNarration` 里加 `ch07`。
- **检查 360 px 竖屏：** 选项按钮和规则卡不小于 44 px，图表五根柱子放得下，标签不重叠。
