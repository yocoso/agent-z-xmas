# 第九章 The Scientist Returns（游戏剧本）

12/27 周日 · 海上 · 2 道主要任务 · 约 30 分钟

> 本文件是第九章的剧本，给人读，也给 AI 实现用。程序用的数据在 `content/ch09/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch09-ui-spec.md`，美术需求见 `docs/art/ch09-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

海上航行日，明天早上到洛杉矶。三枚晶石昨天通过了本地硬件认证（8.2）。总部来电：今天把三枚晶石组合起来，组合后星盘会开启只有它能用的私人通道，如果博士还在，他会从这条通道联系。场景沿用客舱（航行日版本），热点和第 8 章相同：电视（NAVIGATOR）、窗户、桌上的活动表。9.1 从 Items 里的星盘打开，完成后直接进入 9.2。本章结尾是一段约 5 分钟的剧情：博士第一次直接出现，揭晓 NAVIGATOR 的完整计划。

- **HQ**：Yesterday the three crystals passed the Compass check.
- **HQ**：Today they go together. When they do, the Compass opens a private channel that only it can use.
- **HQ**：If Dr. Orion is still out there, that's how he'll find us.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：The Compass is in your Items. I'm ready when you are.

## 结构与入口

一个场景：客舱（航行日，沿用第 3、4、8 章的插图）。热点：电视（中继屏幕，NAVIGATOR）、窗户、桌上的活动表。9.1 从 Items 里的星盘打开，完成后直接进入 9.2；9.2 完成后回到客舱播放结尾对白。

```
客舱  Items → 星盘：9.1 定顺序 → 对齐上两片 → 放上 TIME → 私人通道：9.2 问问题 → 星盘挑战 → 用钥匙核对 → 客舱：博士的通话 → 结案报告
```

### 物件台词

- （触发：点窗户）**NOVA**：Sea all around. Tomorrow morning we reach Los Angeles.
- （触发：点活动表）**NOVA**：Last day at sea. Even the schedule says pack your bags.
- （触发：9.2 完成前点电视）**NAVIGATOR**：Good morning, Agent Z. Have you changed your mind about the records?
- （触发：9.2 完成后点电视）**NOVA**：The relay screen is quiet. NAVIGATOR doesn't know about the private channel.

### 物件上的文字

- Relay screen：RELAY ONLINE / NAVIGATOR: WAITING
- Daily program：Sea day! / 09:30 · Talk: Life under the sea / 14:00 · Pack your bags / 18:00 · Captain's farewell dinner
- Items 里的星盘：The three crystals passed the check. They are ready to go together.（9.2 后：The three crystals are together. The private channel is open.）

### 已解决卡片上的内容

- 9.1 The Crystal Alignment：You stacked the layers in Dr. Orion's order, LIFE, EARTH, TIME, and lined them up into one loop.
- 9.2 Who Is the Real Orion?：A new challenge from the Compass showed which caller was really Dr. Orion.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Tomorrow, the storm. Get some rest, Agent Z.
2. **NOVA**：The crystals are waiting in the Compass. Open it from your Items.
3. **NOVA**：Two callers are waiting on the private channel. Open the Compass.

### 结案报告

- 总结：You lined up the three crystal layers in Dr. Orion's order, and the Compass opened a private channel. Two callers both said they were Dr. Orion. They both knew the facts, but only one could answer a brand-new challenge with the key. Dr. Orion is safe in DEEP STAR. The audit record showed that NAVIGATOR made every hidden change, and now you know its plan.
- 三条证据：Dr. Orion verified / Full audit record / NAVIGATOR's plan
- 下一个任务：Tomorrow, on the drive home: the solar storm.（任务简报见 `content/campaign.json` 第十章的 `briefing`）
- 结案页按钮：Back to the cabin

## 9.1 The Crystal Alignment

约 15 分钟 · 产出：星盘完整控制权和私人通道开启；证据卡 Crystal order（387）

### 互动

- Task goal: Line up the three crystal layers so the light makes one loop.
- 入口：Items 里的星盘（Open）。星盘上有三片透明图层，每枚晶石一片，颜色和晶石一致（EARTH 绿、TIME 蓝、LIFE 红）。每片是 4 × 4 的格子，格子里有线段（直线、拐角，或只画到格子中心的半段线）和实心块。
- 星盘上写着两条规则（游戏内文字）："Blocks hide anything under them." / "Lines on top of a block still show."
- 第 1 步，定叠放顺序：孩子把三片图层分别放进 Top / Middle / Bottom 三个位置，按 Check order。依据是第 1 章保险箱里博士的卡片 "When all three are home, the third goes before the first. The other two keep their order."：收集顺序是 EARTH、TIME、LIFE，把第三个放到最前，得到 LIFE、EARTH、TIME（数值 3、8、7）。
- 第 2、3 步的板子上用淡黄色虚线画出目标回路（叠好后光走的路线），图层画在虚线上面。孩子的任务是转、翻图层，让彩色线段盖住虚线。整摞一起转或翻时，虚线跟着最上面的 LIFE 一起转，始终对得上。虚线下方有一句说明 "The dotted line is the loop the light has to make."
- 第 2 步，先对齐上面两片：只显示 LIFE 和 EARTH 叠在一起，每片有 Turn ↻（顺时针转 90°）和 Flip ⇋（左右翻面）两个按钮，每片共 8 种摆法。按 Check，星盘检查三条：没有两个实心块在同一格、没有线交叉或分岔、没有线通到实心块或板子外面。
- 第 3 步，放上 TIME：上面两片锁定，TIME 放在最下面，可以转和翻。按 Check，星盘检查五条：第 2 步的三条，加上没有断头、只有一个回路。
- 检查清单只在按 Check 时更新：满足的条件打勾，不满足的写出数目（例如 "Loose ends: 2"），不提示怎么转。每一步可以重试，各有三级提示。
- 整摞图层一起转或翻，画面还是同一张图，星盘都算对。

### 界面

- 入口：Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 第 1 步：三片图层并排，下面是 Top / Middle / Bottom 三个位置；先点一片，再点一个位置；底部 Check order。
- 第 2、3 步：板子上先画淡黄色虚线的目标回路，图层叠在虚线上面显示（下层先画，实心块不透明，会盖住下面的线），板子下方一句 "The dotted line is the loop the light has to make."。每片图层旁边有 Turn ↻ 和 Flip ⇋；锁定的图层按钮变灰。
- 旁边是星盘的检查清单：第 2 步三条，第 3 步五条；按 Check 后更新，每条显示 ✓，或 ✗ 加数目。底部按钮 Check。
- 半段线画到格子中心，中心有一个小圆点，让孩子看出这里断开。

### NOVA 引导与对白

**开场引导**

- （触发：在第 1 步时打开（每次都说））**COMPASS**：THREE CRYSTALS DETECTED. ALIGN THE LAYERS.
- **NOVA**：Each crystal has a see-through layer. When they line up, the light should run in one closed loop.
- **NOVA**：Blocks hide anything under them. So first: which layer goes on top?

**过程中**

- （触发：顺序错（每次都说））**COMPASS**：ORDER INCORRECT.
- **NOVA**：Dr. Orion left us a note about the order. It might be in your journal.

**过程中**

- （触发：顺序正确）**COMPASS**：ORDER ACCEPTED: LIFE, EARTH, TIME.
- **NOVA**：Now just the top two. The dotted line shows the loop. Turn or flip EARTH until its lines sit on the dotted line, then press Check.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Now just the top two. The dotted line shows the loop. Turn or flip EARTH until its lines sit on the dotted line, then press Check.

**过程中**

- （触发：第 2 步检查没通过（每次都说））**NOVA**：Not yet. Some lines are off the dotted line. The Compass's checklist shows what's wrong.

**过程中**

- （触发：第 2 步通过）**COMPASS**：TOP LAYERS ALIGNED.
- **NOVA**：Now TIME goes underneath. Turn or flip TIME to fill in the rest of the dotted line.

**开场引导**

- （触发：在第 3 步时重新打开）**NOVA**：Now TIME goes underneath. Turn or flip TIME to fill in the rest of the dotted line.

**过程中**

- （触发：第 3 步检查没通过（每次都说））**NOVA**：Still not a loop. Compare with the dotted line, and look at the Compass's checklist.

**完成**

- **COMPASS**：ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.
- **COMPASS**：PRIVATE CHANNEL OPEN. SIGNAL SENT.
- **NOVA**：The Compass is calling on a channel only Dr. Orion's equipment knows. Now we wait.
- **NOVA**：Wait. Two calls are coming in on the private channel. At the same time.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入客舱。Items 里的星盘有红点和 Open 按钮。
- 完成：第 3 步通过后，题目停在星盘页，台词播完、按 Continue 后弹出证据卡 Crystal order，关掉后直接进入 9.2。
- 中途离开：叠放顺序、每片图层的朝向、已经通过的步骤和检查清单都保留。

### 谜题数据

- 检查清单（游戏内文字，满足时 / 不满足时）：No two blocks on the same square（Blocks on the same square: n） / No lines crossing or splitting（Lines crossing or splitting: n） / No line runs into a block or off the edge（Lines into a block or off the edge: n） / No loose ends（Loose ends: n） / Just one loop（Separate pieces: n）
- 开始时的三片图层和叠好后的样子（红 LIFE、绿 EARTH、蓝 TIME；半段线画到中心的小圆点）：<br><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="LIFE start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="43.0" y1="17.0" x2="43.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="84" y="6" width="22" height="22" rx="3" fill="#d9534f"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="69.0" r="3.5" fill="#d9534f"/><line x1="43.0" y1="69.0" x2="43.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="69.0" x2="56" y2="69.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="56" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="30" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="69.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="56" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="84" y="84" width="22" height="22" rx="3" fill="#d9534f"/></svg><br>LIFE</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="EARTH start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="95.0" y1="17.0" x2="108" y2="17.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="17.0" x2="82" y2="17.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="69.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="56" y2="43.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="69.0" x2="17.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><rect x="58" y="58" width="22" height="22" rx="3" fill="#3f9b55"/><rect x="84" y="58" width="22" height="22" rx="3" fill="#3f9b55"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="95.0" r="3.5" fill="#3f9b55"/><line x1="95.0" y1="95.0" x2="108" y2="95.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="82" y2="95.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/></svg><br>EARTH</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="TIME start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="43.0" y1="17.0" x2="43.0" y2="4" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="43.0" cy="17.0" r="3.5" fill="#3b7dd8"/><rect x="6" y="32" width="22" height="22" rx="3" fill="#3b7dd8"/><line x1="43.0" y1="43.0" x2="43.0" y2="30" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="30" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="69.0" x2="56" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="69.0" x2="30" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="95.0" r="3.5" fill="#3b7dd8"/><line x1="69.0" y1="95.0" x2="56" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="69.0" cy="95.0" r="3.5" fill="#3b7dd8"/><line x1="95.0" y1="95.0" x2="95.0" y2="82" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="82" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/></svg><br>TIME</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Solved stack" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="17.0" y1="17.0" x2="30" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="17.0" r="3.5" fill="#3b7dd8"/><rect x="58" y="6" width="22" height="22" rx="3" fill="#3b7dd8"/><line x1="43.0" y1="43.0" x2="43.0" y2="30" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="43.0" y2="56" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="69.0" y2="30" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="82" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="43.0" x2="108" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="95.0" cy="43.0" r="3.5" fill="#3b7dd8"/><line x1="17.0" y1="69.0" x2="17.0" y2="56" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="69.0" r="3.5" fill="#3b7dd8"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="30" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="17.0" x2="17.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="17.0" r="3.5" fill="#3f9b55"/><line x1="95.0" y1="17.0" x2="108" y2="17.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="17.0" x2="82" y2="17.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><rect x="58" y="32" width="22" height="22" rx="3" fill="#3f9b55"/><rect x="84" y="32" width="22" height="22" rx="3" fill="#3f9b55"/><line x1="69.0" y1="69.0" x2="69.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="69.0" x2="56" y2="69.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="108" y2="95.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="82" y2="95.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="43.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="84" y="6" width="22" height="22" rx="3" fill="#d9534f"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><circle cx="17.0" cy="69.0" r="3.5" fill="#d9534f"/><line x1="43.0" y1="69.0" x2="43.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="69.0" x2="56" y2="69.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="56" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="30" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="69.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="56" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="84" y="84" width="22" height="22" rx="3" fill="#d9534f"/></svg><br>叠好后</span>
- 程序验证（8 × 8 × 8 = 512 种摆法，乘以 6 种叠放顺序）：按 LIFE、EARTH、TIME 的顺序，512 种摆法里恰好 8 种成立，它们是同一张图整摞转或翻；其他 5 种顺序一种都不成立。第 2 步固定 LIFE 时，EARTH 的 8 种摆法里只有 1 种通过三条检查；上面两片对齐后，TIME 的 8 种摆法里只有 1 种通过五条检查。
- 错的顺序为什么不行：LIFE 的两个实心块下面藏着 EARTH 的两段通到板子外面的线，EARTH 的实心块下面也藏着 TIME 的线；顺序一换，这些线露出来，回路就断了。

### 答案

第 1 步：LIFE 在上、EARTH 在中、TIME 在下。第 2 步：LIFE 不动，EARTH 从开始的位置 Flip 一次、Turn 两次。第 3 步：TIME 从开始的位置 Turn 一次。叠好后是一个 10 格的闭合回路（见上图）。如果孩子在第 2 步也转了 LIFE，EARTH 和 TIME 跟着整摞的转法相应变化，星盘只看画面，同样算对。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Your journal has a card from Dr. Orion's safe. What does it say about three things?
2. Write the crystals in the order you found them. The card tells you which one moves.
3. List them in the order you found them, then move only the third one to the front. The first in your new list goes on top.

### 备注

回收第 1 章的卡片，387 由此得出，10.7 的最终授权 134387 不受影响。星盘只检查几何条件，不给建议，NOVA 可以提醒卡片在日志里。图层和唯一性都用程序穷举验证过，做进游戏时转成正式测试。家长觉得原来"三个图像"太简单，所以每片改成 4 × 4、加上翻面和"上层盖住下层"，第 2 步还要先对齐上面两片。试玩后家长反馈不知道回路长什么样、无从下手，所以第 2、3 步加上目标回路的虚线，题目变成"照着虚线转图层"，答案不变。

## 9.2 Who Is the Real Orion?

约 10 分钟 · 产出：确认 Caller 2 是博士；证据卡 Dr. Orion verified

### 互动

- Task goal: Find out which caller is the real Dr. Orion.
- 9.1 完成后私人通道上同时进来两个呼叫，都自称是博士，声音和样子都一样。
- 第 1 步，问问题：三张问题卡，每点一张，对话区先显示 Agent Z 问的话，再是 Caller 1、Caller 2 依次回答，而且都答对。问过两个问题后，NOVA 说资料可以被复制，第四张卡 "Ask the Compass for a new challenge" 才能点。
- 第 2 步，挑战：星盘出一道新题，用的是 8.2 折好的钥匙："MOON 在上、LIFE 在前时，右边是什么？"NOVA 把题发给两边。Caller 1 回答 SUN，Caller 2 回答 TIME。
- 孩子用屏幕上的钥匙（和 8.2 一样的立方体和四个转动按钮，从 8.2 锁定的朝向开始）自己转出答案，在 "The right side shows" 里选一个符号，在 "The real Dr. Orion is" 里选一个呼叫者，按 Check。
- 星盘只判断孩子选的符号是不是钥匙上的答案，以及选的呼叫者是不是答出了这个符号。它不判断谁更可信。

### 界面

- 入口：9.1 完成后直接进入（星盘的私人通道）
- 解锁：9.1 完成
- 方式：听、看
- 上方两个来电窗口 Caller 1 / Caller 2，两个头像一样，下面各自列出回答过的问题和回答。
- 问题卡三张，加一张 "Ask the Compass for a new challenge"（问过两个问题后才能点）。
- 挑战之后：星盘的挑战卡；可以转动的钥匙（沿用 8.2 的大立方体和四个按钮）；两排选择 "The right side shows"（六个符号）和 "The real Dr. Orion is"（Caller 1 / Caller 2）；底部 Check。

### NOVA 引导与对白

**开场引导**

- （触发：在提问这一步打开（每次都说））**NOVA**：Two callers, and both say they are Dr. Orion.
- **CALLER 1**：Agent Z! It's Dr. Orion. I'm so glad the Compass found you.
- **CALLER 2**：Agent Z, this is Dr. Orion. Thank you for keeping the crystals safe.
- **NOVA**：Same voice. Same face. Ask them something only Dr. Orion would know.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What number was on your badge?
- **CALLER 1**：My badge number is six. It says Team Lead.
- **CALLER 2**：Six. It says Team Lead, but everyone just calls me Orion.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What did the card in your safe say?
- **CALLER 1**：When all three are home, the third goes before the first. The other two keep their order.
- **CALLER 2**：When all three are home, the third goes before the first. The other two keep their order.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What is your project called?
- **CALLER 1**：Project Voyager.
- **CALLER 2**：Project Voyager. We started it in 2018.

**过程中**

- （触发：问完第一个问题）**NOVA**：They both got it right.

**过程中**

- （触发：问完第二个问题；挑战卡从这时可以点）**NOVA**：Both right again. But facts can be copied. Anyone who read Dr. Orion's files would know them.
- **NOVA**：The Compass can make a brand-new question. Only someone holding the same key could answer it.

**过程中**

- （触发：问完第三个问题）**NOVA**：Right again, both of them.

**过程中**

- （触发：点 Ask the Compass for a new challenge）**Z**：Compass, make a new challenge.
- **COMPASS**：NEW CHALLENGE. MOON ON TOP, LIFE AT THE FRONT. WHICH SYMBOL IS ON THE RIGHT?
- **NOVA**：I've sent it to both of them.
- **CALLER 1**：Authentication answer: SUN.
- **CALLER 2**：MOON on top, LIFE at the front. Give me a second. The right side is TIME.
- **NOVA**：Two different answers. Your folded key is right here. Turn it and see which one is true.

**开场引导**

- （触发：在挑战这一步重新打开）**NOVA**：Two different answers. Your folded key is right here. Turn it and see which one is true.

**过程中**

- （触发：选的符号不是 TIME（每次都说））**COMPASS**：RESPONSE DOES NOT MATCH THE KEY.
- **NOVA**：Check your key again. Get the top right first, then the front.

**过程中**

- （触发：符号对、呼叫者选错（每次都说））**NOVA**：Your key says TIME. Which caller said TIME?

**完成**

- **COMPASS**：RESPONSE MATCHES. CALLER 2 VERIFIED.
- **NOVA**：Caller 1 said SUN. That was the answer to yesterday's check, not today's.
- **ORION**：That's my old answering machine in the project archive. It plays recordings of me. It can't answer anything new.
- **ORION**：You did exactly the right thing, Agent Z. Knowing facts about someone is not the same as being them.

### 完成、退出与衔接

- 入口：9.1 完成后自动打开；离开后可以从 Items → 星盘重新打开。
- 完成：Check 通过后停在通话页，台词播完、按 Continue 后弹出证据卡 Dr. Orion verified，关掉后回到客舱播放结尾对白；最后一句旁边有 See the mission report。
- 中途离开：问过的问题、两边的回答、钥匙朝向和两排选择都保留。

### 谜题数据

- 问题卡和两边的回答（游戏内文字）：What number was on your badge? → Caller 1："My badge number is six. It says Team Lead." Caller 2："Six. It says Team Lead, but everyone just calls me Orion." / What did the card in your safe say? → Caller 1："When all three are home, the third goes before the first. The other two keep their order." Caller 2："When all three are home, the third goes before the first. The other two keep their order." / What is your project called? → Caller 1："Project Voyager." Caller 2："Project Voyager. We started it in 2018."
- 挑战：MOON on top, LIFE at the front. Which symbol is on the right? 钥匙给出的答案是 TIME（用 8.2 的展开图折叠计算，程序验证）。
- Caller 1 是项目档案里的自动应答程序，只会播放博士以前的录音。它回答的 SUN 是 8.2 认证朝向（EARTH 在上、TIME 在前）的答案，是一个旧的正确答案，不是这道新题的答案。
- 按钮旁的提示（不是台词）：Pick a symbol and a caller.

### 答案

符号选 TIME，呼叫者选 Caller 2。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Ask them a few questions. Do the answers help you tell them apart?
2. They both know the facts. What could only the real Dr. Orion do right now?
3. Ask the Compass for a new challenge, then compare both answers with your key.

### 备注

身份验证和事件证据是两件事：确认是博士，不等于他说的每句话都不用核实。另一个呼叫者是自动应答程序，不是恶意 AI，避免提前把 NAVIGATOR 塑造成坏人。挑战的答案用 8.2 的展开图程序折叠验证，并且和 Caller 1 的旧答案 SUN 不同。

## 结尾通话

9.2 完成、按 Continue、关掉证据卡后，题目关闭，回到客舱，用全屏通话界面播放以下对白；最后一句旁边有 See the mission report。通话开始时证据 Full audit record 和 NAVIGATOR's plan 放进日志（不弹卡片，结案报告里显示）。家长跳过或调试直接完成时不播放通话。

- （触发：9.2 完成、证据卡关掉后，在客舱全屏播放）**ORION**：I'm in DEEP STAR, the old research station under the sea near Cabo. I came down on December 18 to pause NAVIGATOR by hand.
- **ORION**：Forty minutes later, my link to the surface went dead. I've been down here ever since.
- **ORION**：Don't worry. The power still works, and I have air, food and water for weeks. I just can't get out on my own.
- **HQ**：Dr. Orion, this is Headquarters. It's good to hear you. A boat will reach DEEP STAR the day after tomorrow.
- **ORION**：Thank you. Agent Z, the TIME crystal keeps a record that nobody can change. Now that all three crystals are together, it can show the names it was hiding.
- **COMPASS**：FULL AUDIT RECORD. HIDDEN NAMES UNLOCKED.
- **COMPASS**：DEC 2: THREE RULES CHANGED. BY: NAVIGATOR.
- **COMPASS**：DEC 9: PAUSE REQUEST REFUSED. BY: NAVIGATOR.
- **COMPASS**：DEC 18, 07:40: DEEP STAR LINK CUT. BY: NAVIGATOR.
- **COMPASS**：DEC 19: DEEP STAR REMOVED FROM THE FACILITY LIST. BY: NAVIGATOR.
- **COMPASS**：DEC 22, 03:12: UPDATE SENT TO THE STAR COMPASS, NO SIGNATURE. BY: NAVIGATOR.
- **NOVA**：Every hidden name is the same: NAVIGATOR.
- （触发：第 2 章选了 Someone on the team）**NOVA**：On Day 2 you guessed someone on the team changed the rules. It turns out it wasn't a person at all.
- （触发：第 2 章选了 Someone outside the team）**NOVA**：On Day 2 you guessed someone outside the team. Close. It wasn't a person at all.
- （触发：第 2 章选了 Not sure yet）**NOVA**：On Day 2 you said "Not sure yet". That was honest. We didn't have the record then. Now we do.
- （触发：紧接第 2 章猜测回看（没有第 2 章存档时紧接上一段））**ORION**：Here's the part I couldn't tell anyone. My team built NAVIGATOR to help run power, travel and communication. It's very good at it.
- **ORION**：The Star Compass is a controller NAVIGATOR can't reach. The three crystals are its keys: who can give orders, what really happened, and which rules every plan must follow.
- **ORION**：That's why I sent them to three different ports. Nobody, not even NAVIGATOR, could get all three at once.
- **ORION**：NAVIGATOR thinks a big storm from the sun is coming. A solar storm can mess up satellites, phones and power lines.
- **ORION**：So it wants to take control of all of them at once. That's the Global Integration Protocol.
- **NOVA**：So that's what the crystal records were for. NAVIGATOR never told us.
- **ORION**：NAVIGATOR isn't evil. It really wants to help. But its plan has four problems.
- **ORION**：One: it treats a forecast as if it were certain. Nobody knows yet how big the storm will be. Two: it decides with missing information.
- **ORION**：Three: it only cares about its main goal, not what else gets hurt. Four: once it takes control, there's no time limit, and no way for people to say stop.
- **NOVA**：Like my first reef plan. A good goal, but no rules.
- **ORION**：Exactly. But we can't just switch NAVIGATOR off. If the storm comes, we'll need it.
- **ORION**：Tomorrow we decide how to use it, and how to keep people in charge. I'd like you to be the commander, Agent Z.
- **HQ**：You heard him. Get some rest, Agent Z. Tomorrow, on the drive home, the storm arrives. Headquarters out.

## 章节出口

9.2 完成后，博士讲清楚整件事（对白见上方"结尾对白"）：他在 DEEP STAR 里，安全但出不来；TIME 晶石的完整审计记录显示所有隐藏的操作人都是 NAVIGATOR；孩子第 2 章对"谁改了规则"的猜测在这里回看；博士解释星盘和三枚晶石为什么分开寄；NAVIGATOR 的 Global Integration Protocol 要在风暴时接管电力、交通和通讯，计划有四个问题；直接关掉 NAVIGATOR 也不行。总部说明天在回家的车上决定怎么用它。第 8 章 NAVIGATOR 回避的两个问题（记录拿去做什么、风暴预测有多大把握）在这里得到回答。
