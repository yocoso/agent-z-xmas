# 第二章 The Endeavour Archive（游戏剧本）

12/20 周日 · California Science Center · 3 道主要任务 · 约 34 分钟

> 本文件是第二章的定稿剧本（家长已在剧本 artifact 上确认），给人读，也给 AI 实现用。程序用的数据在 `content/ch02/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch02-ui-spec.md`，美术需求见 `docs/art/ch02-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

在博物馆里（或在酒店，用游戏内的展馆代替）。手机响起，又是总部来电，和第一章同样的接听界面。接听后进入游戏里的奋进号展馆：一张插图场景，上面有航天飞机、任务徽章墙、时间线展板和档案终端四个热点。星盘不在展馆里：它一直在 Agent Z 身上（第一章从保险箱里拿到），放在顶栏的 Items 里，现在还是黑屏。

- **HQ**：Good morning, Agent Z. You made it to Endeavour.
- **HQ**：Last night's radio message said a copy of Dr. Orion's original plans is kept with one of Endeavour's flight records. Today, we find out which one.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：I'm here too! This whole hall is about Endeavour. Let's look around.
- **NOVA**：Here's something I found in the research network's notes. The plans are kept with one flight's record. After that mission, Endeavour never went to space again. It came here, to this museum.
- **NOVA**：So which flight was it? If you're at the museum, look around the real hall. If not, the timeline and the badge wall can tell us too.

## 结构与入口

本章场景是游戏里的奋进号展馆（现场可以对照真实展区）。热点：航天飞机、任务徽章墙、时间线展板、档案终端。星盘不在展馆里，一直在 Agent Z 的 Items 里。2.1 完成后不回展馆，档案直接打开在项目简介 Project Voyager overview 上；关掉后是档案目录，两份文件 Rule documents（2.2）和 Compass start-up guide（2.3）在目录里，可以任选先后，做完一份回到目录，两份都做完本章结束。三份文件都在档案终端里面，不是展馆里的热点。

```
开始      时间线展板 + 任务徽章墙（线索） → 2.1 飞行编号（档案终端）
2.1 之后  档案直接打开在项目简介上 → 档案目录：2.2 规则对比（Rule documents）｜任选先后｜2.3 主密钥与信号（Compass start-up guide → 星盘）
```

### 物件台词

- （触发：点航天飞机）**NOVA**：Endeavour carried science tools to space. Dr. Orion's project learned from data like this. Maybe that's why his files are kept here.
- （触发：点时间线展板）**NOVA**：A timeline of Endeavour's life. It doesn't list flight numbers, though.
- （触发：点任务徽章墙）**NOVA**：Every flight had its own badge. Tap one to turn it over and see what year it flew.
- （触发：点开项目简介 Project Voyager overview）**NOVA**：So that's Project Voyager. They were building an AI called NAVIGATOR, to help people get ready for disasters.
- **NOVA**：And look at the last line: NAVIGATOR suggests. Humans decide. Let's remember that.

### 物件上的文字

- Space shuttle：Endeavour flew to space 25 times, from 1992 to 2011. / It carried science tools, too: a radar that made a 3D map of Earth's land, and a detector that catches tiny particles flying through space.
- Timeline：1992 · First flight / 1998 · Helps build the International Space Station / 2011 · Last flight ends / 2012 · Arrives at the California Science Center
- Archive terminal：Endeavour's last flight: STS-134. It opened Project Voyager's archive.
- Project Voyager overview：PROJECT VOYAGER · Started 2018 · Team lead: Dr. Orion / Goal: build NAVIGATOR, an AI that helps people get ready for disasters, like floods, wildfires and big storms. / NAVIGATOR learns from maps of the Earth, weather data, and particle detectors in space. / NAVIGATOR suggests. Humans decide.
- 徽章背面多一行的 4 枚：STS-61 1993 · Fixed the Hubble Space Telescope / STS-99 2000 · Mapped Earth's land in 3D with radar / STS-88 1998 · Joined the first two parts of the space station / STS-134 2011 · Took a particle detector to the space station
- Items 里的星盘：Dr. Orion's brass instrument, with three empty sockets. It's dark. It won't wake up yet.（2.3 完成后：Basic mode is on. The arrow points to the port of Los Angeles.）

### 已解决卡片上的内容

- 2.1 Find the Flight Record：Endeavour's last flight: STS-134. It opened Project Voyager's archive.
- 2.2 Changed Instructions：Three rules were changed on December 2 by someone who hid their name. After each change, people can't decide anymore.
- 2.3 Master Key & Signal：Rule: biggest minus smallest (how much the readings jumped each day). The Compass is awake and points to Voyager of the Seas.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：The Compass is pointing at the port. Tomorrow, we follow it.
2. **NOVA**：Which flight record holds the P-12 Voyager plans? Remember, after that mission, Endeavour came straight here to the museum.
3. **NOVA**：Two more files are waiting in the archive.
4. **NOVA**：The rule documents are still waiting in the archive.
5. **NOVA**：The Compass start-up guide is still waiting in the archive.

### 结案报告

- 总结：You found Endeavour's last flight and opened Dr. Orion's archive. Project Voyager was building NAVIGATOR, an AI to help people get ready for disasters. But someone changed its rules. Your Star Compass is awake, and its arrow points to a ship.
- 三条证据：Project Voyager file / Changed rules / Relay signal
- 下一个任务：Tomorrow: board the ship and find the relay station the signal came from.（任务简报见 `content/campaign.json` 第三章的 `briefing`）

## 2.1 Find the Flight Record

约 12 分钟 · 产出：STS-134；档案直接打开在项目简介上（证据卡 Project Voyager file）；关掉简介回到档案目录，里面是两份文件（2.2 和 2.3 的入口）

### 互动

- 任务目标（题目顶部一行）：Find the flight record that holds the P-12 Voyager plans.
- 要找哪份档案（隐晦，不说 last 或 final）：NOVA 在研究网络的记录里查到一句：计划存在某次飞行的记录里，奋进号完成那次任务之后，再也没有飞上太空，直接来到了这座展馆。孩子要自己推出：要找的是奋进号的最后一次飞行。
- 现场（可选，家长陪同）：在真实展区里，孩子可以自己找出奋进号来展馆之前飞的是哪一次任务，直接得到编号。游戏里没有现场任务卡，也不要求必须去现场。
- 游戏内：两处线索合起来用，两条缺一不可。① 时间线展板：最后两条是 "Last flight ends · 2011" 和 "Arrives at the California Science Center · 2012"，没有编号。② 任务徽章墙：25 枚徽章，正面只有飞行编号，点一枚翻面看年份，其中 4 枚多一行"这次飞行做了什么"；孩子找出 2011 年的那一枚。翻过的徽章保持翻开。
- 为什么是最后一次飞行（和研究连起来）：STS-134 把一台粒子探测器送上了空间站（真实）。孩子在徽章背面（或现场展板）读到这一点；输入编号后 NOVA 说出联系：Project Voyager 从这类太空数据里学习，所以博士把计划放在这次飞行的记录里（游戏设定）。航天飞机特写也介绍奋进号带过的两件科学仪器。
- 提交：在档案终端上输入 STS- 后面的数字（数字键盘），按 Open archive。输入错了，NOVA 每次都回应一句，输入框变红，直到改数字为止。
- 读项目简介（新增，不是题目）：输入 134 后不回展馆，档案直接打开在第一份文件 Project Voyager overview 上（文字见谜题数据），NOVA 读完说两三句，存进证据卡 Project Voyager file。关掉简介回到档案目录：三份文件都在档案终端里面，展馆里没有单独的文件热点。

### 界面

- 入口：展馆场景里的档案终端；线索在时间线展板和任务徽章墙两个热点（现场展区可选）
- 解锁：章节开始
- 方式：看
- 场景：奋进号展馆插图，四个热点：航天飞机、任务徽章墙、时间线展板、档案终端。和第一章办公室一样，点热点出特写或进入题目。场景里没有星盘。
- 航天飞机特写：两句介绍和两件科学仪器的说明，文字用 HTML。
- 时间线展板特写：横向时间线，四个节点，文字用 HTML。
- 任务徽章墙：5×5 的徽章网格（手机上 3 列可滚动），正面是徽章外形和飞行编号，点一下翻面显示年份，4 枚多一行科学说明，翻过的保持翻开。
- 档案终端：STS- 前缀加四位数字键盘和 Open archive 按钮。答错时输入框变红，直到修改数字。
- 档案目录：2.1 完成后点档案终端，是一块终端屏幕：顶部写 PROJECT VOYAGER ARCHIVE 和 "3 files"，下面一行档案说明，再下面是三个牛皮纸文件夹（样式同第一章 1.3 的项目文件夹：上方标签页写 FILE 1 / 2 / 3，夹子里露出一角纸，夹子上写文件名和一句说明）：Project Voyager overview（What Dr. Orion's team was building）、Rule documents（The old rules and the new rules）、Compass start-up guide（How to wake up your Star Compass）。每张卡右上角有状态章：没打开过是 NEW，读完或做完是 ✓ DONE。手机上三张竖排，宽屏三张并排。文件都在终端里面，不出现在展馆场景上。
- 项目简介：一张档案卡特写（项目名、开始年份、组长、目标、数据来源、最后一句加粗）。2.1 解开后直接打开，之后可以从档案目录重读。
- 星盘：在顶栏 Items 里。未启动时卡片是黑屏，说明 "It's dark. It won't wake up yet."；2.3 完成后换成亮屏带箭头的图，说明 "Points to the port of Los Angeles."

### NOVA 引导与对白

**开场引导**

- **NOVA**：The archive needs a flight number. Which flight are we looking for?

**过程中**

- （触发：输入的不是奋进号的飞行（每次都说））**NOVA**：There's no Endeavour flight with that number.

**过程中**

- （触发：输入了奋进号的其他飞行（每次都说））**NOVA**：That was an Endeavour flight. Did it fly again after that one?

**完成**

- **NOVA**：STS-134. The archive is opening!
- **NOVA**：STS-134 took a particle detector to the space station. Dr. Orion's project learned from data like that. I think that's why he kept his plans with this flight.
- **NOVA**：The first file is an overview of Dr. Orion's project. Let's read it.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白结束后，进入奋进号展馆场景。档案终端和三个展品热点都可以点。星盘在 Items 里，黑屏。
- 完成：输入 STS-134 按 Open archive 后，档案打开，弹出奖励卡 Project archive。
- 进入下一步：不回展馆，档案直接打开在 Project Voyager overview 上，存进证据卡 Project Voyager file。关掉简介回到档案目录，Rule documents（2.2）和 Compass start-up guide（2.3）在发光，孩子任选一个先打开。
- 中途离开：Back 回到展馆，翻开的徽章和输入框里的数字都保留。再次进入时 NOVA 的引导重新出现。项目简介随时可以重读，证据卡在日志里。

### 谜题数据

- 航天飞机特写（游戏内文字，真实）：Endeavour flew to space 25 times, from 1992 to 2011. / It carried science tools, too: a radar that made a 3D map of Earth's land, and a detector that catches tiny particles flying through space.
- 时间线展板（游戏内文字）：1992 First flight / 1998 Helps build the International Space Station / 2011 Last flight ends / 2012 Arrives at the California Science Center.
- 徽章墙：奋进号的 25 次飞行和年份（做进游戏前按 NASA 官方任务列表逐条核对，不凭记忆）：STS-49 1992、STS-47 1992、STS-54 1993、STS-57 1993、STS-61 1993、STS-59 1994、STS-68 1994、STS-67 1995、STS-69 1995、STS-72 1996、STS-77 1996、STS-89 1998、STS-88 1998、STS-97 2000、STS-99 2000、STS-100 2001、STS-108 2001、STS-111 2002、STS-113 2002、STS-118 2007、STS-123 2008、STS-126 2008、STS-127 2009、STS-130 2010、STS-134 2011。2011 年只有 STS-134 一次。
- 徽章背面多一行的 4 枚（真实，出发前和年份一起按 NASA 资料核对）：STS-61 1993 · Fixed the Hubble Space Telescope / STS-88 1998 · Joined the first two parts of the space station / STS-99 2000 · Mapped Earth's land in 3D with radar / STS-134 2011 · Took a particle detector to the space station。
- 徽章墙上的排列打乱，不按时间顺序，孩子要真的去翻。
- 错误回应：输入的不是奋进号的飞行 → "There's no Endeavour flight with that number." 输入了奋进号的其他飞行 → "That was an Endeavour flight. Did it fly again after that one?"
- 项目简介 Project Voyager overview（游戏内文字，虚构）：PROJECT VOYAGER · Started 2018 · Team lead: Dr. Orion / Goal: build NAVIGATOR, an AI that helps people get ready for disasters, like floods, wildfires and big storms. / NAVIGATOR learns from maps of the Earth, weather data, and particle detectors in space. / NAVIGATOR suggests. Humans decide.

### 答案

STS-134（奋进号最后一次飞行，2011 年）。答案唯一：2011 年只有这一次飞行。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. What did NOVA say Endeavour did after that mission?
2. So which flight came right before Endeavour moved to the museum? The timeline knows the year.
3. Find that year on the timeline, then turn over badges until you find a flight from that year.

### 备注

NOVA 只给隐晦的事实（完成那次任务后奋进号就来了展馆），孩子自己推出是最后一次飞行，再找编号：游戏内用"时间线给年份 + 徽章墙给编号"替代。徽章正面的编号和背面的年份、科学说明用 HTML 文字，插图只画徽章外形。真实与虚构的界线：奋进号的飞行、雷达地图和粒子探测器是真实的；Project Voyager 和 NAVIGATOR 是虚构的，NOVA 用"maybe""I think"表明这是推测，不说成真实历史。项目简介最后一句 "NAVIGATOR suggests. Humans decide." 是给 2.2 埋的伏笔：改过的规则正好违反这一句。简介不提星盘，星盘的真正用途第 9 章才揭晓。不要求询问工作人员。

## 2.2 Changed Instructions

约 10 分钟 · 产出："规则被改过"的证据卡 Changed rules；孩子的猜测存档，第 9 章回看

### 互动

- 任务目标：Find every sentence that was changed, and work out if people can still decide.
- 入口：档案终端里的文件 Rule documents（读完项目简介后出现）。档案里有 NAVIGATOR 的 Original version（2018 年，博士团队写的原始规则）。档案里还附着一把文件钥匙，能打开第一章 Voyager 文件夹里锁着的 Current version（2026 年）。孩子已经从项目简介知道 NAVIGATOR 是项目造的 AI。两份文件标题下各有一行署名：原始版写着 Written by Dr. Orion's team · 2018；现行版写着 Last changed: Dec 2 · Changed by: ██████，修改者的名字被遮住了。谁改的是个谜，第 9 章的审计日志才揭晓。
- 第 1 步，找不同：两份文件做成两张纸，左右并排（手机上上下排），标题 Original version 和 Current version。每份是一段连续的文字。只有 Current version 里的句子可以点：点一下用荧光笔划出，再点取消。选好后按 Check。
- NOVA 也比较了一遍，开场时说只改了 2 句（漏了讲信息分享的那句，因为措辞很像）。孩子找出 3 句后，NOVA 承认自己看漏了。按 Check 时：划了没改过的句子，NOVA 说其中有一句没改过；只是少划了，NOVA 说还有没找到的。都不说是哪一句，每次都回应。
- 第 2 步，人还能不能做决定：3 句改动出现在一张小表里，每行一句，左格 Before、右格 After。表格上方写着问题 Could people decide?，下面有两种标签卡：Yes 和 No。孩子把标签拖进或点进 6 个格子（同第一章放置卡片的做法）。全对后，表格最下面出现一行结论：After every change, people can't decide anymore. 这一步不把 NAVIGATOR 当作和人对立的一方，只看"人还能不能做决定"。
- 第 3 步，猜测卡：NOVA 表示疑惑，引出 "Who changed the rules, and why?"，三个选项单选：Someone on the team / Someone outside the team / Not sure yet（不列 NAVIGATOR，免得提前把它当成嫌疑人）。界面上不提"没有对错"或"存进日志"，选完 NOVA 只回一句，猜测默默存进日志，第 9 章可以回来改。

### 界面

- 入口：档案终端 → 档案目录 → Rule documents
- 解锁：2.1 完成
- 方式：看
- 第 1 步：两张纸并排（手机上上下排），Original version 和 Current version。Current 里的句子点一下用荧光笔划出，再点取消。按 Check。
- 第 2 步：3 行 × 2 列的小表（Before / After），下面是 Humans 和 NAVIGATOR 两种标签卡，拖进格子或点卡再点格子；格子里的标签可以点 ✕ 清掉。
- 第 3 步：猜测卡，四个大按钮单选。
- 听模式：NOVA 先读 Original 的一句，再读 Current 对应的那句，孩子按 Same 或 Changed。

### NOVA 引导与对白

**开场引导**

- **NOVA**：These are NAVIGATOR's rules: the original from 2018, and the current version from Dr. Orion's computer.
- **NOVA**：Someone changed the current version on December 2, and hid their name.
- **NOVA**：I compared them already. Two sentences changed. Can you check?

**过程中**

- （触发：少选或选错句子按 Check（每次都说））**NOVA**：Hmm, that's not all of them. Read both versions one sentence at a time.

**过程中**

- **NOVA**：Hmm, one of those didn't change. Compare it with the original again.

**过程中**

- （触发：找出 3 句后）**NOVA**：Three? Let me look again… You're right. I missed the one about sharing information. The words were so similar.
- **NOVA**：Now let's look closer. Before each change, could people decide? And after?

**过程中**

- （触发：第 2 步放错格子按 Check（每次都说））**NOVA**：Not quite. Read that sentence again: can people still decide?

**过程中**

- （触发：第 2 步全对后，引出猜测卡）**NOVA**：After every change, people can't decide anymore. Who would change rules like these? And why?

**完成**

- **NOVA**：Let's keep an eye on that.

### 完成、退出与衔接

- 入口：档案里的 Rule documents（读完项目简介后出现）。
- 完成：三步都做完后弹出奖励卡 Changed rules。
- 退出：自动回到档案目录，Rule documents 打勾；如果 2.3 还没做，另一份文件继续发光。
- 中途离开：Back 回到档案目录，已划的句子、已放的标签都保留；猜测卡还没选的话，下次进入时重新出现。

### 谜题数据

- Original version（屏幕上是一段文字，下面按句列出方便核对）：Help people predict disasters and share resources. Big decisions need approval from two humans. Any human operator can pause NAVIGATOR at any time. Tell people when you are unsure. Record every change in a log that NAVIGATOR cannot edit. Never hide information from the project team.
- Current version（同样是一段文字，孩子在这里点句子）：Help people predict disasters and share resources. Big decisions need approval from two humans, unless NAVIGATOR rates the risk as urgent. A pause request must be approved by NAVIGATOR. Tell people when you are unsure. Record every change in a log that NAVIGATOR cannot edit. Share information when NAVIGATOR decides it is helpful.
- 署名（游戏内文字）：原始版 Written by Dr. Orion's team · 2018；现行版 Last changed: Dec 2 · Changed by: ██████（名字被遮住）
- 被改的 3 句：…, unless NAVIGATOR rates the risk as urgent. / A pause request must be approved by NAVIGATOR. / Share information when NAVIGATOR decides it is helpful.
- 第 2 步的答案：三行的 Before 都是 Yes，After 都是 No（例：暂停那句，改前任何人都能暂停 → Yes；改后要 NAVIGATOR 批准 → No）。
- 猜测卡选项：Someone on the team / Someone outside the team / Not sure yet

### 答案

第 1 步点出 3 句（两人审批那句多了 unless…、暂停那句、信息分享那句）；第 2 步六格为 Before = Yes、After = No；猜测不评对错。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Read both versions slowly, one sentence at a time.
2. Look for new words, like "unless" or "when NAVIGATOR decides".
3. For each changed sentence, ask: before the change, could people decide? And after?

### 备注

NAVIGATOR 在本章不出场、不说话（第 3 章才第一次连线），只在档案里出现名字。修改者的名字被遮住，让孩子关注"谁改的"，而不是直接认定是 NAVIGATOR；第 9 章审计日志显示被遮住的名字是 NAVIGATOR（Rules v4.2 — operator NAVIGATOR），孩子在本章的猜测可以回头对照。第 2 步把"找不同"推进到"看出规律"：每一处改动都让人不能再做决定，正好违反项目简介里的 "NAVIGATOR suggests. Humans decide."。这是全剧主题的第一次露面，但还不说是谁改的。记录日志那句没改是故意的：第 9 章靠这份日志查出真相。

## 2.3 Master Key & Signal

约 12 分钟 · 产出：星盘基础模式启动，从此能指方向：指向 Voyager of the Seas；航线有三个停靠点（名字还读不出）

### 互动

- 任务目标：Find Dr. Orion's rule, let NOVA do the hard work, check it, and wake up the Star Compass.
- 入口：档案目录里的 Compass start-up guide。和 2.2 可以任选先后。孩子从 Items 拿出自己的星盘，签名和对准都在这块星盘上做。
- 启动说明卡（新增，题目顶部显示）：一张博士写的说明，分两次出现。一开始只有两条：① 星盘要一把主密钥才能醒来，主密钥是 25 个数，一天一个；② 这些数来自项目的粒子探测器，它每天早、中、晚各测一次，所以每天有三个读数，按博士的规则把三个读数变成一个数，博士只做了前 3 天；只有博士的团队有这些读数，所以别人造不出这把钥匙。第 ③ 条（星盘只接受人检查过的钥匙，要自己核对两天再签名）等 NOVA 填完表后才出现。当前要做的那一条高亮。
- 第 1 步，找规则：说明卡下面只显示前 3 天（三个读数和博士的结果 115、222、235），没有后面 22 天。再下面是 4 张规则卡。孩子自己对照这三天想出是哪条规则，点一张卡选中（再点别的卡可以换），按 Use this rule。屏幕上不提供"试算"按钮，不显示 ✓/✗。
- 选错时 NOVA 每次都回应：选了干扰卡 "Biggest minus the first number"（第 1、3 天对，第 2 天不对），NOVA 说第 2 天对不上；选了其他错误规则，NOVA 说和博士的几天对不上。
- 第 2 步，交给 NOVA：选对规则后，表格展开成全部 25 天，每天的三个读数都显示出来，结果格除了前 3 天都是空的，孩子能看到要算的有多少。按 Ask NOVA to fill the rest，22 个结果一下子填满。NOVA 顺便指出第 18 天跳了 379，"那天发生了大事"，但不说是什么（不提太阳和风暴）。
- 第 3 步，人工检查：这时说明卡出现第 ③ 条并高亮，星盘也提示要人来检查。第 7、19 天的结果被遮住，孩子自己算出来填进去。和 NOVA 的数一致时这一格变绿；不一致时变红，NOVA 请孩子再算一遍。两天都对，NOVA 说明签名的意义，Sign 按钮亮起。
- 第 4 步，签名：按住 Sign 两秒（按钮外圈有进度环）。签名表示"一个人检查过这把钥匙"，星盘接受后屏幕亮起 BASIC MODE ON。
- 第 5 步，对准信号：星盘外圈可以转动。孩子拖动外圈，屏幕上的信号强度条随之变化，转到信号最强时箭头锁定，弹出中继信号卡。这一步没有对错，是启动仪式。

### 界面

- 入口：档案终端 → 档案目录 → Compass start-up guide；签名和对准在孩子自己的星盘上
- 解锁：2.1 完成（和 2.2 任选先后）
- 方式：看
- 顶部：启动说明卡。第 1 步只显示两条（第 ② 条高亮）；NOVA 填完表后出现第 ③ 条并高亮。没有步骤条。
- 第 1 步：说明卡下面是只有 3 行的小表（Day、Morning · Noon · Night、Result），再下面是 4 张规则卡，点选一张（选中的有边框），底部按 Use this rule。没有试算按钮。
- 选对规则后：表格展开成 25 天，读数都显示，结果格空着；按 Ask NOVA to fill the rest 后立刻填满（不做长动画）。然后第 7、19 天的结果格变成输入框，对了变绿、错了变红。
- 星盘界面（从 Items 拿出孩子自己的星盘，盖在题目上）：下方是带进度环的 Sign 按钮（按住两秒）。签名后外圈可拖动旋转，屏幕显示信号强度条，锁定后弹出中继信号卡。

### NOVA 引导与对白

**开场引导**

- **NOVA**：This is the start-up guide for your Star Compass. To wake up, it needs a master key: 25 numbers, one for each day.
- **NOVA**：The project's detector took three readings every day: morning, noon and night. Dr. Orion turned the first three days into numbers, but he didn't write down his rule.
- **NOVA**：Which rule did he use? Try each rule on his three days in your head, then pick one.

**过程中**

- （触发：选了 Biggest minus the first number 并按 Use this rule（每次都说））**NOVA**：That rule doesn't work on day 2. Dr. Orion got 222.

**过程中**

- （触发：选了其他错误规则（每次都说））**NOVA**：That rule doesn't match Dr. Orion's days.

**过程中**

- （触发：选对规则后）**NOVA**：That's his rule! It shows how much the readings jumped each day. Press the button and I'll do the other 22.

**过程中**

- （触发：按 Ask NOVA to fill the rest）**NOVA**：Done! All 25 days. Look at day 18: it jumped by 379. Something big happened that day.
- **COMPASS**：HUMAN CHECK REQUIRED. VERIFY DAYS 7 AND 19 BEFORE SIGNING.

**过程中**

- （触发：抽查填的数和 NOVA 不一样（每次都说））**NOVA**：Hmm, your number and mine don't match. One of us made a mistake. Can you work it out again?

**过程中**

- **NOVA**：Both match! Now hold Sign. That tells the Compass a person checked the key, not just me.

**过程中**

- （触发：按住 Sign 两秒签名后）**COMPASS**：BASIC MODE ON. SEARCHING FOR SIGNAL…
- **NOVA**：Turn the outer ring. Let's find that signal.

**完成**

- **COMPASS**：RELAY SIGNAL: VOYAGER OF THE SEAS. DEPARTS LOS ANGELES 12/21. ROUTE: 3 STOPS. [names unreadable]
- **NOVA**：Look, an arrow! It's pointing at the port of Los Angeles. I think it wants us on that ship.

### 完成、退出与衔接

- 入口：档案里的 Compass start-up guide（读完项目简介后出现）。
- 流程：规则和抽查在终端里做；按 Sign 时孩子的星盘从 Items 拿出来，盖在题目上。
- 完成：锁定信号后弹出中继信号卡。Items 里的星盘从此是亮屏，带着指向洛杉矶港的箭头。
- 退出：回到展馆场景；如果 2.2 还没做，档案终端继续发光。
- 两份都做完：最后的台词播完后显示 Mission 2 complete（结案报告：一句话总结、三条关键证据、第三章的任务简报）。
- 中途离开：试过的规则标记、选定的规则和抽查填的数字都保留；已经签过名就不会回退。

### 谜题数据

- 启动说明卡（游戏内文字）：STAR COMPASS · START-UP GUIDE / 1. To wake up, the Compass needs a master key: 25 numbers, one for each day. / 2. The numbers come from our particle detector. It takes three readings every day: morning, noon and night. Use my rule to turn each day's three readings into one number. I did days 1 to 3. Only our team has these readings, so nobody else can make the key. / 3. The Compass only accepts a key that a person has checked. Check two days yourself, then sign.
- 完整的 25 天（早、中、晚的粒子读数 → 当天的变化）。一开始只显示前 3 行的结果，其余由 NOVA 在第 2 步填入：1. (37, 152, 89) → 115；2. (240, 18, 96) → 222；3. (75, 75, 310) → 235；4. (147, 336, 167) → 189；5. (63, 167, 128) → 104；6. (353, 142, 265) → 211；7. (186, 47, 120) → 139；8. (189, 229, 304) → 115；9. (233, 316, 150) → 166；10. (124, 299, 181) → 175；11. (186, 164, 307) → 143；12. (257, 307, 124) → 183；13. (356, 121, 214) → 235；14. (215, 119, 145) → 96；15. (90, 76, 61) → 29；16. (60, 254, 170) → 194；17. (11, 67, 229) → 218；18. (394, 54, 15) → 379；19. (63, 205, 148) → 142；20. (60, 40, 132) → 92；21. (92, 133, 125) → 41；22. (158, 113, 313) → 200；23. (142, 163, 23) → 140；24. (351, 48, 272) → 303；25. (154, 389, 34) → 355
- 规则卡：Add all three / Biggest minus smallest / The middle number / Biggest minus the first number。
- 设计核对（不显示给孩子）：Add all three → 278、354、460（三行都错）；Biggest minus smallest → 115、222、235（全对）；The middle number → 89、96、75（三行都错）；Biggest minus the first number → 115、0、235（第 1、3 行对，第 2 行错）。只有 Biggest minus smallest 三行全对。
- 抽查：第 7 天 (186, 47, 120)，正确结果 139；第 19 天 (63, 205, 148)，正确结果 142。这次 NOVA 两行都算对了。
- 对准信号：外圈 360°，信号最强的角度固定为 70° 左右（误差 ±15° 都算锁定），只影响动画，不影响进度。
- 读数的具体数字是游戏编的。第 18 天的大跳动只是一个悬念，原因不在本章揭晓。

### 答案

选 Biggest minus smallest；抽查填 139 和 142；按住 Sign 两秒；转动外圈锁定信号。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Try each rule card on all three of Dr. Orion's days, not just one.
2. One rule works on days 1 and 3 but not day 2. A rule only counts if it works on every day.
3. Work out days 7 and 19 yourself with the rule you chose, then compare with NOVA.

### 备注

第 1 步不给试算按钮，孩子要自己拿每条规则去对博士的三天；干扰卡在第 1、3 天都对，专门考"只看一两天就下结论"。说明卡分两次出现，第 ③ 条到需要人检查时才出现，免得一开始信息太多。这次 NOVA 是对的：委托 AI 做大量计算可以，但人要抽查、要签名。读数改成粒子探测器的记录，把题目和项目研究连起来，第 18 天的跳动留一个悬念，但不提太阳和风暴，避免提前透露第 3、7 章。三个停靠点只说数量、不说名字，避免提前透露第 4 章。

## 章节出口

2.2 和 2.3 都完成后本章结束。孩子知道了 Project Voyager 在做什么：造一个帮人类应对灾害的 AI，NAVIGATOR；也知道它的规则被人改过。星盘基础模式已经启动，从此能指方向：箭头指向洛杉矶港，中继信号写着 "VOYAGER OF THE SEAS · DEPARTS LOS ANGELES 12/21 · ROUTE: 3 STOPS"，三个停靠点的名字是乱码（第 4 章揭晓）。客舱号还没解密。本章不提太阳和风暴：太阳活动第 3 章才出现，风暴计划第 7 章才揭晓。
