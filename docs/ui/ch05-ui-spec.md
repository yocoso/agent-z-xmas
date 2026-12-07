# 第五章界面说明（给 UI 端）

第五章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch05-script.md`，测试见 `tests/ch05.spec.ts`。

## 场景

一个场景：Cabo 港口（`art.harbour`），热点 `hs.arch`（远处的拱门）、`hs.boat`（玻璃底游船）、`hs.sealions`（礁石上的海狮）。三个热点的 `rect` 目前是占位值，需要按插图重新填写。两道题都从 Items 里的星盘打开：先 5.1，5.1 完成后 5.2。

## 新组件（`src/ui/FieldWidgets.tsx`）

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 5.1 | `FieldCheck` | `observe`：星盘屏幕一行字，一张拱门示意图（SVG），图上四个可点的标签（`feature-<id>`：拱门、浪大的沙滩、平静的沙滩、指南针）；每点一个，下方的 "Your notes" 卡多一条笔记。这一阶段隐藏底部提交按钮，四个都点过后自动进入下一步。`correct`：笔记卡、NOVA 的三句描述（`claim-<n>`，点选错句），选了句子后出现三个改法（`fix-<id>`）；按 Check。`label`：探测地图（SVG，中间是陆地尖端，两侧是西海和东海两个空槽 `area-westsea`、`area-eastsea`，下方标着两个沙滩名，右下角有指南针），托盘里两张海名卡（`label-<id>`），拖进槽里或先点卡片再点槽，点满的槽可以清空；按 Check。 |
| 5.2 | `ProbeRoute` | 带充电站的路线题（`graph-route` 且有 `chargers` 时使用，否则仍用原来的 `Route`）。上方是电量条（格数 = `context.route.capacity`，亮的格 = `remaining`，低于 3 变黄，用完变红并显示 "Out of power!"）和必经顺序（Sensor cache → EARTH node）。地图竖着画（Launch 在上，EARTH node 在下），每条线上的圆圈是耗电量；与当前位置相邻的线为虚线，电量不够的线标红。站点是 46 px 圆形按钮（`route-node-<id>`），名字写在下方；充电站右上角有 "+5 ⚡" 徽标，用过后变成 "used"。电量用完后只能 Undo 或 Start again。提交按钮文字为 Send probe。 |

样式在 `src/ui/chapter.css` 的 "Chapter 5" 段。选择器带上 `.ch-fc` / `.ch-probe` 前缀和 `button.` 元素名，用来压过全局的 `button[aria-pressed]` 样式。

## 需要 UI 端做的事

- 画港口场景图和特写（见 `docs/art/ch05-art-brief.md`），填 `content/assets.json` 的文件路径和三个热点的 `rect`。
- 可选：用 `art.arch.panorama` 替换 5.1 的 SVG 示意图。替换后要同步调整 `FieldWidgets.tsx` 里 `spots` 的四个坐标，并保证"平静的一侧在东、浪大的一侧在西、指南针 W 在左 E 在右"的关系不变，否则题目会出错。
- 检查 360 px 竖屏：5.1 的四个标签不要挡住拱门；5.2 的站点名字和耗电量圆圈不要互相遮挡。按钮不小于 44 px。
