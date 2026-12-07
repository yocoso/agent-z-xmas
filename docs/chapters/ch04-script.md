# 第四章 The Broken Compass（游戏剧本）

12/22 周二 · 海上航行日 · 2 道主要任务 · 约 26 分钟

> 本文件是第四章的剧本（家长要求直接实现，最后统一验收），给人读，也给 AI 实现用。程序用的数据在 `content/ch04/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch04-ui-spec.md`，美术需求见 `docs/art/ch04-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

海上航行日。早上总部来电：凌晨 3:12 起，总部和星盘失去了联系。孩子打开星盘，屏幕一片空白，只剩一行更新记录。昨天第 3 章结尾星盘说过"今晚安装更新"，就是这个更新出了问题：它来自中继，而且没有博士的签名。是谁发的、为什么，本章不揭晓（第 9 章审计记录显示是 NAVIGATOR）。场景沿用第 3 章的客舱（航行日版本），星盘仍在 Items 里。

- **HQ**：Good morning, Agent Z. Our link to your Star Compass went dark at 3:12 this morning.
- **HQ**：Something happened to it overnight. Please take a look.
- **Z**：（孩子点按钮）I'll check it!
- **NOVA**：Good morning! It's a sea day, no ports today. Let's open the Star Compass from your Items.

## 结构与入口

一个场景：客舱（航行日版本，沿用第 3 章的客舱插图）。热点：书桌上的每日行程单、电视（中继站）、窗户、毛巾动物（今晚换成一只猴子）。两道题都从 Items 里的星盘打开，4.1 修好后直接接着做 4.2。

```
客舱  Items → 星盘：4.1 选方案 → 找坏模块 → 修记忆 → 4.2 自检 → 对号入座
```

### 物件台词

- （触发：点每日行程单）**NOVA**：A sea day. No ports, just ocean. A good day to fix things.
- （触发：点电视（中继站））**NOVA**：The relay sent the update to the Compass at 3:12. But who gave the relay that update?
- （触发：点窗户）**NOVA**：Nothing but sea in every direction.
- （触发：点毛巾动物）**NOVA**：A towel monkey tonight! Still not a clue.

### 物件上的文字

- Daily program：Sea day! / 10:00 · Science talk: How ships find their way / 14:00 · Pool games / 19:00 · Captain's dinner
- Relay station：RELAY ONLINE / LAST SENT: 03:12 · UPDATE → STAR COMPASS
- Items 里的星盘：The screen is blank. It stopped working last night.（4.1 后：Repaired, but not tested yet.；4.2 后：Working again. Signals: EARTH (green), TIME (blue), LIFE (red).）

### 已解决卡片上的内容

- 4.1 Repair the Controller：Memory was broken: blocks 3, 6 and 8 didn't add up. We restored them from the backup.
- 4.2 Test & Decode：EARTH is Cabo (green), TIME is Mazatlán (blue), LIFE is Puerto Vallarta (red).

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Tomorrow we reach Cabo. Let's get some rest.
2. **NOVA**：The Compass is still broken. Open it from your Items.
3. **NOVA**：The Compass is fixed, but we still need to test it. Open it from your Items.

### 结案报告

- 总结：An update with no signature broke your Star Compass overnight. You found the broken part, fixed its memory from the backup and tested it. Now the Compass knows the three stops and their signals: EARTH, TIME and LIFE.
- 三条证据：Unsigned update / Route decoded / Three signals
- 下一个任务：Tomorrow at Cabo: find the place where the land ends.（任务简报见 `content/campaign.json` 第五章的 `briefing`）
- 结案页按钮：Back to the cabin

## 4.1 Repair the Controller

约 14 分钟 · 产出：选定修复方案（存档）；找到第一个坏掉的模块（Memory）；找出并恢复 3 块被更新弄坏的记忆；证据卡 Unsigned update

### 互动

- 任务目标：Choose how to repair the Compass, find what broke, and fix it.
- 入口：Items 里的星盘（Open）。星盘屏幕一片空白，只有一行：UPDATE INSTALLED 03:12 · SOURCE: RELAY · SIGNATURE: NONE · SIGNALS: 0。NOVA 指出这次更新没有博士的签名，很奇怪。
- 第 1 步，选修复方案：NAVIGATOR 主动联系，提出远程修复（快，但要完全权限，旧的信号记忆可能被覆盖）；NOVA 提出先备份、再在这里一块一块修（慢，但什么都不会丢）。两张方案卡二选一，按 Choose。
- 选 NAVIGATOR 的方案：星盘的硬件安全层拒绝远程访问（屏幕显示 REMOTE ACCESS DENIED · HUMAN HANDS ONLY），NAVIGATOR 说星盘不接受它，只好手修；NOVA 接手，先备份。选 NOVA 的方案：NOVA 直接备份。两条路都会继续，选择会存档（第 8、9 章回看）。这里第一次露出"星盘有一层 NAVIGATOR 碰不到的安全层"。
- 第 2 步，找出第一个坏掉的模块：星盘的五个模块排成一条链：Power → Clock → Receiver → Memory → Display，信号按顺序从左传到右。每个模块旁有 Test 按钮，点了显示结果。Memory 和 Display 都显示 FAIL。孩子点出"第一个坏掉的"那一个，按 This one。选 Display 时 NOVA 说 Display 坏只是因为前面没有东西传过来。
- 第 3 步，修复记忆：Memory 里有八块数据，每块三个数和一个核对数（check），三个数加起来应该等于核对数。更新把其中几块弄坏了。孩子一块一块加，点出加起来不对的几块（再点取消），按 Check。全对后按 Restore from backup，坏的块被备份里的正确数据替换，变绿。
- 修好后星盘重新亮起，弹出证据卡 Unsigned update（凌晨 3:12，来自中继，没有签名），直接进入 4.2。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 顶部：星盘屏幕一行更新记录（等宽字体，红色 SIGNATURE: NONE）。
- 第 1 步：两张方案卡左右并排（手机上下排），卡上有提出者的头像（NAVIGATOR 紫色大脑 / NOVA），点选后按 Choose。
- 第 2 步：五个模块横排成一条链（手机上竖排），箭头连起来；每个模块一个 Test 按钮，测试后显示 OK（绿）或 FAIL（红）和一句说明；点模块选中，按 This one。
- 第 3 步：八块记忆排成两列，每块写三个数和 check；点选（再点取消）坏块；Check 后坏块变红，按 Restore from backup，坏块换成备份数据并变绿。

### NOVA 引导与对白

**开场引导**

- **COMPASS**：UPDATE INSTALLED 03:12. SOURCE: RELAY. SIGNATURE: NONE. SIGNALS: 0.
- **NOVA**：The update came through the relay last night. And it isn't signed by Dr. Orion. That's strange. Every real update from him is signed.
- **NAVIGATOR**：I can repair it remotely. I will need full access, and the old signal memory may be erased.
- **NOVA**：Or we back up first and fix it here, one part at a time. Slower, but nothing gets erased. You choose, Agent Z.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Test each part, from left to right. Find the first one that fails.

**开场引导**

- （触发：在第 3 步时重新打开）**NOVA**：In a good block, the three numbers add up to the check number. Find the ones that don't.

**开场引导**

- （触发：找完坏块后重新打开）**NOVA**：Press Restore and I'll copy the broken blocks back from the backup.

**过程中**

- （触发：选 NAVIGATOR 的方案（星盘拒绝））**COMPASS**：REMOTE ACCESS DENIED. HUMAN HANDS ONLY.
- **NAVIGATOR**：The Compass will not accept me. You will have to repair it by hand.
- **NOVA**：Then let's do it my way. I'm backing up the memory first… Done. Now test each part, from left to right.

**过程中**

- （触发：选 NOVA 的方案）**NOVA**：Then let's do it my way. I'm backing up the memory first… Done. Now test each part, from left to right.

**过程中**

- （触发：选了 Display（每次都说））**NOVA**：Display fails because nothing reaches it. Look further up the chain.

**过程中**

- （触发：选了测试通过的模块（每次都说））**NOVA**：That part passed its test. Look for the first one that failed.

**过程中**

- （触发：还没测试就选（每次都说））**NOVA**：Test the parts first, from left to right.

**过程中**

- （触发：选对 Memory，进入第 3 步）**NOVA**：Memory! The update scrambled some of its blocks. In a good block, the three numbers add up to the check number.

**过程中**

- （触发：点了对得上的块（每次都说））**NOVA**：Block {block} adds up. That one is fine.

**过程中**

- （触发：漏了坏块（每次都说））**NOVA**：There's still a broken block in there. Add up each block and compare it with its check number.

**过程中**

- （触发：三块都找对）**NOVA**：Found all three! Press Restore and I'll copy them back from the backup.

**完成**

- **COMPASS**：MEMORY RESTORED. RESTARTING…
- **NOVA**：It's waking up! I saved last night's update record in your journal. Someone sent it without Dr. Orion's signature.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入客舱（航行日）。Items 里的星盘有红点和 Open 按钮。
- 流程：选方案、找坏模块、修记忆在同一个星盘界面里依次展开。方案选定后不能改。
- 完成：按 Restore from backup 后弹出证据卡 Unsigned update，不回场景，直接进入 4.2。
- 中途离开：选过的方案、测过的模块、点过的坏块都保留；再从 Items 打开星盘回到原来的步骤。

### 谜题数据

- 星盘屏幕（游戏内文字）：UPDATE INSTALLED 03:12 · SOURCE: RELAY · SIGNATURE: NONE · SIGNALS: 0
- 方案卡：NAVIGATOR's plan · Repair it remotely. Fast. Needs full access. Old signal memory may be erased. / NOVA's plan · Back up first, then fix it here one part at a time. Slower. Nothing gets erased.
- 模块链和测试结果：Power · OK (battery 96%) / Clock · OK (07:41) / Receiver · OK (test tone heard) / Memory · FAIL (the numbers don't add up) / Display · FAIL (blank, no data coming in)
- 记忆块（三个数 + 核对数）：1: 12, 7, 9 → check 28 / 2: 5, 14, 6 → check 25 / 3: 8, 8, 11 → check 25 / 4: 16, 3, 10 → check 29 / 5: 7, 13, 4 → check 24 / 6: 9, 6, 15 → check 31 / 7: 11, 11, 2 → check 24 / 8: 4, 17, 8 → check 30
- 坏块：第 3 块（8 + 8 + 11 = 27，不是 25）、第 6 块（9 + 6 + 15 = 30，不是 31）、第 8 块（4 + 17 + 8 = 29，不是 30）。其余五块都对得上。
- 错误回应：选 Display → Display 只是收不到数据；选 OK 的模块 → 那个模块测试通过了；点了对得上的块 → 第 N 块加起来是对的；漏了 → 还有坏块没找到。

### 答案

方案任选（存档）；第一个坏掉的是 Memory；坏块是第 3、6、8 块。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Each part passes its signal to the next one. If one part breaks, every part after it fails too.
2. Run the test on each part, from left to right. Stop at the first FAIL.
3. For each memory block, add the three numbers. If the total is not the check number, that block is broken.

### 备注

选 NAVIGATOR 的方案不会卡住主线：星盘的安全层拒绝它，孩子照样手修。这是第一次露出"星盘有一层 NAVIGATOR 碰不到的安全层"（第 9 章揭晓）。第 3 步是加法练习：八块里有三块对不上，数字都在 30 以内。修好后"没有签名的更新"成为证据，但不说是谁发的。

## 4.2 Test & Decode

约 12 分钟 · 产出：三项自检通过；三个停靠港显示出来；EARTH = Cabo 绿色，TIME = Mazatlán 蓝色，LIFE = Puerto Vallarta 红色

### 互动

- 任务目标：Test the repaired Compass, then match each signal to its port and colour.
- 第 1 步，自检：三项测试，每项一个 Run 按钮：Test tone（接收器）、Memory vs backup（记忆和备份对比）、Screen（显示屏）。逐项点，每项显示 PASS。三项都过后，星盘读出了第 2 章看不清的航线：ROUTE: 1 CABO · 2 MAZATLÁN · 3 PUERTO VALLARTA，三个信号也有了名字：EARTH、TIME、LIFE，但不知道哪个属于哪个港口、是什么颜色。
- 第 2 步，对号入座：上方是航线卡（港口顺序）和四条线索。下面三个信号并排（顺序打乱：TIME、LIFE、EARTH，现在还只是信号，不是晶石），每个信号下面两个空槽：Colour 和 Port。再下面是卡片托盘：三张颜色卡（Red / Green / Blue）和三张港口卡（Puerto Vallarta / Cabo / Mazatlán），顺序都打乱，和答案对不上。孩子把卡片拖进槽里（或先点卡片再点槽），放好的卡片从托盘上消失（每张只能用一次），点已放好的槽可以把卡片拿回来。颜色放好后，那个信号的图标和边框变成这个颜色。六个槽都放好才能按 Check。
- 按 Check 答错时，每条线索旁出现 ✓ 或 ✗（和 3.1 一样），NOVA 指出第一条不符合的线索。全对后星盘把三个信号点亮成对应颜色。

### 界面

- 入口：4.1 完成后同一界面接着做（之后也可以从 Items → 星盘进入）
- 解锁：4.1 完成
- 方式：看
- 第 1 步：三行自检，每行一个 Run 按钮，跑完显示 PASS。
- 第 2 步：上方航线卡和四条线索卡；中间三个信号（信号图标 + 名字），每个下面两个虚线空槽 Colour / Port；下方托盘里是颜色卡和港口卡，可拖动，也可以点卡片再点槽。放好的卡片离开托盘，托盘一行放完时显示 All placed.。Check 答错时线索旁标 ✓/✗；颜色放好后信号图标和边框变色。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Before we trust it again, let's test it. Run each test.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Our three signals from the relay are back, and now they have names! Each one belongs to one of our three stops and has its own colour. Use the clues to match them.

**过程中**

- （触发：三项自检都跑完）**COMPASS**：ALL TESTS PASSED. THE 3 SIGNALS FROM THE RELAY ARE BACK. THEIR NAMES: EARTH, TIME, LIFE. OUR 3 STOPS: CABO, MAZATLÁN, PUERTO VALLARTA.
- **NOVA**：Our three signals from the relay are back, and now they have names! Each one belongs to one of our three stops and has its own colour. Use the clues to match them.

**过程中**

- （触发：答错（每次都说））**NOVA**：Clue {clue} doesn't fit. Look at it again.

**过程中**

- （触发：没选完就按 Check（每次都说））**NOVA**：Each port and each colour is used once. Fill in all three signals first.

**完成**

- **COMPASS**：EARTH · CABO · GREEN. TIME · MAZATLÁN · BLUE. LIFE · PUERTO VALLARTA · RED. LOCAL CHECK REQUIRED AT EACH PORT.
- **NOVA**：Three signals, three ports. Tomorrow we reach Cabo. EARTH is waiting for us there.

### 完成、退出与衔接

- 入口：4.1 完成后同一界面接着做；中途离开后从 Items → 星盘进入。
- 完成：线索全对后弹出证据卡 Route decoded 和 Three signals，播完结尾台词后显示 Mission 4 complete（按钮 Back to the cabin）。
- 中途离开：跑过的自检、选过的港口和颜色都保留。

### 谜题数据

- 自检（游戏内文字）：Test tone → PASS / Memory vs backup → PASS (all blocks match) / Screen → PASS
- 航线卡（游戏内文字）：ROUTE · Stop 1: Cabo (Dec 23) · Stop 2: Mazatlán (Dec 24) · Stop 3: Puerto Vallarta (Dec 25)
- 线索：1. The red signal comes from the last port. / 2. TIME's port comes later than EARTH's. / 3. The blue signal's port comes right after the green one's. / 4. TIME is not red.
- 验证：3 × 3 的港口排法和颜色排法共 36 种，四条线索只留下一种；去掉任何一条都会有 2 种以上。

### 答案

EARTH = Cabo，green；TIME = Mazatlán，blue；LIFE = Puerto Vallarta，red（唯一）。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Clues 1 and 3 only talk about colours and ports. Start there.
2. If red is the last port, green and blue share the first two. Which order does clue 3 allow?
3. Now place TIME and EARTH with clue 2, and check clue 4.

### 备注

港口和日期按邮轮行程（出发前请家长核对）。线索判断由引擎做，答错时每条线索标 ✓/✗，不直接说答案。

## 章节出口

4.1 和 4.2 都完成后本章结束。星盘修好了，三个信号恢复，名字是 EARTH、TIME、LIFE；第 2 章读不出的三个停靠港终于显示出来：Cabo、Mazatlán、Puerto Vallarta，每个信号对应一个港口和一种颜色。星盘提示每一个都要到当地查看。孩子还不知道它们是最高权限的硬件密钥。凌晨那次没有签名的更新记录留在日志里（第 9 章用）。
