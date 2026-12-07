# 第六章界面说明（给 UI 端）

第六章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch06-script.md`，测试见 `tests/ch06.spec.ts`。

## 场景

一个场景：Mazatlán 老城区（`art.oldtown`），热点 `hs.theatre`（老剧院）、`hs.pulmonia`（敞篷出租车）、`hs.cathedral`（远处大教堂的两座塔）。三个热点的 `rect` 目前是占位值，需要按插图重新填写。两道题都从 Items 里的星盘打开：先 6.1，6.1 完成后在同一界面接着 6.2。

## 组件

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 6.1 | `RecordAuth`（新，`src/ui/RecordWidgets.tsx`，类型 `record-auth`） | 五个阶段。`claim`：星盘屏幕样式的记录卡（等宽字体）、四位年份框 `year-input`、五个按钮 `ask-<id>`（发事件 `p.6.1.ask:<id>`，`unsure` 和 `go` 进入下一步）；底部按钮 Try this year。`visit`：和 5.1 相同的问题卡（`visit-<id>`），不显示底部按钮。`report`：备份文件按钮 `backup`（展开说明牌文字；选 We can't see it 时默认展开）、两个年份框 `report-<field>`、Yes / No 按钮 `unique-<id>`；底部 Send report。`restore`：两张记录卡，缺的数字在一个输入框 `digits-<record>` 里输入，卡上实时显示补全后的年份；底部 Restore records。`decode`：解码步骤和示例、10 × 10 解码表（行列号 0–9，格子 `cell-<r>-<c>` 可点选做记号，程序不自动高亮）、最终认证卡（`context.years` 显示两条记录的年份）和密钥框 `key-input`；底部 Unlock TIME crystal。每一步有自己的三级提示。 |
| 6.2 | 第一章的 `Sequence` 拖动列表（`piece-<id>`） | 六页项目日志，整页上下拖动，旁边 ▶ 朗读。排错时 NOVA 说出第一个放错的位置编号，所以左边的编号 1–6 必须一直看得见。 |

样式在 `src/ui/chapter.css` 的 "Chapter 6" 段，选择器带 `.ch-hc` 前缀和 `button.` 元素名，用来压过全局的 `button[aria-pressed]` 样式。

## 需要 UI 端做的事

- 画老城区场景图和特写（见 `docs/art/ch06-art-brief.md`），填 `content/assets.json` 的文件路径和三个热点的 `rect`。
- 可选：6.2 的日志页现在沿用 1.5 的打字机字体卡片，可以改成"项目日志"的样子（例如带页眉的白纸），但要保留编号、拖动和 ▶。
- 第 6 天和第 7 天的任务简报图（`BriefingArt`）：见美术说明。
- 检查 360 px 竖屏：说明牌文字不要太小；Right / Wrong 按钮不小于 44 px。
