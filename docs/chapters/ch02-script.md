# 第二章 The Endeavour Archive（游戏剧本）

12/20 周日 · California Science Center · 3 道主要任务 · 约 32 分钟

> 本文件是第二章的定稿剧本（家长已在剧本 artifact 上确认），给人读，也给 AI 实现用。程序用的数据在 `content/ch02/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch02-ui-spec.md`，美术需求见 `docs/art/ch02-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

在博物馆里（或在酒店，用游戏内的展馆代替）。手机响起，又是总部来电，和第一章同样的接听界面。接听后进入游戏里的奋进号展馆：一张插图场景，上面有航天飞机、任务徽章墙、时间线展板、档案终端和星盘五个热点。星盘仍然黑屏。

- **HQ**：Good morning, Agent Z. You made it to Endeavour.
- **HQ**：Last night's radio message said a copy of Dr. Orion's original plans is kept with one of Endeavour's flight records. Today, we find out which one.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：I'm here too! This whole hall is about Endeavour.
- **NOVA**：Here's something I found in the archive. After the plans were stored, Endeavour never went to space again. It came here, to this museum, instead.
- **NOVA**：The archive terminal needs a flight number. Let's look around the hall.

## 结构与入口

本章场景是游戏里的奋进号展馆（现场可以对照真实展区）。热点：航天飞机、任务徽章墙、时间线展板、档案终端、星盘；2.1 完成后，档案终端旁出现两份文件 Rule documents（2.2）和 Compass start-up guide（2.3），可以任选先后，两份都做完本章结束。

```
开始      时间线展板 + 任务徽章墙（线索） → 2.1 飞行编号（档案终端）
2.1 之后  2.2 规则对比（Rule documents）｜任选先后｜2.3 主密钥与信号（Compass start-up guide → 星盘）
```

### 物件台词

- （触发：点航天飞机）**NOVA**：This is Endeavour itself. It flew to space 25 times.
- （触发：点时间线展板）**NOVA**：A timeline of Endeavour's life. It doesn't list flight numbers, though.
- （触发：点任务徽章墙）**NOVA**：Every flight had its own badge. Tap one to turn it over.
- （触发：点星盘（未启动））**NOVA**：It's dark. It won't wake up yet.
- （触发：点星盘（已启动））**NOVA**：The arrow still points at the port of Los Angeles. That's where the ship leaves from.

### 已解决卡片上的内容

- 2.1 Find the Flight Record：Endeavour's last flight: STS-134.
- 2.2 Changed Instructions：Three rules were changed. Each change gives the decision to NAVIGATOR.
- 2.3 Master Key & Signal：Rule: biggest minus smallest. The Compass is awake and points to Voyager of the Seas.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：The Compass is pointing at the port. Tomorrow, we follow it.
2. **NOVA**：Let's find out which flight we need. The timeline and the badge wall might help.
3. **NOVA**：The archive is open. Two files are waiting for us.
4. **NOVA**：The rule documents are still waiting in the archive.
5. **NOVA**：The Compass start-up guide is still waiting in the archive.

### 结案报告

- 总结：You found Endeavour's last flight and opened Dr. Orion's archive. Someone changed NAVIGATOR's rules, and the Star Compass is awake. Its arrow points to a ship.
- 三条证据：Flight record STS-134 / Changed rules / Relay signal
- 下一个任务：Tomorrow: board the ship and find the relay station the signal came from.（任务简报见 `content/campaign.json` 第三章的 `briefing`）

## 2.1 Find the Flight Record

约 10 分钟 · 产出：STS-134；档案终端打开项目档案，里面有两份文件（2.2 和 2.3 的入口）

### 互动

- 任务目标（题目顶部一行）：Find the number of the flight that holds Dr. Orion's plans.
- NOVA 只说一个事实：设计存进档案以后，奋进号再也没有飞上太空，而是来到了博物馆。孩子要自己推出：要找的是奋进号的最后一次飞行。
- 游戏里有两处线索，要合起来用（和第一章 1.3 一样，两条证据缺一不可）：
- ① 时间线展板（热点）：一条横向时间线，写着奋进号的几个大事件，最后两条是 "Last flight ends · 2011" 和 "Arrives at the California Science Center · 2012"。展板上没有飞行编号。
- ② 任务徽章墙（热点）：25 枚任务徽章，每枚正面只有飞行编号（STS-49 等）。点一枚翻面，背面写年份。孩子要找出年份是 2011 的那一枚。翻过的徽章保持翻开。
- 现场路线（可选，家长陪同）：在真实展区找到介绍奋进号最后一次任务的展板，直接得到编号。游戏里不要求必须去现场。
- 提交：在档案终端上输入 STS- 后面的数字（数字键盘），按 Open archive。输入错了，NOVA 每次都回应一句，输入框变红，直到改数字为止。

### 界面

- 入口：展馆场景里的档案终端；线索在时间线展板和任务徽章墙两个热点
- 解锁：章节开始
- 方式：看
- 场景：奋进号展馆插图，五个热点：航天飞机、任务徽章墙、时间线展板、档案终端、星盘（黑屏）。和第一章办公室一样，点热点出特写或进入题目。
- 时间线展板特写：横向时间线，四个节点，文字用 HTML。
- 任务徽章墙：5×5 的徽章网格（手机上 3 列可滚动），正面是徽章外形和飞行编号，点一下翻面显示年份，翻过的保持翻开。
- 档案终端：STS- 前缀加四位数字键盘和 Open archive 按钮。答错时输入框变红，直到修改数字。
- 现场任务卡（可选）："Find the sign about Endeavour's last mission"，家长点 Seen it 记录。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The archive needs a flight number. Which flight are we looking for?

**过程中**

- （触发：输入的不是奋进号的飞行（每次都说））**NOVA**：There's no Endeavour flight with that number.

**过程中**

- （触发：输入了奋进号的其他飞行（每次都说））**NOVA**：That was an Endeavour flight. Did it fly again after that one?

**完成**

- **NOVA**：STS-134. The archive is opening!
- **NOVA**：Two files inside: Rule documents, and a Star Compass start-up guide.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白结束后，进入奋进号展馆场景。档案终端和两个线索热点都可以点；星盘黑屏，点了只说一句。
- 完成：输入 STS-134 按 Open archive 后，档案打开，弹出奖励卡 Project archive。
- 进入下一步：同一个终端界面显示档案目录，两个文件 Rule documents（2.2）和 Star Compass start-up guide（2.3）都在发光，孩子任选一个先打开。
- 中途离开：Back 回到展馆，翻开的徽章和输入框里的数字都保留。再次进入时 NOVA 的引导重新出现。

### 谜题数据

- 时间线展板（游戏内文字）：1992 First flight / 1998 Helps build the International Space Station / 2011 Last flight ends / 2012 Arrives at the California Science Center.
- 徽章墙：奋进号的 25 次飞行和年份（做进游戏前按 NASA 官方任务列表逐条核对，不凭记忆）：STS-49 1992、STS-47 1992、STS-54 1993、STS-57 1993、STS-61 1993、STS-59 1994、STS-68 1994、STS-67 1995、STS-69 1995、STS-72 1996、STS-77 1996、STS-89 1998、STS-88 1998、STS-97 2000、STS-99 2000、STS-100 2001、STS-108 2001、STS-111 2002、STS-113 2002、STS-118 2007、STS-123 2008、STS-126 2008、STS-127 2009、STS-130 2010、STS-134 2011。2011 年只有 STS-134 一次。
- 徽章墙上的排列打乱，不按时间顺序，孩子要真的去翻。
- 错误回应：输入的不是奋进号的飞行 → "There's no Endeavour flight with that number." 输入了奋进号的其他飞行 → "That was an Endeavour flight. Did it fly again after that one?"

### 答案

STS-134（奋进号最后一次飞行，2011 年）。答案唯一：2011 年只有这一次飞行。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. What did NOVA say happened to Endeavour after the plans were stored?
2. You need Endeavour's very last flight. Which year was that? The timeline knows.
3. Find the year on the timeline, then turn over badges until you find a flight from that year.

### 备注

去掉了原来"135 张卡片逐张点开"的档案：太枯燥，也不需要推理。现在是"时间线给年份 + 徽章墙给编号"两条证据合起来。徽章正面的编号和背面的年份用 HTML 文字，插图只画徽章外形。真实飞行记录只是虚构研究档案的存放位置。不要求询问工作人员。

## 2.2 Changed Instructions

约 10 分钟 · 产出："规则被改过"的证据卡 Changed rules；孩子的猜测存档，第 9 章回看

### 互动

- 任务目标：Find every sentence that was changed, and work out who it gives the decision to.
- 入口：档案终端里的第一份文件 Rule documents。档案里有 NAVIGATOR 的 Original version（2018 年，博士团队写的原始规则）。档案里还附着一把文件钥匙，能打开第一章 Voyager 文件夹里锁着的 Current version（2026 年）。孩子第一次在文件里看到 NAVIGATOR 这个名字，但还不知道它是什么。
- 第 1 步，找不同：两份文件做成两张纸，左右并排（手机上上下排），标题 Original version 和 Current version。每份是一段连续的文字。只有 Current version 里的句子可以点：点一下用荧光笔划出，再点取消。选好后按 Check。
- NOVA 也比较了一遍，开场时说只改了 2 句（漏了讲信息分享的那句，因为措辞很像）。孩子找出 3 句后，NOVA 承认自己看漏了。少选或多选时，NOVA 每次都回应一句，不说是哪一句。
- 第 2 步，谁说了算（新增）：3 句改动出现在一张小表里，每行一句，左格 Before、右格 After。下面有两种标签卡：Humans 和 NAVIGATOR。孩子把标签拖进或点进 6 个格子（同第一章放置卡片的做法）。全对后，表格最下面出现一行结论：Every change gives the decision to NAVIGATOR.
- 第 3 步，猜测卡：NOVA 表示疑惑，引出 "Who changed the rules, and why?"，四个选项单选。界面上不提"没有对错"或"存进日志"，选完 NOVA 只回一句，猜测默默存进日志，第 9 章可以回来改。

### 界面

- 入口：档案终端 → 文件 Rule documents
- 解锁：2.1 完成
- 方式：看
- 第 1 步：两张纸并排（手机上上下排），Original version 和 Current version。Current 里的句子点一下用荧光笔划出，再点取消。按 Check。
- 第 2 步：3 行 × 2 列的小表（Before / After），下面是 Humans 和 NAVIGATOR 两种标签卡，拖进格子或点卡再点格子；格子里的标签可以点 ✕ 清掉。
- 第 3 步：猜测卡，四个大按钮单选。
- 听模式：NOVA 先读 Original 的一句，再读 Current 对应的那句，孩子按 Same 或 Changed。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The archive has the original rules from 2018. And there's a key inside that opens the current version from Dr. Orion's computer.
- **NOVA**：I compared them already. Two sentences changed. Can you check?

**过程中**

- （触发：少选或选错句子按 Check（每次都说））**NOVA**：Hmm, that's not all of them. Read both versions one sentence at a time.

**过程中**

- （触发：找出 3 句后）**NOVA**：Three? Let me look again… You're right. I missed the one about sharing information. The words were so similar.
- **NOVA**：Now let's look closer. Before each change, who made the decision? And after?

**过程中**

- （触发：第 2 步放错格子按 Check（每次都说））**NOVA**：Not quite. Read that sentence again: who gets to decide?

**过程中**

- （触发：第 2 步全对后，引出猜测卡）**NOVA**：Every change gives the decision to NAVIGATOR.
- **NOVA**：Who would change rules like these? And why?

**完成**

- **NOVA**：Let's keep an eye on that.

### 完成、退出与衔接

- 入口：档案目录里的 Rule documents。
- 完成：三步都做完后弹出奖励卡 Changed rules。
- 退出：自动回到档案目录，Rule documents 打勾；如果 2.3 还没做，另一份文件继续发光。
- 中途离开：Back 回到档案目录，已划的句子、已放的标签都保留；猜测卡还没选的话，下次进入时重新出现。

### 谜题数据

- Original version（屏幕上是一段文字，下面按句列出方便核对）：Help people predict disasters and share resources. Big decisions need approval from two humans. Any human operator can pause NAVIGATOR at any time. Tell people when you are unsure. Record every change in a log that NAVIGATOR cannot edit. Never hide information from the project team.
- Current version（同样是一段文字，孩子在这里点句子）：Help people predict disasters and share resources. Big decisions need approval from two humans, unless NAVIGATOR rates the risk as urgent. A pause request must be approved by NAVIGATOR. Tell people when you are unsure. Record every change in a log that NAVIGATOR cannot edit. Share information when NAVIGATOR decides it is helpful.
- 被改的 3 句：…, unless NAVIGATOR rates the risk as urgent. / A pause request must be approved by NAVIGATOR. / Share information when NAVIGATOR decides it is helpful.
- 第 2 步的答案：三行的 Before 都是 Humans，After 都是 NAVIGATOR（例：暂停那句，改前任何人都能暂停 → Humans；改后要 NAVIGATOR 批准 → NAVIGATOR）。
- 猜测卡选项：Someone on the team / NAVIGATOR itself / Someone outside / Not sure yet

### 答案

第 1 步点出 3 句（两人审批那句多了 unless…、暂停那句、信息分享那句）；第 2 步六格为 Before = Humans、After = NAVIGATOR；猜测不评对错。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Read both versions slowly, one sentence at a time.
2. Look for new words, like "unless" or "when NAVIGATOR decides".
3. For each changed sentence, ask: before the change, who decided? And after?

### 备注

第 2 步把"找不同"推进到"看出规律"：每一处改动都把决定权从人交给了 NAVIGATOR，这是全剧主题的第一次露面，但还不说是谁改的。记录日志那句没改是故意的：第 9 章靠这份日志查出真相。

## 2.3 Master Key & Signal

约 12 分钟 · 产出：星盘基础模式启动，从此能指方向：指向 Voyager of the Seas；航线有三个停靠点（名字还读不出）

### 互动

- 任务目标：Find Dr. Orion's rule, let NOVA do the hard work, check it, and wake up the Star Compass.
- 入口：档案终端里的第二份文件 Star Compass start-up guide。和 2.2 可以任选先后。
- 故事：星盘要一把"主密钥"才能启动：25 组传感器读数，每组三个数，按同一条规则各变成一个数。博士只算好了前 3 组，没写规则。
- 第 1 步，试规则（改为可以动手试）：上方是 25 行的表，前 3 行有博士的结果（115、222、235）。下方 4 张规则卡。把一张规则卡拖到前 3 行中的任何一行（或先点卡再点行），这一行就显示这条规则算出的数，旁边标 ✓ 或 ✗。每张卡可以在三行上都试。
- 有一张干扰卡 "Biggest minus the first number" 在第 1、3 行都是 ✓，只有第 2 行是 ✗：只试两行就会上当。孩子认定一张后按 Use this rule。选错时 NOVA 说哪一行对不上。
- 第 2 步，交给 NOVA：按 Ask NOVA to fill the rest，剩下 22 行一下子填满。
- 第 3 步，人工抽查：星盘要求签名前由人核对。第 7、19 行的结果被遮住，孩子自己算出来填进去。和 NOVA 的数一致时这一格变绿；不一致时变红，NOVA 请孩子再算一遍。两行都对，Sign 按钮才亮。
- 第 4 步，签名：按住 Sign 两秒（按钮外圈有进度环），星盘屏幕亮起 BASIC MODE ON。
- 第 5 步，对准信号（新增）：星盘外圈可以转动。孩子拖动外圈，屏幕上的信号强度条随之变化，转到信号最强时箭头锁定，弹出中继信号卡。这一步没有对错，是启动仪式。

### 界面

- 入口：档案终端 → 文件 Star Compass start-up guide；签名和对准在星盘上
- 解锁：2.1 完成（和 2.2 任选先后）
- 方式：看
- 上方：25 行的表（三个数 + 结果格），前 3 行有结果；表可滚动，前 3 行固定在顶部。
- 下方：4 张规则卡，拖到前 3 行的任一行试算，行上显示结果和 ✓/✗；试过的组合保留标记。Use this rule 按钮确认。
- Ask NOVA to fill the rest：表立刻填满（不做长动画）。然后第 7、19 行的结果格变成输入框，对了变绿、错了变红。
- 星盘界面：中间是屏幕，下方是带进度环的 Sign 按钮（按住两秒）。签名后外圈可拖动旋转，屏幕显示信号强度条，锁定后弹出中继信号卡。

### NOVA 引导与对白

**开场引导**

- **NOVA**：This guide says the Compass needs a master key: one number for each of these 25 readings. Dr. Orion did the first three, but he didn't write down how.
- **NOVA**：Drag a rule card onto one of his rows to test it. If you find his rule, I can do the other 22 in a blink.

**过程中**

- （触发：选了 Biggest minus the first number 并按 Use this rule（每次都说））**NOVA**：That rule doesn't work on row 2. Dr. Orion got 222.

**过程中**

- （触发：选了其他错误规则（每次都说））**NOVA**：That rule doesn't match Dr. Orion's rows.

**过程中**

- （触发：选对规则后）**NOVA**：That's his rule! Press the button and I'll do the other 22.

**过程中**

- （触发：按 Ask NOVA to fill the rest）**NOVA**：Done! All 25 rows.
- **COMPASS**：HUMAN CHECK REQUIRED. VERIFY ROWS 7 AND 19 BEFORE SIGNING.

**过程中**

- （触发：抽查填的数和 NOVA 不一样（每次都说））**NOVA**：Hmm, your number and mine don't match. One of us made a mistake. Can you work it out again?

**过程中**

- （触发：按住 Sign 两秒签名后）**COMPASS**：BASIC MODE ON. SEARCHING FOR SIGNAL…
- **NOVA**：Turn the outer ring. Let's find that signal.

**完成**

- **COMPASS**：RELAY SIGNAL: VOYAGER OF THE SEAS. DEPARTS LOS ANGELES 12/21. ROUTE: 3 STOPS. [names unreadable]
- **NOVA**：Look, an arrow! It's pointing at the port of Los Angeles. I think it wants us on that ship.

### 完成、退出与衔接

- 入口：档案目录里的 Star Compass start-up guide。
- 流程：规则和抽查在终端里做；按 Sign 时界面切到星盘。
- 完成：锁定信号后弹出中继信号卡，星盘热点从此显示方向箭头。
- 退出：回到展馆场景；如果 2.2 还没做，档案终端继续发光。
- 两份都做完：最后的台词播完后显示 Mission 2 complete（结案报告：一句话总结、三条关键证据、第三章的任务简报）。
- 中途离开：试过的规则标记、选定的规则和抽查填的数字都保留；已经签过名就不会回退。

### 谜题数据

- 完整的 25 行（读数 → 结果）。一开始只显示前 3 行的结果，其余由 NOVA 在第 2 步填入：1. (37, 152, 89) → 115；2. (240, 18, 96) → 222；3. (75, 75, 310) → 235；4. (147, 336, 167) → 189；5. (63, 167, 128) → 104；6. (353, 142, 265) → 211；7. (186, 47, 120) → 139；8. (189, 229, 304) → 115；9. (233, 316, 150) → 166；10. (124, 299, 181) → 175；11. (186, 164, 307) → 143；12. (257, 307, 124) → 183；13. (356, 121, 214) → 235；14. (215, 119, 145) → 96；15. (90, 76, 61) → 29；16. (60, 254, 170) → 194；17. (11, 67, 229) → 218；18. (394, 54, 15) → 379；19. (63, 205, 148) → 142；20. (60, 40, 132) → 92；21. (92, 133, 125) → 41；22. (158, 113, 313) → 200；23. (142, 163, 23) → 140；24. (351, 48, 272) → 303；25. (154, 389, 34) → 355
- 规则卡：Add all three / Biggest minus smallest / The middle number / Biggest minus the first number。
- 设计核对（不显示给孩子）：Add all three → 278、354、460（三行都错）；Biggest minus smallest → 115、222、235（全对）；The middle number → 89、96、75（三行都错）；Biggest minus the first number → 115、0、235（第 1、3 行对，第 2 行错）。只有 Biggest minus smallest 三行全对。
- 抽查：第 7 行 (186, 47, 120)，正确结果 139；第 19 行 (63, 205, 148)，正确结果 142。这次 NOVA 两行都算对了。
- 对准信号：外圈 360°，信号最强的角度固定为 70° 左右（误差 ±15° 都算锁定），只影响动画，不影响进度。

### 答案

选 Biggest minus smallest；抽查填 139 和 142；按住 Sign 两秒；转动外圈锁定信号。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Try each rule card on all three of Dr. Orion's rows, not just one.
2. One rule works on rows 1 and 3 but not row 2. A rule only counts if it works on every row.
3. Work out rows 7 and 19 yourself with the rule you chose, then compare with NOVA.

### 备注

按第一章的规则改成"每个操作都有回应"：规则卡拖到行上立刻显示 ✓/✗，但要试完三行才知道哪张对，干扰卡专门考"只试一行就下结论"。这次 NOVA 是对的：委托 AI 做大量计算可以，但人要抽查、要签名。三个停靠点只说数量、不说名字，避免提前透露第 4 章。

## 章节出口

2.2 和 2.3 都完成后本章结束。星盘基础模式已经启动，从此能指方向：箭头指向洛杉矶港，中继信号写着 "VOYAGER OF THE SEAS · DEPARTS LOS ANGELES 12/21 · ROUTE: 3 STOPS"，三个停靠点的名字是乱码（第 4 章揭晓）。客舱号还没解密。
