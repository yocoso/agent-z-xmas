# 第八章界面说明（给 UI 端）

第八章已经可以完整玩通。界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版，UI 端可以在不改变交互的前提下调整样式。

- 剧本：`docs/chapters/ch08-script.md`
- 浏览器测试：`tests/ch08.spec.ts`

## 场景

沿用第 3、4 章的客舱插图 `art.cabin`，热点用现有的 `hs.tv`、`hs.window`、`hs.drawer`，特写用现有的 `art.relayscreen`、`art.seaday`、`art.program`。本章没有新插图需求，见 `docs/art/ch08-art-brief.md`。

- 电视（`tv`）：8.1 没完成时直接打开 8.1；完成后打开中继屏幕特写。
- 8.2 从 Items 里的星盘打开（8.1 完成后才出现 Open）。

## 组件

两个组件都在 `src/ui/CommandWidgets.tsx`，样式在 `src/ui/chapter.css` 的 "Chapter 8" 段。

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 8.1 | `Negotiation`（类型 `negotiation`） | 阶段 `talk` 不显示底部按钮；阶段 `offer` 显示底部按钮 Confirm offer。<br>上方是 NAVIGATOR 的提议卡。中间是回应卡，按 Ask / Offer / Finish 分三组，`card-<id>`，每张发事件 `p.8.1.card:<id>`。下方谈判板 `talk-board` 的数据在 `context.talk`。<br>第 3 章允许自动共享时，第 2 步开始时 summary 卡已是选中状态（草稿 `pick`），孩子可以改选。<br>开场对白播到最后一句之前（`context.talk.briefing`），提议卡、回应卡和谈判板都隐藏，组件不显示任何内容；打过卡后再打开不再隐藏。<br>之后按 `context.talk.step` 分步显示：`ask` 显示提议卡和 Ask 组；`offer`（四个问题都问过，题目阶段为 `offer`）Ask 组换成提问总结 `ask-summary`，下方 Offer 组点选一张（写入草稿 `pick`），底部按钮 Confirm offer 提出，只能提一次；`end`（已提出）显示谈判板和 Finish 组。 |
| 8.2 | `CubeKey`（类型 `cube-key`） | 每一步上方有 `key-step`（Step n of 3 和这一步要做什么）。<br>`pairs`：草稿一开始就有示范对 `puzzle.example`（EARTH–LIFE），标 Example（`example-pair`），不能删。点展开图上的两个面（`face-<名字>`）配成一对，选了第一个面后提示改为 "Now tap the face across from …"；列表标题 Your pairs (n of 3)；其他对可以用 `unpair-<i>` 取消；底部 Check pairs，没配满三对时按钮上方有提示。<br>`views`：四张立方体小图 `view-<id>`，可多选；底部 Check。<br>`turn`：大立方体和四个按钮 `roll-up` / `roll-down` / `roll-left` / `roll-right`（事件 `p.8.2.roll:<方向>`，由引擎转动，结果在草稿的 `cube` 里）；底部 Lock the key。 |

两道题都用第 7 章的"解开后停留"：解开后停在题目页，台词播完、按 Continue（8.2 是 See the mission report）后才弹出证据卡。

## 立方体的画法

- 立方体用 CSS 3D 画，只显示上、前、右三个面（`Cube` 组件）。
- 面上不要加 `filter`，它会让顶面文字镜像或颠倒。右面变暗用的是 `box-shadow` 叠一层半透明黑色。
- 六个面的颜色和晶石一致：EARTH 绿、TIME 蓝、LIFE 红；SUN 金、MOON 灰、STAR 紫。

## 需要 UI 端做的事

- **旁白：** 第 8 章的旁白，并在 `ChapterView.tsx` 的 `hasChapterNarration` 里加 `ch08`。
- **可选的面图标：** 给六个面加小图标（太阳、月亮、星星和三枚晶石），文字要保留。
- **检查 360 px 竖屏：** 展开图、四张小图和大立方体都要放得下；回应卡不小于 44 px。
