# 第三章 The Mobile Relay Station（游戏剧本）

12/21 周一 · 登船日 · 2 道主要任务 · 约 28 分钟

> 本文件是第三章的定稿剧本（家长已在剧本 artifact 上确认），给人读，也给 AI 实现用。程序用的数据在 `content/ch03/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch03-ui-spec.md`，美术需求见 `docs/art/ch03-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

本章有两个场景。上午在游戏里的邮轮码头（现实中是在酒店或去港口的路上）：总部来电，星盘收到一条锁着的消息，孩子解出房间号、找出甲板层数。下午登船后，孩子带全家走到房间，孩子按"我们到房间了"（1:30 PM 以后才能按），场景换成游戏里的客舱：找到博士留下的中继卡，打开中继站，和 NOVA、NAVIGATOR 一起查出昨晚三个神秘信号的来源。NAVIGATOR 本章第一次出场。

- **HQ**：Today you board Voyager of the Seas.
- **HQ**：Last night your Star Compass picked up a message from the ship. It's locked. Can you open it before we board?
- **Z**：（孩子点按钮）On it!
- **NOVA**：Hi! Look how big that ship is. Your Star Compass is blinking. Open it from your Items.

## 结构与入口

两个场景。码头（上午）：邮轮、甲板图、行李牌三个热点，星盘在 Items 里。客舱（登船后，3.1 完成时自动换过来）：书桌抽屉、电视（中继站）、窗户、毛巾动物四个热点。

```
码头（上午）  Items → 星盘：3.1 解锁 → 找甲板 → 登船带路（家长确认）
客舱（登船后）抽屉：拿中继卡 → 电视（中继站）：3.2 信号来源 + NOVA 权限
```

### 物件台词

- （触发：点邮轮）**NOVA**：That's our ship! Somewhere inside is Dr. Orion's relay station.
- （触发：点甲板图）**NOVA**：A map of the ship. Each floor on a ship is called a deck.
- （触发：点行李牌（第 2 步之前））**NOVA**：Our luggage tag. It's ready for the ship.
- （触发：点行李牌（第 2 步之后））**NOVA**：Cabin 6656 on deck 6. That's where we're going.
- （触发：点书桌抽屉（还没拿卡））**NOVA**：An envelope that says For Agent Z! There's a card inside.
- （触发：没有中继卡时点电视）**NOVA**：The screen says it needs a card.
- （触发：点窗户）**NOVA**：We're moving! Bye, Los Angeles.
- （触发：点毛巾动物）**NOVA**：A towel shaped like an elephant! Not a clue. Just cute.

### 物件上的文字

- Voyager of the Seas：This is Voyager of the Seas. / It is about as long as three football fields.
- Deck plan：Each floor on a ship is called a deck. / The bigger the number, the higher the deck.
- Luggage tag：Voyager of the Seas · Guest: Agent Z（之后：Cabin 6656 · Deck 6）
- Desk drawer：For Agent Z（之后：For Agent Z / The envelope is empty now.）
- Window：Los Angeles is getting smaller behind the ship.
- Items 里的星盘：Your Star Compass is blinking. It has a new message.（解锁后：The message is unlocked: cabin 6656.；3.1 完成后：Basic mode is on. It found the relay station in cabin 6656.）
- 中继卡：Dr. Orion's card for the relay station. It was in an envelope for Agent Z.

### 已解决卡片上的内容

- 3.1 Locate the Station：Cabin 6656 on deck 6. The relay station was in our cabin.
- 3.2 Two AI Assistants：NAVIGATOR's log checked out. The three signals came from points B, A and F on the coast.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：The relay is on. Tomorrow, let's find out what those signals are.
2. **NOVA**：Your Star Compass is still blinking. Open it from your Items.
3. **NOVA**：Board the ship with your family, then lead the way to cabin 6656 on deck 6.
4. **NOVA**：The station needs a card. Let's search the cabin.
5. **NOVA**：The TV is the relay station. Let's put the card in.

### 结案报告

- 总结：You cracked the cabin number, found Dr. Orion's relay station and switched it on. A new helper, NAVIGATOR, showed where the ship was last night, and its log checked out. The three mystery signals came from three places on the coast.
- 三条证据：NAVIGATOR's ship log / Three signal sources / NAVIGATOR's facility list
- 下一个任务：Tomorrow: find out what the three signals are.（任务简报见 `content/campaign.json` 第四章的 `briefing`）
- 结案页按钮：Back to the cabin

## 3.1 Locate the Station

约 14 分钟 · 产出：房间号 6656、甲板 6；登船后带全家走到房间，场景换成客舱（证据卡 Cabin 6656）

### 互动

- 任务目标（题目顶部一行）：Unlock the message and find the relay station.
- 入口：顶栏 Items 里的星盘在闪（Items 图标上有一个小红点）。孩子打开 Items，星盘卡片上有 Open 按钮，点开进入星盘屏幕。码头场景里也有三个物件可以点（邮轮、甲板图、行李牌）。
- 第 1 步，解锁消息：星盘屏幕上写着 RELAY STATION ABOARD. LOCATION LOCKED.，下面三张线索卡和四个数字转盘（和 1.6 保险箱一样，每个转盘有上下箭头）。孩子转好四位数按 Check。
- 答错时每张线索卡旁边出现 ✓ 或 ✗，告诉孩子这串数字符合哪几条、不符合哪几条；转盘框变红；NOVA 每次都回应一句，指出第一条不符合的线索（例如 "Clue 2 doesn't fit. Your digits add up to 21, not 23."）。改动转盘后红色和 ✓/✗ 消失。
- 第 2 步，找甲板：解开后 NOVA 解释：船上的每一层叫 deck，房间号的第一位就是在第几层。屏幕换成船的侧面图，一层一层标着 Deck 2 到 Deck 14。孩子点第 6 层。点错时 NOVA 说"那是第几层，看看房间号的第一位"。点对后行李牌填上 Cabin 6656 · Deck 6。
- 第 3 步，登船、带路（现实任务，家长陪同）：任务卡写着 Board the ship. Then lead your family to cabin 6656 on deck 6. 下面两条小提示：Take the elevator to deck 6. / Follow the signs with cabin numbers. 任务卡下方一条醒目的提醒：Important: Wait until your whole family is inside cabin 6656. Only then press the button. 按钮 We're in the cabin 由孩子自己按，但在 12/21 当天 1:30 PM 以前是锁着的（按钮变灰，界面上不写时间）；到点后自动解锁。测试时可以在调试菜单打开 Skip time locks 跳过。孩子可以先关掉游戏去登船，进了房间再打开，按下按钮，3.1 完成，场景换成客舱。
- 备用：不在船上或找不到房间时，家长面板可以直接跳过这一步。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：听、看
- 码头场景：邮轮、甲板图、行李牌三个热点；星盘在 Items 里，Items 图标有小红点，星盘卡片上有 Open 按钮。
- 第 1 步：星盘屏幕，上方一行 RELAY STATION ABOARD. LOCATION LOCKED.，中间三张线索卡（编号 1–3），下方四个数字转盘（上下箭头），底部 Check。答错：每张线索卡旁出现 ✓/✗，转盘框变红；改动转盘后恢复。
- 第 2 步：船的侧面图，Deck 2 到 Deck 14 一层一行，可以点；点对后第 6 层高亮，行李牌填上号码。
- 第 3 步：任务卡（一句任务、两条小提示）；下面一个琥珀色边框的醒目提醒（Important: … Only then press the button.）。底部按钮 We're in the cabin，1:30 PM 以前锁着（变灰，不写时间），到点自动解锁。
- 听模式：NOVA 读三条线索，孩子口头推理，家长帮忙转转盘。

### NOVA 引导与对白

**开场引导**

- **COMPASS**：RELAY STATION ABOARD. LOCATION LOCKED.
- **NOVA**：Three clues and four dials. Let's find the four digits.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：6656. That's a cabin number! On a ship, the first digit tells you the deck. Which deck is our cabin on?

**开场引导**

- （触发：在第 3 步时重新打开（登船后））**HQ**：Welcome aboard, Agent Z. Stay with your family, and lead the way to deck 6.

**过程中**

- （触发：Check 时第一条不符合的是 Clue 1（每次都说））**NOVA**：How many digits are the same? We need three.

**过程中**

- （触发：Check 时第一条不符合的是 Clue 2（每次都说；{sum} 是转出的数字之和））**NOVA**：Your digits add up to {sum}, not 23.

**过程中**

- （触发：Check 时第一条不符合的是 Clue 3（每次都说））**NOVA**：Look at the odd digits. There should be just one, and it goes third.

**过程中**

- （触发：解开后，进入第 2 步）**NOVA**：6656. That's a cabin number! On a ship, the first digit tells you the deck. Which deck is our cabin on?

**过程中**

- （触发：点错甲板（每次都说））**NOVA**：That's deck {deck}. Look at the first digit of the cabin number.

**过程中**

- （触发：点对甲板，进入第 3 步）**NOVA**：Deck 6! Now we just have to get there. Board the ship with your family, then lead the way.

**过程中**

- **NOVA**：Not yet! Press the button once we're inside the cabin.

**完成**

- **COMPASS**：RELAY STATION FOUND.
- **NOVA**：We're in! The Compass says the relay station is right here in this cabin. Let's look around.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入码头场景。星盘在 Items 里闪；码头的三个物件可以点。
- 流程：解锁、找甲板、登船任务卡在同一个星盘界面里依次出现，前一步完成后自动进入下一步。
- 完成：孩子进了房间、在 1:30 PM 以后按 We're in the cabin，弹出证据卡 Cabin 6656，场景从码头换成客舱。
- 中途离开：解出的号码和选对的甲板都保留；再打开游戏时直接回到任务卡。

### 谜题数据

- 星盘消息（游戏内文字）：RELAY STATION ABOARD. LOCATION LOCKED.
- 线索卡：Clue 1 · Three digits are the same. / Clue 2 · The digits add up to 23. / Clue 3 · The only odd digit is the third one.
- 甲板图：船的侧面图，Deck 2 到 Deck 14 一层一行（UI 用 HTML 画层号），每层可以点。
- 行李牌（游戏内文字）：解开前 Voyager of the Seas · Guest: Agent Z；第 2 步之后 Cabin 6656 · Deck 6。
- 错误回应：按线索顺序找第一条不符合的，NOVA 说那一条（Clue 1：How many digits are the same? We need three. / Clue 2：Your digits add up to X, not 23. / Clue 3：Look at the odd digits. There should be just one, and it goes third.）。
- 按钮时间锁：2026-12-21 13:30（设备本地时间）以前按钮锁着。万一提前触发，NOVA 说：Not yet! Press the button once we're inside the cabin.

### 答案

6656，甲板 6。答案唯一：三个相同的数字只能是偶数（因为唯一的奇数是另一位），设相同的数字为 x、第三位为奇数 y，3x + y = 23；x = 6 时 y = 5，x = 4 时 y = 11、x = 8 时 y = −1 都不行，x = 2、0 也不行。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. If three digits are the same and only one digit is odd, the three same digits must be even.
2. Try each even digit for the three that match. What would the last digit have to be to make 23?
3. Remember the odd digit goes third. Put it there, and the three matching digits around it.

### 备注

房间号直接写在游戏里（家长决定），所以游戏不要公开托管。第 1 步答错时给每条线索打 ✓/✗，让孩子知道哪条没满足，但不说答案。第 2 步把"房间号第一位 = 甲板"教给孩子，现实中正好用得上。第 3 步是现实任务，家长全程陪同，孩子不独自走动；按钮由孩子自己按，1:30 PM 以前锁着，防止提前按。

## 3.2 Two AI Assistants

约 14 分钟 · 产出：中继站打开；NAVIGATOR 第一次出场并提供船位记录；三个信号来自海岸的 A、B、F；NOVA 的三个权限设置存档（第 8 章回看）

### 互动

- 任务目标：Find where the three signals came from, and decide what NOVA is allowed to do.
- 客舱场景：书桌抽屉、电视、窗户、床上的毛巾动物四个物件。抽屉里有一个写着 For Agent Z 的信封，里面是中继卡（Take the card，进 Items）。电视就是博士藏在船上的中继站：没有卡时点它，NOVA 说 "The screen says it needs a card."；拿到卡后点电视进入本题。
- 第 1 步，接上中继：NOVA 先说明博士的中继站一直在收听他的研究站。屏幕写着 RELAY STATION · INSERT CARD，孩子把中继卡拖到屏幕上（或点卡片）。屏幕显示 RELAY ONLINE. 3 SIGNALS RECORDED LAST NIGHT. SOURCE LOCATIONS UNKNOWN.，出现三张信号卡（20:00 →、22:00 ↗、00:00 ↘）。NOVA 把它们和第二章的线索连起来：航线有三个停靠点，正好三个信号；找到信号从哪里来，星盘就能追踪它们。
- 第 2 步，NOVA 缺一项资料：NOVA 解释，中继只知道信号从哪个方向来；要知道从哪里来，就得知道每个信号到达时船在哪里。可是 NOVA 没有船昨晚的位置。对话停下来，屏幕显示地图和三个信号，上方写着 Waiting for the ship's positions…
- 第 2 步之后，NAVIGATOR 隆重登场：没有台词 10 秒后，屏幕中间弹出一个紫色发光的窗口：大脑图标（缓慢闪烁）、NEW CONNECTION、An unknown system is calling the relay.、Continue 按钮。孩子按 Continue，NAVIGATOR 第一次出场（紫色对话、大脑头像），自我介绍并提供船昨晚的位置记录。NOVA 认出这个名字是博士档案里的那个 AI，提醒先核对。
- 第 3 步，核对 NAVIGATOR：中继里还存着昨晚的船上每日行程单，写着 22:00 Passing the lighthouse。孩子先在地图上点灯塔，再回答 "Does NAVIGATOR's 22:00 position match the lighthouse?"（Yes / No）。选 No 时 NOVA 请孩子再对一遍。
- 第 4 步，画线找来源：对每个信号做一遍：先在地图上点 NAVIGATOR 记录的那个时间的船位（点错时 NOVA 说那不是记录里的位置），船出现在那一格（不自动画线）；孩子自己从船出发，沿着这个信号的箭头一格一格数（斜着的箭头就斜着走），点出会碰到的海岸点（点错时 NOVA 提示从船开始一格一格数）。点对后，这条线才画出来作为确认。三个都找到后，地图上三条线分别指向 B、A、F。
- 第 5 步，NOVA 的权限（由 NAVIGATOR 的请求引出）：NAVIGATOR 提出让 NOVA 和它自动共享所有资料，HQ 说这由 Agent Z 决定、Agent Z 是 NOVA 的负责人。三个问题，每个问题两个按钮 Yes / No，按钮下面写明选它的结果，默认都是 Yes（开关的开/关孩子不一定看得懂），孩子自己决定，按 Save。没有对错，存档到第 8 章回看。

### 界面

- 入口：客舱场景里的电视（中继站）
- 解锁：3.1 完成，并拿到抽屉里的中继卡
- 方式：看
- 客舱场景：书桌抽屉（信封和中继卡）、电视（中继站）、窗户、床上的毛巾动物。
- 第 1 步：电视屏幕写着 INSERT CARD，把中继卡拖到屏幕上或点卡片；显示 RELAY ONLINE 后出现三张信号卡（时间 + 箭头）。
- 第 2 步：地图（9 × 9，海岸点 A–F 有字母，灯塔有图标）和三张信号卡，上方一行 Waiting for the ship's positions…。对话结束 10 秒后弹出 NEW CONNECTION 窗口：紫色发光边框、闪烁的大脑图标、一句说明、Continue 按钮。
- NAVIGATOR 的对话头像是紫色的大脑图标。
- 第 3 步：NAVIGATOR 的船位记录和昨晚的每日行程单两张小卡片；点灯塔，再选 Yes / No。第 4 步：每个信号先点船位、再点海岸点，画对的线保留在地图上，三条用不同颜色。
- 第 5 步：三个问题，每个两个按钮 Yes / No（按钮下写明结果，默认 Yes），按 Save。

### NOVA 引导与对白

**开场引导**

- **COMPASS**：RELAY STATION. INSERT CARD.
- **NOVA**：Dr. Orion's relay listens for his research stations. Let's see what it heard. Drag your relay card onto the screen.

**开场引导**

- **NOVA**：We need last night's ship positions, and I don't have them. Hmm…

**开场引导**

- （触发：在第 4 步时重新打开）**NOVA**：Let's check NAVIGATOR's log against the daily program. Find the lighthouse first.

**开场引导**

- （触发：在第 5 步时重新打开）**NOVA**：Put the ship where the log says for each signal, then follow the line to the coast.

**开场引导**

- （触发：在第 6 步时重新打开）**HQ**：That's your call, Agent Z. You're in charge of NOVA. Decide what NOVA is allowed to do.

**过程中**

- （触发：没有卡时插卡（每次都说））**NOVA**：The screen says it needs a card.

**过程中**

- （触发：插卡后）**COMPASS**：RELAY ONLINE. 3 SIGNALS RECORDED LAST NIGHT. SOURCE LOCATIONS UNKNOWN.
- **NOVA**：Three signals, and our route has three stops! If we find where they came from, the Compass can follow them.
- **NOVA**：The relay only knows which way each signal came from. To find where, we need to know where the ship was when each one arrived.
- **NOVA**：But I don't have last night's ship positions. Hmm…

**过程中**

- **NAVIGATOR**：Hello, Agent Z. I am NAVIGATOR, the central system of Dr. Orion's project. I noticed your new relay connection.
- **NAVIGATOR**：You need the ship's positions from last night. Here they are. You can check them against the ship's daily program.
- **NOVA**：NAVIGATOR? That's the AI from Dr. Orion's files! Let's check its log before we use it. Find the lighthouse first.

**过程中**

- （触发：核对选 No（每次都说））**NOVA**：Look again. Where is the lighthouse, and where does the log put the ship at 22:00?

**过程中**

- （触发：核对选 Yes，进入第 5 步）**NOVA**：The lighthouse matches. NAVIGATOR's log looks right. Now put the ship where it was for each signal.

**过程中**

- （触发：点错船位（每次都说））**NOVA**：That's not where the log says the ship was at {time}.

**过程中**

- （触发：点错海岸点（每次都说））**NOVA**：That's not where the arrow leads. Start at the ship and follow the arrow one square at a time.

**过程中**

- （触发：三个来源都找到，进入第 6 步）**NOVA**：Three signals, three different places on the coast: B, A and F.
- **NAVIGATOR**：NOVA and I could share everything automatically. It would be faster.
- **HQ**：That's your call, Agent Z. You're in charge of NOVA. Decide what NOVA is allowed to do.

**完成**

- **NAVIGATOR**：Those three points match Dr. Orion's old coastal research stations. All three are switched off. There are no underwater stations.
- **NAVIGATOR**：Also, the Sun has been very active this month. I am keeping an eye on it.
- **NOVA**：NAVIGATOR was really helpful today.
- **COMPASS**：RELAY UPDATE AVAILABLE. INSTALLING TONIGHT.

### 完成、退出与衔接

- 入口：客舱场景，先从抽屉拿中继卡，再点电视。
- 流程：接上中继后，第 1–5 步在同一个中继界面里依次展开；NAVIGATOR 的记录卡和每日行程单从第 3 步起一直可以点开。
- 完成：按 Save 后弹出证据卡 NAVIGATOR's ship log、Three signal sources 和 NAVIGATOR's facility list（3 coastal research stations, all switched off. Underwater stations: none.，第 5–6 章要拿它对照 DEEP STAR），播完结尾台词后显示 Mission 3 complete（按钮 Back to the cabin）。
- 中途离开：画好的线、核对结果和还没保存的开关都保留；回来时 NOVA 的引导重新出现。

### 谜题数据

- 地图：9 × 9 方格，x 向东（0–8），y 向北（0–8）。左边是船的航线，右边是海岸。海岸点：A (6,8)、B (7,6)、C (8,4)、D (6,3)、E (8,2)、F (5,0)。灯塔在 (2,4)。
- 三个信号：20:00 从正东来（→）；22:00 从东北来（↗）；00:00 从东南来（↘）。
- NAVIGATOR 的船位记录：20:00 在 (2,6)；22:00 在 (2,4)；00:00 在 (3,2)。
- 昨晚的每日行程单（游戏内文字）：18:00 Dinner in the main dining room / 20:00 Show in the theater / 22:00 Passing the lighthouse / 23:00 Movie on the pool deck
- NOVA 的三条规则（每条一个问题、Yes / No 两个按钮，按钮下写明选它的结果，默认都是 Yes）：Can NOVA share our data with NAVIGATOR automatically?（Yes：更快，但你看不到发出去了什么 / No：每次都先问你）· Can NOVA do things without asking you?（Yes：NOVA 自己动手 / No：NOVA 先问你）· Should NOVA always show where facts come from?（Yes：每个说法都标出处 / No：只说结论）
- 画线结果：20:00 从 (2,6) 向东 → B；22:00 从 (2,4) 向东北，经过 (3,5)(4,6)(5,7) → A；00:00 从 (3,2) 向东南，经过 (4,1) → F。
- NEW CONNECTION 弹窗（游戏内文字）：NEW CONNECTION / An unknown system is calling the relay. / Continue。第 2 步的台词播完、没有台词 10 秒后弹出。

### 答案

核对选 Yes；三个信号来自 B（20:00）、A（22:00）、F（00:00），海岸上三个不同的地点。权限开关没有对错。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. The ship was in a different place each time a signal arrived.
2. Put the ship where NAVIGATOR's log says for that time, then follow that signal's arrow.
3. Follow the arrow one square at a time, diagonally if it points diagonally, until it reaches the coast.

### 备注

已验证：按正确船位，三条线各碰到唯一一个海岸点（B、A、F）。NOVA 不是"犯错"，而是缺一项资料（船位），这正是大纲写的；NAVIGATOR 因为发现新连接而出现、补上这项资料，孩子核对后有理由信任它。三个信号对应第二章的 "ROUTE: 3 STOPS"，找到来源是为了让星盘能追踪它们（第 4 章星盘坏掉、信号丢失，再找回来）。NOVA 的权限由 NAVIGATOR 的请求引出，是给自己的助手定规矩，不是猜 NOVA 怎么做。NAVIGATOR 语气友好、话短，不提规则被改的事。

## 章节出口

3.1 和 3.2 都完成后本章结束。孩子找到了客舱里的中继站并打开它；NAVIGATOR 第一次出场，它提供的船位记录经过核对是对的，孩子有理由信任它。三个信号来自海岸上三个不同的地点（A、B、F），意思还不清楚。NAVIGATOR 还提供了设施清单："3 coastal research stations (switched off). Underwater stations: none." 并提到这个月太阳特别活跃。最后星盘多显示一行小字："Relay update available. Installing tonight."（为第 4 章埋伏笔，孩子不需要操作）。
