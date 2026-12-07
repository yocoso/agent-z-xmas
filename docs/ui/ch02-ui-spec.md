# 第二章界面说明（给 UI 端）

第二章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch02-script.md`。

## 多章节

- 每章一个存档，`src/ui/chapters.ts` 登记每个任务对应的内容；`ChapterApp` 记住当前在玩的章节（`agent-z:active`）。
- 任务时间线读取每一章的真实进度（`MissionInfo`）：已完成的章节点开是结案报告，当前章节点开回到游戏，下一章到日期且已做好时进入，否则显示任务简报。
- 调试菜单 "Jump to…" 列出每个已做好的章节的 Start 和 Complete；跳到某一章时，前面的章节自动算作完成。
- 顶栏任务按钮显示当前章节编号（"Mission 2 · 0/3"）。

## 新组件

| 位置 | 组件 | 说明 |
|---|---|---|
| 特写 | 时间线文字 `closeup.lines` | 竖排时间轴（`.ch-closeup-lines`）。 |
| 特写 | 翻面卡片 `closeup.cards` | 2.1 徽章墙，圆形徽章，点一下发 `flipCard`，翻过的保持翻开（`.ch-flip-card`）。4 枚翻开后有 `note`，显示在徽章墙下方的说明栏（`.ch-flip-notes`）。 |
| 特写 | 项目简介 `project` | 2.1 后出现，四行 `lines`；读完（得到 ev.project）才出现 2.2、2.3 两份文件。 |
| Items | 星盘 | 不在展馆里。Items 卡片的图和文字由引擎按状态给出（2.3 后换成 `art.compass.on`）。 |
| 2.1 | `CodeEntry` | STS- 前缀、数字键盘、答错时屏幕变红（`context.rejected`）。 |
| 2.2 | `TextCompare` | 找不同（点句子划荧光笔）→ Before / After 表（标签拖进格子或点格子再点标签）→ 猜测卡。阶段看 `context.stage`：find / decide / guess。 |
| 2.3 | `RuleTable` | 行是天（`rowLabel` Day，读数列标题 `readingsLabel`）。规则卡拖到第 1–3 天试算（结果和 ✓/✗ 由引擎在 `context.ruleTable.trials` 给出）→ Ask NOVA（事件 `p.2.3.fill`）→ 第 7、19 行手算（对绿错红）→ 按住两秒签名 → 转星盘外圈锁定（事件 `p.2.3.lock`）。阶段：rule / fill / check / tune。 |

组件在 `src/ui/ArchiveWidgets.tsx`，样式在 `src/ui/chapter.css` 的 "Chapter 2" 段。2.3 在 fill、check、tune 阶段隐藏底部的提交按钮，由组件自己的按钮操作。

## 需要 UI 端做的事

- 画 `art.hall` 和四张特写（见 `docs/art/ch02-art-brief.md`），填 `content/assets.json` 的文件路径和热点坐标。没有图时场景是空白底色，热点按占位坐标显示。
- 两份文件热点 `hs.rules`、`hs.guide` 在 2.1 后出现，位置靠近档案终端。
- 检查 360 px 竖屏：2.3 的规则卡在滚动时固定在顶部，表格可以滚动；2.2 的标签卡固定在底部。
- 测试 id 见 `tests/ch02.spec.ts`。
