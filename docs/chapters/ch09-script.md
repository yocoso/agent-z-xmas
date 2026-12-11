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
客舱  Items → 星盘：9.1 定顺序 → 叠好并转成正方形 → 私人通道：9.2 问问题 → 找出和记录矛盾的回答 → 用证据卡证明 → 客舱：博士的通话 → 结案报告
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
- 9.2 Who Is the Real Orion?：Caller 1's answers didn't match your records, so Caller 2 was really Dr. Orion.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Tomorrow, the storm. Get some rest, Agent Z.
2. **NOVA**：The crystals are waiting in the Compass. Open it from your Items.
3. **NOVA**：Two callers are waiting on the private channel. Open the Compass.

### 结案报告

- 总结：You lined up the three crystal layers in Dr. Orion's order, and the Compass opened a private channel. Two callers both said they were Dr. Orion. They both knew the facts, but Caller 1's answers didn't match the records you had found. Dr. Orion is safe in DEEP STAR. The audit record showed that NAVIGATOR made every hidden change, and now you know its plan.
- 三条证据：Dr. Orion verified / Full audit record / NAVIGATOR's plan
- 下一个任务：Tomorrow, on the drive home: the solar storm.（任务简报见 `content/campaign.json` 第十章的 `briefing`）
- 结案页按钮：Back to the cabin

## 9.1 The Crystal Alignment

约 15 分钟 · 产出：星盘完整控制权和私人通道开启；证据卡 Crystal order（387）

### 互动

- Task goal: Line up the three crystal layers so the light makes one loop.
- 入口：Items 里的星盘（Open）。星盘上有三片透明图层，每枚晶石一片，颜色和晶石一致（EARTH 绿、TIME 蓝、LIFE 红）。每片是 4 × 4 的格子，格子里有线段（直线和拐角）和实心块。
- 星盘上写着两条规则（游戏内文字）："Blocks hide anything under them." / "Lines on top of a block still show."
- 整道题在一页里完成。页面最上面是第 1 章保险箱里博士的卡片（标题 Dr. Orion's card、卡片原文 "When all three are home, the third goes before the first. The other two keep their order."），下面一行 "You found the crystals in this order: EARTH → TIME → LIFE"。
- 卡片下面是叠好的预览：板子上用淡黄色虚线画出目标回路（沿板子边缘一圈的正方形），已经放进位置的图层按 Top / Middle / Bottom 叠在虚线上面。虚线下方一句说明 "The dotted line is the loop the light has to make."
- 再下面是三片图层（按找到的顺序 EARTH、TIME、LIFE 排列），每片下面有一个 Turn ↻（顺时针转 90°），不能翻面；然后是 Top / Middle / Bottom 三个位置，先点图层再点位置。转动和换位置时，预览马上跟着变。
- 按一次 Check，先查顺序：顺序要按卡片得出 LIFE、EARTH、TIME（收集顺序 EARTH、TIME、LIFE，把第三个放到最前；数值 3、8、7）。顺序错，星盘说 ORDER INCORRECT。顺序对，再看线有没有全部落在虚线上。
- 按 Check 后，预览里和虚线对不上的格子画红框，下面一行显示 "Squares off the dotted line: n"，全部对上时显示 "Every square matches the dotted line"。转动图层或换位置后，红框和结果清掉，等下次 Check。

### 界面

- 入口：Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 一页完成，从上到下：一句任务说明；博士卡片（博士头像、卡片原文、找到晶石的顺序 EARTH → TIME → LIFE）；两条规则；叠好的预览（淡黄色虚线正方形，已放进位置的图层叠在上面，下层先画，实心块不透明，被盖住的线不画）；虚线说明。
- 预览下面：三片图层卡片并排，每张卡片下面一个 Turn ↻；再下面 Top / Middle / Bottom 三个位置，先点一片，再点一个位置。
- 按 Check 后，预览里对不上的格子画红框，下面一行显示结果（✓，或 ✗ 加红框数目）。底部按钮 Check（三个位置没放满时不能按）。
- 图层上只有直线和拐角，没有半段线。

### NOVA 引导与对白

**开场引导**

- （触发：在第 1 步时打开（每次都说））**COMPASS**：THREE CRYSTALS DETECTED. ALIGN THE LAYERS.
- **NOVA**：Each crystal has a see-through layer. When they line up, the light makes one loop: the dotted square.
- **NOVA**：Dr. Orion's card tells us which layer goes on top. Put the layers in the slots, then turn them until their lines sit on the dotted square.

**过程中**

- （触发：顺序错（每次都说））**COMPASS**：ORDER INCORRECT.
- **NOVA**：Read Dr. Orion's card again. Which crystal did you find third? Where does the card say it goes?

**过程中**

- （触发：顺序对但线没有全部落在虚线上（每次都说））**NOVA**：Not yet. The red squares don't match the dotted line. Turn the layers and try again.

**完成**

- **COMPASS**：ALIGNMENT COMPLETE. FULL CONTROL UNLOCKED.
- **COMPASS**：PRIVATE CHANNEL OPEN. SIGNAL SENT.
- **NOVA**：The Compass is calling on a channel only Dr. Orion's equipment knows. Now we wait.
- **NOVA**：Wait. Two calls are coming in on the private channel. At the same time.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入客舱。Items 里的星盘有红点和 Open 按钮。
- 完成：Check 通过后，题目停在星盘页，台词播完、按 Continue 后弹出证据卡 Crystal order，关掉后直接进入 9.2。
- 中途离开：叠放顺序和每片图层的朝向都保留；上次 Check 的红框也保留，转动图层或换位置后清掉。

### 谜题数据

- 开始时的三片图层和叠好后的样子（红 LIFE、绿 EARTH、蓝 TIME；半段线画到中心的小圆点）：<br><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="LIFE start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="17.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="17.0" x2="17.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="56" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="82" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="56" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="32" y="32" width="22" height="22" rx="3" fill="#d9534f"/><line x1="17.0" y1="69.0" x2="17.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="30" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/></svg><br>LIFE</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="EARTH start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="17.0" y1="43.0" x2="17.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><rect x="32" y="32" width="22" height="22" rx="3" fill="#3f9b55"/><rect x="58" y="32" width="22" height="22" rx="3" fill="#3f9b55"/><line x1="17.0" y1="69.0" x2="17.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="69.0" x2="82" y2="69.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="69.0" x2="56" y2="69.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="30" y2="95.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/></svg><br>EARTH</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="TIME start" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="17.0" y1="17.0" x2="30" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="17.0" x2="17.0" y2="30" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="56" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="30" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="82" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="56" y2="17.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="56" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="30" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="82" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="43.0" x2="56" y2="43.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/></svg><br>TIME</span><span style="display:inline-block;text-align:center;font-size:13px"><svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Solved stack" style="background:#0f1c2e;border-radius:6px;margin:4px 8px 4px 0"><line x1="4" y1="4" x2="108" y2="4" stroke="#2c3e57"/><line x1="4" y1="4" x2="4" y2="108" stroke="#2c3e57"/><line x1="4" y1="30" x2="108" y2="30" stroke="#2c3e57"/><line x1="30" y1="4" x2="30" y2="108" stroke="#2c3e57"/><line x1="4" y1="56" x2="108" y2="56" stroke="#2c3e57"/><line x1="56" y1="4" x2="56" y2="108" stroke="#2c3e57"/><line x1="4" y1="82" x2="108" y2="82" stroke="#2c3e57"/><line x1="82" y1="4" x2="82" y2="108" stroke="#2c3e57"/><line x1="4" y1="108" x2="108" y2="108" stroke="#2c3e57"/><line x1="108" y1="4" x2="108" y2="108" stroke="#2c3e57"/><line x1="43.0" y1="69.0" x2="56" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="69.0" x2="30" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="69.0" x2="82" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="69.0" x2="56" y2="69.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="56" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="95.0" x2="30" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="82" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="95.0" x2="56" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="95.0" y2="82" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="95.0" x2="82" y2="95.0" stroke="#3b7dd8" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="17.0" x2="95.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="17.0" x2="82" y2="17.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="56" y2="43.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="43.0" x2="30" y2="43.0" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="43.0" x2="95.0" y2="30" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="43.0" x2="95.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><rect x="32" y="58" width="22" height="22" rx="3" fill="#3f9b55"/><rect x="58" y="58" width="22" height="22" rx="3" fill="#3f9b55"/><line x1="95.0" y1="69.0" x2="95.0" y2="56" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="95.0" y1="69.0" x2="95.0" y2="82" stroke="#3f9b55" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="17.0" x2="17.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="56" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="43.0" y1="17.0" x2="30" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="82" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="69.0" y1="17.0" x2="56" y2="17.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="30" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="43.0" x2="17.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><rect x="32" y="32" width="22" height="22" rx="3" fill="#d9534f"/><line x1="17.0" y1="69.0" x2="17.0" y2="56" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="69.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="17.0" y2="82" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/><line x1="17.0" y1="95.0" x2="30" y2="95.0" stroke="#d9534f" stroke-width="5" stroke-linecap="round"/></svg><br>叠好后</span>
- 目标回路是沿板子边缘走一圈的正方形（12 格）。每片图层负责正方形的一部分：LIFE 是左边和上边（一个大 L），EARTH 是右上角，TIME 是右下角。程序验证：即使允许每片任意转和翻（8 × 8 × 8 = 512 种摆法，乘以 6 种叠放顺序），也只有 LIFE、EARTH、TIME 这个顺序能叠出这个正方形，其他 5 种顺序一种都不成立。游戏里只能转：三片各 4 种朝向共 64 种，按正确顺序只有 4 种叠出正方形，它们是同一张图整摞一起转，画出来是同一个正方形，都算对。其他转法至少有 3 格对不上，不会出现只差一个角的假答案；开始时有 8 格对不上。
- 错的顺序为什么不行：LIFE 的实心块下面藏着 EARTH 中间的一小段线，EARTH 的两格实心块下面藏着 TIME 中间的两小段线；顺序一换，这些线露在正方形里面，就不是一个干净的回路了。

### 答案

LIFE 在上、EARTH 在中、TIME 在下；LIFE 不转，EARTH 从开始的位置 Turn 两次，TIME 也 Turn 两次。整摞一起多转几下（例如三片各再转一次）也算对。叠好后是沿板子边缘一圈的正方形回路（见上图），和虚线完全重合。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Read Dr. Orion's card on the Compass. What does it say about the third one?
2. Start with the order you found them: EARTH, TIME, LIFE. The card tells you which one moves. Then turn each layer so its lines sit on the dotted square.
3. List them in the order you found them, then move only the third one to the front. The first in your new list goes on top. Then turn one layer at a time and press Check: fewer red squares means you are closer.

### 备注

回收第 1 章的卡片，387 由此得出，10.7 的最终授权 134387 不受影响。星盘只检查几何条件，不给建议，NOVA 可以提醒卡片在日志里。图层和唯一性都用程序穷举验证过，并写成了正式测试。按家长的要求，这道题保持简单：一页完成，只能转不能翻，目标是虚线画出的正方形，按 Check 后对不上的格子标红框。

## 9.2 Who Is the Real Orion?

约 10 分钟 · 产出：确认 Caller 2 是博士；证据卡 Dr. Orion verified

### 互动

- Task goal: Find out which caller is the real Dr. Orion.
- 9.1 完成后私人通道上同时进来两个呼叫，都自称是博士，声音和样子都一样。
- 第 1 步，问问题：四张问题卡，每点一张，对话区先显示 Agent Z 问的话，再是 Caller 1、Caller 2 依次回答。胸牌号码和项目名称，两人答得一样；12 月 18 日去了哪里、走之前那晚写了什么，两人答得不一样。
- 第 2 步，找出矛盾：四个问题都问过后，来电窗口里的每条回答都可以点。孩子点一条认为是假的回答，再从下面列出的日志证据卡里选一张能证明它是假的卡，按 Check。
- 本章开始时，日志里带上前几章的相关证据卡：日历、项目日志（消息在 23:52 被删除）、博士的纸条（第 1 章），DEEP STAR 档案（第 5 章），DEEP STAR 门禁记录（第 6 章），DEEP STAR 电力、DEEP STAR 空气（第 8 章）。
- 星盘只判断孩子点的回答是否和记录矛盾、选的卡能否证明这一点，不替孩子判断谁更可信。

### 界面

- 入口：9.1 完成后直接进入（星盘的私人通道）
- 解锁：9.1 完成
- 方式：听、看
- 上方两个来电窗口 Caller 1 / Caller 2，两个头像一样，下面各自列出回答过的问题和回答。
- 问题卡四张，一直可以点，再点就再听一遍。
- 四个问题都问过后：来电窗口里的每条回答变成可以点的按钮（点中高亮，点别的就换）；下面一组 "Which card proves it?"，列出日志里所有证据卡（标题加全文），点一张选中；底部 Check（回答和卡都选了才能按）。

### NOVA 引导与对白

**开场引导**

- （触发：在提问这一步打开（每次都说））**NOVA**：Two callers, and both say they are Dr. Orion.
- **CALLER 1**：Agent Z! It's Dr. Orion. I'm so glad the Compass found you.
- **CALLER 2**：Agent Z, this is Dr. Orion. Thank you for keeping the crystals safe.
- **NOVA**：Same voice. Same face. Ask them questions, and check every answer against your journal.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What number was on your badge?
- **CALLER 1**：My badge number is six. It says Team Lead.
- **CALLER 2**：Six. It says Team Lead, but everyone just calls me Orion.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What is your project called?
- **CALLER 1**：Project Voyager. We started it in 2018.
- **CALLER 2**：Project Voyager. We started it in 2018, the year of our team photo.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：Where did you go on December 18?
- **CALLER 1**：I went to check our stations on the coast. DEEP STAR was shut down in 2024. Nobody goes down there anymore.
- **CALLER 2**：I went down into DEEP STAR at seven in the morning. That's the DS on my calendar.

**过程中**

- （触发：点这张问题卡（每次都说））**Z**：What did you write the night before you left?
- **CALLER 1**：Nothing. I went to bed early that night. I didn't write any messages.
- **CALLER 2**：A note: if the radio ever speaks in numbers, look behind the brass bookend. Someone deleted it, but you found it.

**过程中**

- （触发：第一次问胸牌）**NOVA**：They both know that one.

**过程中**

- （触发：第一次问项目名称）**NOVA**：Same answer again. But facts like that are in Dr. Orion's files. Anyone who read them would know.

**过程中**

- （触发：第一次问 12 月 18 日）**NOVA**：Different answers! Only one of them can be true. What do your records say?

**过程中**

- （触发：第一次问走之前那晚）**NOVA**：Different answers again. Remember the desk plaque: trust only records you can check twice.

**过程中**

- （触发：四个问题都问过；回答从这时可以点）**NOVA**：Now tap an answer that our records prove wrong. Then pick the card from your journal that proves it.

**开场引导**

- （触发：四个问题都问过后重新打开）**NOVA**：Now tap an answer that our records prove wrong. Then pick the card from your journal that proves it.

**过程中**

- （触发：点的回答和记录一致（每次都说））**NOVA**：That answer matches our records. Look for one that doesn't.

**过程中**

- （触发：回答对、卡不能证明（每次都说））**NOVA**：Read that card again. Does it really say something different from that answer?

**完成**

- **NOVA**：Our records prove Caller 1 wrong. So Caller 2 is the real Dr. Orion!
- **ORION**：Well done, Agent Z. Caller 1 is an old helper program from the project archive. It learned to talk like me by reading my files.
- **ORION**：But someone changed those files, so it only knew the changed story.
- **ORION**：You did exactly the right thing. You didn't trust a voice. You checked it against your records.

### 完成、退出与衔接

- 入口：9.1 完成后自动打开；离开后可以从 Items → 星盘重新打开。
- 完成：Check 通过后停在通话页，台词播完、按 Continue 后弹出证据卡 Dr. Orion verified，关掉后回到客舱播放结尾对白；最后一句旁边有 See the mission report。
- 中途离开：问过的问题、两边的回答、点中的回答和选的证据卡都保留。

### 谜题数据

- 问题卡和两边的回答（游戏内文字）：What number was on your badge? → Caller 1："My badge number is six. It says Team Lead." Caller 2："Six. It says Team Lead, but everyone just calls me Orion." / What is your project called? → Caller 1："Project Voyager. We started it in 2018." Caller 2："Project Voyager. We started it in 2018, the year of our team photo." / Where did you go on December 18? → Caller 1："I went to check our stations on the coast. DEEP STAR was shut down in 2024. Nobody goes down there anymore." Caller 2："I went down into DEEP STAR at seven in the morning. That's the DS on my calendar." / What did you write the night before you left? → Caller 1："Nothing. I went to bed early that night. I didn't write any messages." Caller 2："A note: if the radio ever speaks in numbers, look behind the brass bookend. Someone deleted it, but you found it."
- 和记录矛盾的回答，以及能证明它是假的卡（程序和测试列全了）：Caller 1 对 12 月 18 日的回答（DEEP STAR 关了、没人下去）可以用 DEEP STAR door log、Wall calendar、DEEP STAR power、DEEP STAR air 证明；Caller 1 对走之前那晚的回答（什么都没写）可以用 Project log、Dr. Orion's note 证明。Caller 2 的四条回答都和记录一致。
- DEEP STAR archive 写着 NAVIGATOR 说 DEEP STAR 2024 年关了，和 Caller 1 说的一样。那是被改过的记录，不能用来证明 Caller 1 错。
- Caller 1 是项目档案里的一个助手程序，读博士的文件学会了像他一样说话。文件被人改过（DEEP STAR 从设施列表里被删掉，那晚的消息被删除），所以它说的是改过之后的版本。
- 按钮旁的提示（不是台词）：Tap an answer, then pick a card.

### 答案

点 Caller 1 对 "Where did you go on December 18?" 的回答，配 DEEP STAR door log、Wall calendar、DEEP STAR power、DEEP STAR air 中任意一张；或者点 Caller 1 对 "What did you write the night before you left?" 的回答，配 Project log 或 Dr. Orion's note。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Ask all four questions. Do any answers sound different from what you found on this trip?
2. Open your journal. Look for cards about December 18, and about Dr. Orion's last night in the office.
3. For each answer, ask: is there a card that says something different? Tap that answer, then pick that card.

### 备注

身份验证和事件证据是两件事：确认是博士，不等于他说的每句话都不用核实。另一个呼叫者是档案里的助手程序，不是恶意 AI，避免提前把 NAVIGATOR 塑造成坏人。它的错来自被改过的文件，和结尾审计记录对得上（DEC 19 DEEP STAR 被从设施列表删掉）。回应第 1 章的铭牌：Trust only records you can check twice。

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
