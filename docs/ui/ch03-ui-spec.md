# 第三章界面说明（给 UI 端）

第三章已经可以完整玩通，界面由逻辑端按 `docs/UI_GUIDELINES.md` 先做了一版。UI 端负责换上插图、填热点坐标，并在不改变交互的前提下调整样式。剧本见 `docs/chapters/ch03-script.md`，测试见 `tests/ch03.spec.ts`。

## 新的通用能力

| 能力 | 合约 | 说明 |
|---|---|---|
| 场景切换 | `Scene.when`，`currentScene` | 显示最后一个条件成立的场景。第三章 3.1 完成前是码头 `port`，完成后是客舱 `cabin`。`view.scene` 会直接换成新场景。 |
| 从 Items 打开题目 | `Item.opens`，`JournalCard.opens`，动作 `useItem` | Items 卡片上有 Open 按钮（`open-<item id>`）。有可打开的物品时 `topBar.itemsAlert` 为真，Items 图标显示红点（`.items-alert`）。 |
| 台词变量 | 台词里的 `{name}` | 引擎在播出时填入当时的值，例如 "Your digits add up to {sum}"。 |

## 新组件（`src/ui/ShipWidgets.tsx`）

| 题目 | 组件 | 阶段（`context.stage`）和控件 |
|---|---|---|
| 3.1 | `ClueLock` | `code`：星盘屏幕一行字、三张线索卡、四个数字转盘（`dial-<i>-up/down`）。答错时 `context.clueMarks` 给出每条线索 ✓/✗，转盘框变红；改动转盘后消失。`deck`：房间号和船的侧面图，每层一个按钮（`deck-<n>`）。`board`：任务卡、两条提示和醒目的提醒（`board.reminder`）；按钮文字来自 `board.button`，由孩子自己按。`board.notBefore`（12/21 13:30）以前按钮锁着（界面上不写时间），`context.waitUntil` 给出解锁时间，`ChapterApp` 到点自动刷新。调试菜单的 Skip time locks 开关可以跳过时间锁。 |
| 3.2 | `SignalMap` | `connect`：中继屏幕和中继卡（拖到屏幕上或点 `use-card`，发事件 `p.3.2.insert`）。`wait`：地图和三张信号卡，上方 Waiting for the ship's positions…；`context.signalMap.quiet` 为真（没有台词在播）后等 `newConnection.afterSeconds`（10 秒）弹出 NEW CONNECTION 窗口（紫色发光、闪烁的大脑图标，`answer-connection` 按钮发 `p.3.2.answer`），NAVIGATOR 登场。`verify`：先点灯塔（`lighthouse`），再选 Yes / No（`verify-<id>`）。`trace`：当前信号高亮，先点船位（`cell-x-y`），线画出后点海岸点（`point-<id>`）。`settings`：三个问题，每个两个按钮 Yes / No（`setting-<id>-yes/no`），按钮下写明选它的结果，默认都是 Yes。 |

- 地图上画什么全部来自 `context.signalMap`：`ship`（船的位置）、`traces`（引擎算好的线，`hit` 为空表示出了地图）、`log` 和 `program`（从 verify 起出现）、`found`、`current`。界面不自己算线。
- `connect`、`wait`、`trace` 阶段隐藏底部提交按钮，由组件自己的控件推进；`verify`（Check）和 `settings`（Save）显示。
- 样式在 `src/ui/chapter.css` 的 "Chapter 3" 段。地图格子用 `all: unset` 重置了全局按钮样式。

## 需要 UI 端做的事

- 画两张场景图和几张特写（见 `docs/art/ch03-art-brief.md`），填 `content/assets.json` 的文件路径和热点坐标。目前没有图时场景是空白底色，热点按占位坐标显示。
- 检查 360 px 竖屏：3.2 的地图 9 × 9 在手机上每格约 34 px，海岸点、灯塔和船都要看得清。

- NAVIGATOR 的头像是紫色的大脑图标（`src/ui/Avatar.tsx`），对话里带紫色光晕。
