# 第四章界面说明（给 UI 端）

第四章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch04-script.md`，测试见 `tests/ch04.spec.ts`。

## 场景

一个场景：客舱（航行日版本），沿用第 3 章的 `art.cabin` 和热点坐标（`hs.drawer` 用作书桌上的每日行程单，`hs.tv`、`hs.window`、`hs.towel`）。两道题都从 Items 里的星盘打开（`Item.opens` 现在可以是一个列表：先 4.1，4.1 完成后 4.2）。

## 新组件（`src/ui/CompassWidgets.tsx`）

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 4.1 | `RepairBench` | `plan`：星盘屏幕一行更新记录（`SIGNATURE: NONE`、`SIGNALS: 0` 红色）和两张方案卡（`plan-<id>`，卡上有提出者头像）；按 Choose。`diagnose`：五个模块排成一条链，每个有 Test 按钮（`test-<id>`），结果来自 `context.repair.results`；点模块（`part-<id>`）选中，按 This one。`restore`：八块记忆（`block-<n>`），点选坏块，按 Check。`ready`：坏块标红，按 Restore from backup。 |
| 4.2 | `SignalMatch` | `selftest`：三行测试，每行 Run（`run-<id>`），结果来自 `context.ran`；这一阶段隐藏底部提交按钮。`match`：航线卡、四条线索（答错时 `context.clueMarks` 给出 ✓/✗，同 3.1）、三个信号（信号图标，现在还不是晶石），每个下面两个槽 Colour / Port（`slot-<SIGNAL>-color/port`）；下方托盘里是颜色卡和港口卡（`chip-color-<id>`、`chip-port-<id>`），拖进槽里或先点卡片再点槽，点满的槽可以清空。 |

样式在 `src/ui/chapter.css` 的 "Chapter 4" 段。

## 需要 UI 端做的事

- 画四张特写（见 `docs/art/ch04-art-brief.md`），填 `content/assets.json` 的文件路径。
- 检查 360 px 竖屏：4.1 的模块链和八块记忆、4.2 的三张信号卡要放得下，按钮不小于 44 px。
- 4.1 可以画一张"打开的星盘"做背景（可选，`art.compass.open`）。
