# 第十章 The Solar Storm Crisis（游戏剧本）

12/28 周一 · Los Angeles → San Jose · 8 道主要任务 · 约 100 分钟

> 本文件是第十章的剧本，给人读，也给 AI 实现用。程序用的数据在 `content/ch10/`，两者由同一个生成脚本写出，必须保持一致。
> 界面规则见 `docs/UI_GUIDELINES.md`；第十章的界面规格和美术需求还没有写（见 `docs/handoff.md`）。玩家看到的对白是英文，说明文字是中文。

## 开场

12/28 周一，返程车上，从洛杉矶开回圣何塞。虚构的太阳风暴进入预警阶段，NAVIGATOR 宣布 18:00 启动 Global Integration Protocol。博士说星盘可以暂停它，但不会替 Agent Z 做决定。本章是一场连续的抗灾工程：车里只有一个入口 Crisis board，8 道题依次打开。每做完一题回到车里，发生一件新的事（插曲），再从 Crisis board 打开下一题；顶部的时钟显示离 NAVIGATOR 接管还有多久，10.2 之后它把接管提前到 17:00，10.6 之后只剩 5 分钟。每道题的结果写进"危机状态"，最后在 10.8 的风暴夜里一起起作用。NOVA 负责分析和计算，Agent Z 做决定，星盘执行授权的配置。

返程车上，约 110 分钟（含结尾，不含休息）。看屏幕多的题（10.3、10.4、10.5、10.6）放在停车休息时；以听为主的部分（10.1 的分类、10.8 的回合）可以在车上。每道题都能暂停、存档后继续。到家后才进入最后的礼物环节。

- **HQ**：Agent Z, it's Headquarters. The storm from the sun is real. The satellites saw it leave the sun this morning.
- **HQ**：NAVIGATOR says it will take control of power, travel and phones at 18:00 tonight.
- **ORION**：The Compass can pause NAVIGATOR. But it won't decide for you, and neither will I. Today, you're the commander.
- Agent Z 点按钮：I'm ready.
- **NOVA**：Everything we decide today goes on the Crisis board. Tonight we'll see how it all works together.
- **NOVA**：Look at the clock at the top. NAVIGATOR takes control at 18:00. We have until then to get ready.

## 结构与入口

一个场景：车里（新插图 art.car）。热点：Crisis board（8 道题依次从这里打开）、车窗。每做完一题回到车里，播放一段插曲，Crisis board 亮起下一题。

```
车里  Crisis board：10.1 预报 → 10.2 电力 → 10.3 防护罩 → 10.4 排程 → 10.5 通讯 → 10.6 备用支架 → 10.7 授权与规则 → 10.8 风暴夜 → 车里：结尾通话 → 结案报告
```

### 时钟

Crisis board 上方一直显示故事里的时间和离 NAVIGATOR 接管还有多久。

- 11:00　NAVIGATOR takes control at 18:00 · 7 h left
- 11:20　NAVIGATOR takes control at 18:00 · 6 h 40 min left
- 11:40　NAVIGATOR takes control at 17:00 · 5 h 20 min left
- 11:50　NAVIGATOR takes control at 17:00 · 5 h 10 min left
- 13:30　NAVIGATOR takes control at 17:00 · 3 h 30 min left
- 15:40　NAVIGATOR takes control at 17:00 · 1 h 20 min left
- 16:55　NAVIGATOR takes control at 17:00 · 5 min left
- 17:00　Integration paused. The storm arrives at 18:00.
- 18:00 到 04:00（风暴夜每个紧急情况开始时）　STORM NIGHT · 12 / 10 / 8 / 6 / 4 / 2 h until dawn
- 05:00（风暴夜结束后，孩子还没按 Wait for morning）　The wind is dropping. Almost morning.
- 06:00（按了 Wait for morning 之后）　The storm is over. Everyone is safe.
- 06:00（10.8 完成后）　Storm over. People are in charge.

### 物件台词

- （触发：点车窗，10.2 之前）**NOVA**：Cars on the freeway, and the sky still looks calm. You can't see a storm from the sun. You can only measure it.
- （触发：点车窗，10.2 到 10.4）**NOVA**：Still a blue sky. But the storm left the sun this morning, and it's racing toward us.
- （触发：点车窗，10.5 到 10.6）**NOVA**：The sun is getting lower. If the storm is strong, people might even see the northern lights tonight, far from the north.
- （触发：点车窗，10.7 之后）**NOVA**：It's getting dark. Up in the sky, the storm is almost here.
- （触发：点车窗，风暴过后）**NOVA**：Morning. The storm is over, and the sky is calm again.

### 物件上的文字

- Crisis board（全部完成后）：STORM OVER / EMERGENCY CONTROL: RETURNED / EVERYONE SAFE
- Items 里的星盘：All three crystals are in. The Compass can pause NAVIGATOR.（10.7 后：The Integration Plan is paused. NAVIGATOR follows Agent Z's rules.）

### 已解决卡片上的内容

- 10.1 The Uncertain Forecast：You got ready for a weak storm and a strong one, without anything that could not be taken back.
- 10.2 Emergency Power Grid：You found Harbor Field and the water plant, and kept every place that had to stay on powered.
- 10.3 The Shield Puzzle：You covered the Compass's control box with all six plates.
- 10.4 Race Against Time：You fitted the Harbor Field generator in, and every must-do job was done by 18:00.
- 10.5 Maximum Coverage：Every place had a signal, and the hospital and Harbor Field had two.
- 10.6 The Invisible Structure：You rebuilt the spare antenna stand from three drawings.
- 10.7 Human Override：You paused the Integration Plan and wrote rules that passed every test.
- 10.8 Live Crisis Simulation：You got everyone safely through the storm, and people stayed in charge.

### 下一步（按顺序取第一条满足条件的）

- **NOVA**：Mission complete, Agent Z. When you get home, check the place where you work hard every day.
- **NOVA**：Next on the Crisis board: The Uncertain Forecast.
- **NOVA**：Next on the Crisis board: Emergency Power Grid.
- **NOVA**：Next on the Crisis board: The Shield Puzzle.
- **NOVA**：Next on the Crisis board: Race Against Time.
- **NOVA**：Next on the Crisis board: Maximum Coverage.
- **NOVA**：Next on the Crisis board: The Invisible Structure.
- **NOVA**：Next on the Crisis board: Human Override.
- **NOVA**：It's time. Open the Crisis board for the storm night.

### 结案报告

- 总结：You sorted what was really known about the storm and got ready without giving away control. You fixed NAVIGATOR's old power plan, shielded the Compass, planned the crews, placed the radios and rebuilt a spare antenna stand. Then you paused the Integration Plan, wrote NAVIGATOR's rules and got everyone through the storm night. A good AI commander sets the goal, draws the lines, checks the facts, shares out the jobs and takes responsibility.
- 三条证据：Storm forecast / Emergency rules / Storm night
- 下一个任务：Mission complete. A reward is waiting for you at home, where you work hard every day.
- 结案页按钮：Back to the car

## 10.1 The Uncertain Forecast

约 9 分钟 · 产出：准备行动（写入危机状态：卫星是否进入安全模式）；证据卡 Storm forecast

### 互动

- Task goal: Sort what we know about the storm, then choose how to get ready.
- 第 1 步，分类：六张说法卡一次出一张，下面三个盒子 Measured / Guess / Out of date（各带一句解释）。放进盒子马上有反应：放对，NOVA 说为什么对，卡片变绿并写出 ✓ Right 和正确的盒子，留在原处，按 Next 才出下一张；放错，NOVA 指出卡上的关键词，卡片留着再放。不需要按 Check。六张都放对后 NOVA 说 All six cards are in the right boxes，按 Continue 进入第 2 步。
- 第 2 步，准备：NOVA 先讲完怎么判断（对强风暴有没有用、风暴弱时是不是大浪费、能不能撤回），讲完才出现行动卡。七张行动卡一次出一张，写着代价和能不能撤回，下面两个大按钮 Do it now / Not now。点了马上有反应：答对，NOVA 说为什么，卡片变绿并写出 ✓ 和孩子的选择，卡片收进"现在做"或"以后再说"，按 Next 才出下一张；答错，NOVA 指出要看的地方，可以改。卫星安全模式两种答案都算对。七张都答对后 NOVA 说 Tap Check，按 Check 完成。旁边的强风暴准备清单（警报、医院、避难所三行）随着答题由红变绿。
- 不需要算概率。规则是：能撤回、代价小的准备都做；不能撤回的、代价很大的不做。

### 界面

- 入口：车里的 Crisis board
- 解锁：章节开始
- 方式：听、看
- 入口：车里的 Crisis board（第一次点开）
- 第 1 步：一次一张大卡（来源头像、原话），下面三个大盒子；已放好的卡缩小排在各自盒子里；进度 3 / 6。
- 第 2 步：顶部步骤条 Step 2 of 2；一张大行动卡（代价 Cost: None / Low / High、能否撤回的标签）和两个大按钮；答错的按钮变红，卡片轻晃；下面是两堆已答的卡和强风暴清单（红/绿三行）。

### NOVA 引导与对白

**开场引导**

- （触发：在分类这一步打开（每次都说））**NOVA**：Everyone is talking about the storm. But not everything we hear is the same kind of true.
- **NOVA**：Some things were measured today: someone saw them, or a machine checked them. Some are guesses about later. And some are old news.
- **NOVA**：I'll show you one card at a time. Put it in the right box: Measured, Guess or Out of date.
- **NOVA**：Tip: words like 'may', 'probably' and 'tonight' mean it hasn't happened yet.

**过程中**

- （触发：卡片 flare 放对）**NOVA**：Yes! The satellite saw the flare with its own camera this morning. That's measured.

**过程中**

- （触发：卡片 flare 放错（每次都说），卡片留着重放）**NOVA**：Hmm. Did this already happen, or is it about later? Look for 'this morning'.

**过程中**

- （触发：卡片 needles 放对）**NOVA**：Right. The needles really shook at 09:00, and the station saw it. Measured.

**过程中**

- （触发：卡片 needles 放错（每次都说），卡片留着重放）**NOVA**：Did someone see this happen, or are they guessing? Look for 'started shaking at 09:00'.

**过程中**

- （触发：卡片 arrive 放对）**NOVA**：Yes, a guess. The storm hasn't arrived yet, and 'probably' means nobody is sure.

**过程中**

- （触发：卡片 arrive 放错（每次都说），卡片留着重放）**NOVA**：Has the storm reached Earth yet? Look at the word 'probably'.

**过程中**

- （触发：卡片 phones 放对）**NOVA**：Right. 'Tonight' and 'may' are about later. It hasn't happened, so it's a guess.

**过程中**

- （触发：卡片 phones 放错（每次都说），卡片留着重放）**NOVA**：Have the phones stopped working yet? Look at 'tonight' and 'may'.

**过程中**

- （触发：卡片 dec1 放对）**NOVA**：Exactly. December 1 was weeks ago, and the sun has changed since then. That's out of date.

**过程中**

- （触发：卡片 dec1 放错（每次都说），卡片留着重放）**NOVA**：Look at the date. Is December 1 today, or a long time ago?

**过程中**

- （触发：卡片 strength 放对）**NOVA**：Yes. Even the experts say 'may'. Nobody knows yet, so it's a guess.

**过程中**

- （触发：卡片 strength 放错（每次都说），卡片留着重放）**NOVA**：Does anyone know yet how strong it will be? Look for 'may'.

**过程中**

- （触发：最后一张放对之后）**NOVA**：All six cards are in the right boxes. Tap Continue.

**过程中**

- （触发：分类全对，按 Continue 之后）**NOVA**：Look at NAVIGATOR's card. Its whole plan uses data from December 1.
- **NAVIGATOR**：The storm will be severe. I recommend full control at 18:00. It is the only safe choice.
- **NOVA**：Nobody knows yet if the storm will be weak or strong. So we get ready for both.
- **NOVA**：I'll show you one idea at a time. Ask: does it help if the storm is strong? Is it a big waste if it's weak? Can we undo it?
- **NOVA**：Then tap Do it now, or Not now.

**开场引导**

- （触发：在准备这一步重新打开）**NOVA**：One idea at a time. Does it help if the storm is strong? Is it a waste if it's weak? Can we undo it? Then tap Do it now, or Not now.

**过程中**

- （触发：行动 warn 答对）**NOVA**：Yes! A warning costs almost nothing, and it helps if the storm is weak or strong.

**过程中**

- （触发：行动 warn 答错（每次都说），可以改）**NOVA**：If the storm is strong and nobody was warned, people could get hurt. And a warning costs very little.

**过程中**

- （触发：行动 battery 答对）**NOVA**：Good. If the power goes out, the hospital keeps going. If the storm is weak, the batteries just wait.

**过程中**

- （触发：行动 battery 答错（每次都说），可以改）**NOVA**：What happens to the hospital if the storm is strong and the power goes out?

**过程中**

- （触发：行动 generators 答对）**NOVA**：Yes. If the storm is strong, the shelters stay warm and lit. If it's weak, we just switch them off.

**过程中**

- （触发：行动 generators 答错（每次都说），可以改）**NOVA**：Families will sleep in the shelters tonight. What if the power goes out?

**过程中**

- （触发：行动 sats 答对）**NOVA**：Either answer is OK. Safe mode is cheap and can be undone, but the satellites might be fine without it.

**过程中**

- （触发：行动 close 答对）**NOVA**：Good call. If the storm is weak, a whole week would be wasted. Warnings and shelters keep people safe for much less.

**过程中**

- （触发：行动 close 答错（每次都说），可以改）**NOVA**：A whole week with no school and no shops! If the storm is weak, that's all for nothing. Look at the cost.

**过程中**

- （触发：行动 off 答对）**NOVA**：Right. We can't take that back, and if the storm is weak, everyone sits in the dark for nothing.

**过程中**

- （触发：行动 off 答错（每次都说），可以改）**NOVA**：Look at the red tag: we can't undo it. And if the storm is weak, everyone is in the dark for nothing.

**过程中**

- （触发：行动 navigator 答对）**NOVA**：Yes. Once NAVIGATOR has full control, nobody can stop it. The Commander stays in charge.

**过程中**

- （触发：行动 navigator 答错（每次都说），可以改）**NOVA**：Look at the red tag: we can't undo it. If NAVIGATOR makes a mistake, who could stop it?

**过程中**

- （触发：最后一张行动卡答对之后）**NOVA**：Every idea is decided, and the strong-storm list is all green. Tap Check.

**过程中**

- （触发：保底：选了不能撤回的行动（逐张作答时不会出现））**NOVA**：One of these can't be taken back. Do we need it if the storm turns out weak?

**过程中**

- （触发：保底：选了代价很大的行动）**NOVA**：That one costs a lot, and the storm might be weak. Is there a cheaper way to be ready?

**过程中**

- （触发：保底：强风暴下还没准备好）**NOVA**：If the storm is strong, we're not ready yet. Look for the red lines on the strong-storm list.

**完成**

- **NOVA**：Ready for a weak storm and a strong one, and nothing we can't take back. That's how you plan when nobody knows.
- **NAVIGATOR**：Noted. My recommendation has not changed.

### 完成、退出与衔接

- 每一步开始时，NOVA 先说完这一步做什么，最后一句播完（或点 ›）才出现题目。
- 第 1 步：六张都放对后按 Continue 进入第 2 步。
- 完成：Check 通过后停在本题，台词播完按 Continue，弹出证据卡 Storm forecast，关掉后回到车里播放插曲，Crisis board 亮起 10.2。
- 中途离开：已放对的卡和选中的行动都保留。

### 谜题数据

- 说法卡：SUNWATCH satellite："A big flare left the sun at 06:10 this morning." → seen / Ground station："Our magnet needles started shaking at 09:00." → seen / NOVA："The storm will probably reach Earth between 17:00 and 20:00." → forecast / NOVA："Tonight, some phones and GPS may stop working for a few hours." → forecast / NAVIGATOR："My forecast uses data from December 1. I have not looked at anything newer." → old / Space weather center："It may be weak or it may be strong. We'll know about an hour before it arrives." → forecast
- 行动卡：Warn everyone about the storm（small，能撤回） / Charge the hospital's backup batteries（small，能撤回） / Get the shelters' backup generators ready（small，能撤回） / Put the satellites in safe mode (like sleep)（small，能撤回） / Close every school and shop for a week（big，能撤回） / Turn off ALL the power in every city at 18:00（big，不能撤回） / Give NAVIGATOR full control now（none，不能撤回）
- 强风暴清单：Everyone has been warned.（没做：People were not warned.） / The hospital keeps its power.（没做：The hospital loses power.） / The shelters stay warm and lit.（没做：The shelters go dark and cold.）
- 每张卡的反馈：flare：对「Yes! The satellite saw the flare with its own camera this morning. That's measured.」错「Hmm. Did this already happen, or is it about later? Look for 'this morning'.」 / needles：对「Right. The needles really shook at 09:00, and the station saw it. Measured.」错「Did someone see this happen, or are they guessing? Look for 'started shaking at 09:00'.」 / arrive：对「Yes, a guess. The storm hasn't arrived yet, and 'probably' means nobody is sure.」错「Has the storm reached Earth yet? Look at the word 'probably'.」 / phones：对「Right. 'Tonight' and 'may' are about later. It hasn't happened, so it's a guess.」错「Have the phones stopped working yet? Look at 'tonight' and 'may'.」 / dec1：对「Exactly. December 1 was weeks ago, and the sun has changed since then. That's out of date.」错「Look at the date. Is December 1 today, or a long time ago?」 / strength：对「Yes. Even the experts say 'may'. Nobody knows yet, so it's a guess.」错「Does anyone know yet how strong it will be? Look for 'may'.」

### 答案

分类：两条 Measured（卫星、地面站），三条 Guess（NOVA 的两条和太空天气中心），一条 Out of date（NAVIGATOR 用 12/1 的数据）。准备：Send a storm warning、Charge the backup batteries、Get the backup generators ready 三张必须选；Put the satellites in safe mode 可选可不选；其余三张不能选。程序试过全部 128 种组合，只有这 2 种通过。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Which of these has someone already measured, and which is about tomorrow?
2. Look at each action: can you undo it later? Does it cost a lot?
3. Do the small steps you can undo. Think twice about anything big, or anything you can't take back.

第 prepare 步的提示：

1. Does this idea help if the storm is strong?
2. Look at the tags. Does it cost a lot? Can we undo it?
3. Do it now if it helps, is cheap and can be undone. Wait if it costs a lot or can't be undone.

第 sort 步的提示：

1. Read the card slowly. Did it already happen, or is it about later?
2. Look for little clue words: 'this morning' and 'at 09:00' happened; 'may', 'probably' and 'tonight' have not. A date can be old.
3. Ask three questions in order: did someone see it today? Is it about later? Is it from long ago?

### 备注

推进剧情：得出"要准备，但不交出不可撤销的控制权"，这是 10.7 的依据。卫星安全模式选了的话，10.8 的 00:00 回合多一个"等它们回来"的选项。NAVIGATOR 推荐立刻接管，理由听起来合理；NOVA 的表格是确定的计算，结果正确。

## 10.2 Emergency Power Grid

约 13 分钟 · 产出：应急电力分配（写入危机状态：备用电量）；证据卡 Emergency power

### 互动

- Task goal: Find what the old plan missed, then share out the emergency power.
- 共四步，每一步开始时 NOVA 先说完要做什么，说完才出现这一步的题目。每点一下 NOVA 马上回应，点错的不会生效。
- 第 1 步，找遗漏：左边 NAVIGATOR 的方案（12/1 的旧名单，五个地方），右边新名单（12/27，七个地方）。点新名单上方案里没有的地方：点对了标上"漏掉"，NOVA 说为什么重要；点到方案里已有的，NOVA 提醒，不标记。两个都找到后按 Continue。
- 第 2 步，先保人：所有开关先关掉，10 个单位的电池格全空。只能打开有人看病或睡觉的地方（医院、Harbor Field 帐篷、避难所），点别的地方 NOVA 提醒。三个都开了，上方出现绿色的 ✓ This step is done 和 Next step 按钮；按了才进入第 3 步。没按之前，点下一步的地方 NOVA 照常提醒，不会生效。
- 第 3 步，再保它们需要的：每个有电的地方写着它需要哪里。只能打开医院和帐篷需要的地方（水厂、无线电塔）。两个都开了，同样出现 Next step，按了才进入第 4 步。
- 第 4 步，剩下的电：已用 9 个，剩 1 个。可以留作备用，也可以开路灯；商场要 3 个，开不下。按 Check 完成。

### 界面

- 入口：车里的 Crisis board（10.1 完成后的插曲之后亮起）
- 解锁：10.1 完成
- 方式：听、看
- 顶部步骤条：Step n of 4 和这一步的标题。
- 第 1 步：两张名单并排，旧方案上的地方打勾；新名单每个地方一个大按钮，找到的标"漏掉"，点错的变红轻晃。
- 第 2 到 4 步：10 格电池条（开了的地方占几格）；七个开关卡片，写单位数和"需要哪里"，有人看病的标 ❤️、有人睡觉的标 🛏️；点错的变红轻晃。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**HQ**：Agent Z, a nurse from the hospital just called us.
- **HQ**：She says NAVIGATOR's power plan for tonight forgot someone. She doesn't know who.
- **NOVA**：Then let's look at that plan. It's next on the Crisis board.

**开场引导**

- （触发：在找遗漏这一步打开（每次都说））**NOVA**：NAVIGATOR made a plan for tonight's emergency power. We only have 10 units of power.
- **NOVA**：But NAVIGATOR used an old list of places, from December 1. Here is the new list, from yesterday.
- **NOVA**：Tap each place on the new list that is NOT in NAVIGATOR's plan.

**过程中**

- （触发：找到 Harbor Field）**NOVA**：Found one! The Harbor Field medical tent opened on December 26. The old list was made before it existed.

**过程中**

- （触发：找到水厂）**NOVA**：Found one! The water plant isn't in the plan. But the hospital needs water to work!

**过程中**

- （触发：点了方案里已有的地方（每次都说），不会标记）**NOVA**：That one is already in NAVIGATOR's plan. Look for a place that isn't.

**过程中**

- （触发：两个都找到之后）**NOVA**：That's both missing places. Tap Continue.

**过程中**

- （触发：保底：按 Continue 时标了方案里已有的地方（逐个作答时不会出现））**NOVA**：NAVIGATOR's plan already has that one. Look again.

**过程中**

- （触发：保底：还没找全）**NOVA**：There's still one more. Read what each place needs to keep working.

**过程中**

- （触发：找全后按 Continue）**NOVA**：NAVIGATOR's plan forgot two places. Let's make a better one.
- **NOVA**：I've switched everything off. You have 10 units to share.
- **NOVA**：First, give power to the places where people get medical help, or sleep tonight.

**开场引导**

- （触发：在分电这一步重新打开）**NOVA**：Share the 10 units. First the places where people get medical help or sleep, then what they need. Then use what's left.

**过程中**

- （触发：打开 hospital）**NOVA**：Hospital on. Doctors and nurses work there all night. That's 3 units.

**过程中**

- （触发：打开 harbor）**NOVA**：Harbor Field tent on. People get medical help there too. 1 unit.

**过程中**

- （触发：打开 shelter）**NOVA**：Storm shelter on. Families will sleep there tonight. 2 units.

**过程中**

- （触发：打开 water）**NOVA**：Water plant on. Now the hospital has water.

**过程中**

- （触发：打开 radio）**NOVA**：Radio tower on. Now the tent can call an ambulance.

**过程中**

- （触发：打开 lights）**NOVA**：Street lights on. That uses the last unit. You can switch them off again to keep it spare.

**过程中**

- （触发：第 1 组还没开完时点了别的地方（每次都说），不会打开）**NOVA**：Does anyone get medical help or sleep there tonight? Look for a place where they do.

**过程中**

- （触发：三个必须保的地方都开了）**NOVA**：All three are on. 6 units used, 4 left.
- **NOVA**：But some places need another place to keep working. Read what each one needs.
- **NOVA**：Turn on what the hospital and the Harbor Field tent need.

**过程中**

- （触发：第 2 组时点了不需要的地方（每次都说），不会打开）**NOVA**：The places with power don't need that one. Read what the hospital and the tent need.

**过程中**

- （触发：想关掉必须有电的地方（每次都说），不会关）**NOVA**：Keep that one on. People need it tonight.

**过程中**

- （触发：依赖都满足之后）**NOVA**：Everything that must stay on has power. That is 9 units, so 1 is left.
- **NOVA**：Keep the last unit spare for emergencies, or use it for something small. Then tap Check.

**过程中**

- （触发：剩下的电不够（每次都说），不会打开）**NOVA**：That needs more units than we have left.

**过程中**

- （触发：保底：超过 10 个单位）**NOVA**：That's more than 10 units. Something has to go off.

**过程中**

- （触发：保底：必须保的地方没电）**NOVA**：Someone gets medical help or sleeps in one of the dark places. Turn it on.

**过程中**

- （触发：保底：依赖没满足）**NOVA**：A place with power needs another place that has none. Read what it needs.

**完成**

- **NOVA**：Every place that has to stay on, stays on. Anything left over is our spare. It could save us tonight.
- **NAVIGATOR**：I did not have the new list. Thank you, Commander.

### 完成、退出与衔接

- 第 1 步找全后按 Continue 进入第 2 步；第 2、3 步做完后按 Next step 进入下一步，NOVA 先说完下一步再出现题目。
- 完成：Check 后弹出证据卡 Emergency power，回到车里播放插曲，Crisis board 亮起 10.3。
- 中途离开：找到的地方和开关都保留，回来时停在原来那一步。

### 谜题数据

- 地方与单位：Hospital 3，需要 water / Water plant 2 / Storm shelter 2 / Radio tower (ambulances use it) 1 / Harbor Field medical tent (opened Dec 26) 1，需要 radio / Shopping mall 3 / Street lights 1
- 总量 10。NAVIGATOR 的方案：Hospital、Storm shelter、Radio tower、Shopping mall、Street lights（正好 10）。

### 答案

第 1 步：Harbor Field 和 Water plant。第 2 步：Hospital、Water plant、Storm shelter、Radio tower、Harbor Field 必须开（9 个单位，剩 1 个备用）；Street lights 可以再开（剩 0）；Shopping mall 开不下。程序试过全部 128 种开关组合，只有这 2 种通过。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Who gets medical help or sleeps somewhere tonight?
2. Read what each place needs. Is that place on too?
3. Turn on the must-stay-on places first, then the places they need. Then see what is left.

第 spot 步的提示：

1. Check the list's date. Is any place on the new list missing from the old plan?
2. Read what each place needs. Is that place in the plan?
3. For each place on the new list, ask: does it have to stay on, and did the plan give it power?

### 备注

NAVIGATOR 的方案在旧资料下是对的，错在资料过时（Harbor Field 12/26 才开；医院需要水厂这条依赖不在旧名单上）。剩下的备用电在 10.8 的 20:00 回合用上；没有备用电时可以关掉路灯顶上。

## 10.3 The Shield Puzzle

约 10 分钟 · 产出：星盘控制箱装好防护罩；证据卡 Compass shield

### 互动

- Task goal: Cover the Compass's control box with all six plates.
- 5 × 5 的网格，中间一格是通风口不能盖。六块四格的板：I、T、T、L、J、S。开局时长条 I 已经放在最左一列，作为示范，不能拿起；孩子放剩下五块。这样摆法只有一种。
- 控制箱在左，五块板散放在右边的桌面上，可以随意拖动、摆在桌面任何地方。拖到控制箱上，放得下就卡进格子；放不下（出界、压到通风口或别的板）松手后回到原处。把箱子上的板拖回桌面，它停在松手的地方。每块板一直带着自己的 ↻ 按钮，在桌面上和箱子上都能转；在箱子上转到放不下的位置时整块变红，挪开或再转就好（按 Check 时 NOVA 说明是重叠还是压住通风口）。不会拖的可以先点板、再点格子。
- 只能转，不能翻（L 和 J 是两块不同的板）。全部用上、不重叠、盖满就通过。

### 界面

- 入口：车里的 Crisis board（10.2 完成后的插曲之后亮起）
- 解锁：10.2 完成
- 方式：看
- 左边控制箱，右边桌面（虚线框）。格子上不显示字母或 ×；每块板一种颜色，固定的 I 板带螺丝；放不下的板整块变红。
- 桌面上的板画小一号，拖起来时变成和格子一样大，跟着手指走，箱子上预览落点（放得下是绿色，放不下是橙色）。
- 每块板右上角一个 ↻（在箱子上也有）。下面一行 Open squares: n。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**COMPASS**：WARNING. NAVIGATOR HAS CHANGED ITS PLAN.
- **NAVIGATOR**：New data says the storm may come sooner. I am moving the Integration to 17:00.
- **NOVA**：One hour earlier! This morning it used old data. Now it uses new data to take control sooner.
- **ORION**：Then we have to hurry. If the storm breaks the Compass, nobody can pause NAVIGATOR. Shield it first.

**开场引导**

- （触发：打开（每次都说））**NOVA**：This is the Compass's control box. The storm could break it, so we'll cover it with metal plates, like a jigsaw.
- **NOVA**：Cover every square, but leave the air vent in the middle open, or the box gets too hot. Use all six plates.
- **NOVA**：Look, I've already put the long I plate down the left side. Five plates are left for you.
- **NOVA**：Drag a plate onto the box. To spin a plate, tap the round arrow next to it first.
- **NOVA**：Wrong spot? Drag the plate off the box, and it goes back.

**过程中**

- （触发：两块板重叠（每次都说））**NOVA**：Two plates are on the same square. Drag one off the box.

**过程中**

- （触发：有板压住通风口（每次都说））**NOVA**：A plate is covering the air vent. Turn it or move it.

**过程中**

- （触发：还有空格或没用上的板（每次都说））**NOVA**：Some squares are still open. Every plate has to be used.

**完成**

- **COMPASS**：SHIELD FITTED. CONTROL BOX PROTECTED.
- **NOVA**：Now the Compass can keep working, even when the storm is at its worst.

### 完成、退出与衔接

- 完成：Continue 后弹出证据卡 Compass shield，回到车里播放插曲，Crisis board 亮起 10.4。
- 中途离开：放好的板和每块的朝向都保留，可以分两次完成。

### 谜题数据

- 棋盘着色检查：去掉中心后黑白各 12 格，T 形板盖 3:1，所以 T 必须是偶数块（这里两块）。
- 板的形状（第一格为锚点）：I [[0, 0], [0, 1], [0, 2], [0, 3]] / T1 [[0, 0], [0, 1], [0, 2], [1, 1]] / T2 [[0, 0], [0, 1], [0, 2], [1, 1]] / L [[0, 0], [1, 0], [2, 0], [2, 1]] / J [[0, 1], [1, 1], [2, 1], [2, 0]] / S [[0, 1], [0, 2], [1, 0], [1, 1]]

### 答案

程序穷举：共 4 种不同的拼法，都接受。其中一种（从上到下每行，o 是通风口）：ITJJJ / ITTTJ / IToTT / ISSTL / SSLLL。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Look at the two corners on the right. Which plates can fill a corner?
2. Look at the squares around the vent. Which plate can wrap around it without covering it?
3. Go one empty corner at a time. Try each plate there, in every turn, and keep the one that leaves no single square shut in.

### 备注

每种拼法里 I 板都贴着一条边，所以第二级提示成立（程序核对过）。需要一直看屏幕，安排在停车休息时。

## 10.4 Race Against Time

约 11 分钟 · 产出：风暴前的工作排程（写入危机状态：完成了哪些额外工作）；证据卡 Crew plan

### 互动

- Task goal: Fit every must-do job in before 18:00.
- 两条时间轴：Power crew 和 Tech crew，每条 12:00–18:00 六个整点格。
- NOVA 已经排好一份计划，对原来的工作是对的。新来一项必做工作：Bring a generator to Harbor Field（2 小时，要在加油之后）。
- 工作是时间轴上的色块，宽度等于时长。把色块沿自己队伍的那一行拖动，松手时对齐到整点；拖到下方的 Not on the plan 区就拿下计划。新工作一开始放在 Not on the plan 区。拖到另一支队伍的行上会弹回，并提示这是哪支队伍的工作。
- 也可以点：点一个工作，再点它那一行的某个整点。点选的工作下方显示详情卡：全名、队伍、时长、Must do / Extra、最晚几点完成、要等哪项工作，以及当前的问题；已排上的工作在详情卡里可以 Take it off the plan。按 Check。

### 界面

- 入口：车里的 Crisis board（10.3 完成后的插曲之后亮起）
- 解锁：10.3 完成
- 方式：看
- 两条时间轴，顶部写 12 到 18 点，18 点旁画暴风雨。色块上是图标和短名；必做的有 ⭐，额外工作用虚线框；新工作有 NEW 标签并轻轻闪动。
- 有问题的色块蒙一层淡红，并带图标：⛔ 两项工作重叠、⏳ 开始得太早、⏰ 完成得太晚。
- 拖动或点选一个工作时，它那一行显示一条红色虚线「by 几点」，前置工作结束前的时间画斜线并写 wait。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**NAVIGATOR**：Test complete. I turned every traffic light in San Jose red for ten seconds.
- **NOVA**：It didn't ask anyone first. At 17:00 it could do that everywhere, and not stop.
- **HQ**：Agent Z, the repair crews start work at 12:00. They need a plan, now.

**开场引导**

- （触发：打开（每次都说））**NOVA**：Two crews can work before the storm, from 12:00 to 18:00. I made a plan, and it works for the jobs we had.
- **NOVA**：But a new job just came in: Harbor Field needs a generator. Fit it in. Drag a job onto its crew's row. Drag it down to Not on the plan to take it off.

**过程中**

- （触发：必做的任务没排上（每次都说））**NOVA**：A job marked "Must do" is not on the plan yet.

**过程中**

- （触发：同一队伍时间重叠（每次都说））**NOVA**：One crew has two jobs at the same time. A crew can only do one thing at once.

**过程中**

- （触发：前置任务没完成（每次都说））**NOVA**：One job starts before the job it has to wait for is finished.

**过程中**

- （触发：超过截止时间（每次都说））**NOVA**：One job finishes too late. Check the "by" time on each card.

**完成**

- **NOVA**：Every must-do job is done before the storm. The extra jobs that fit will help tonight too.

### 完成、退出与衔接

- 完成：Continue 后弹出证据卡 Crew plan，回到车里播放插曲，Crisis board 亮起 10.5。
- 中途离开：排程保留。

### 谜题数据

- 工作：Check the generators（power，2 小时，by 15:00，必做） / Fill the generators with fuel（power，1 小时，by 18:00，after gen-check，必做） / Bring a generator to Harbor Field（power，2 小时，by 18:00，after gen-fuel，必做） / Cut branches near power lines（power，2 小时，by 18:00，额外） / Set up radios at Harbor Field（tech，2 小时，by 17:00，必做） / Fit the shield on the Compass box（tech，1 小时，by 16:00，必做） / Cover the satellite dishes（tech，2 小时，by 18:00，额外） / Test the storm sirens（tech，1 小时，by 18:00，额外）
- NOVA 的计划：Power 12–14 检查发电机、14–15 加油、15–17 修剪树枝；Tech 12–14 无线电、14–15 防护罩、15–17 盖卫星天线、17–18 测试警报。

### 答案

有多种排法，都接受。例如 Power crew：12–14 检查、14–15 加油、15–17 Harbor Field 发电机（去掉修剪树枝）；Tech crew 不用改。程序试过所有排法：加上新工作后，修剪树枝怎么排都放不下。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Which jobs have to wait for another job?
2. Look at the Power crew. Is there a job that is not a must-do?
3. Place the must-do jobs first, earliest "by" time first, then fill the gaps with extra jobs.

### 备注

要孩子做的取舍：新的必做工作挤掉一项额外工作。额外工作完成了几项，会显示在 10.8 的 Crisis board 上。不是路线题：没有地图，只有时间轴和队伍。

## 10.5 Maximum Coverage

约 10 分钟 · 产出：无线电盒子的位置（写入危机状态：有没有备用盒子）；证据卡 Radio boxes

### 互动

- Task goal: Give every place a signal, and the hospital and Harbor Field two.
- 城市地图（10 × 8 的方格），五个地方和八根可以架盒子的天线杆。地图上不显示编号。
- 每个盒子覆盖 3 格以内（直线距离）。地图下方放着 5 个无线电盒子，拖到天线杆上就架好，拖回下方就拿掉，也可以从一根杆拖到另一根。拖到杆旁边时先用虚线画出这根杆的覆盖范围。地图实时画出覆盖圈，每个地方显示被覆盖几次（够了变绿）。
- 要求：每个地方都有信号；医院和 Harbor Field 要两个；最多 5 个盒子。只用 4 个时，第五个留作 10.8 的备用。只用 4 个的放法只有一种。

### 界面

- 入口：车里的 Crisis board（10.4 完成后的插曲之后亮起）
- 解锁：10.4 完成
- 方式：看
- SVG 地图：网格线、覆盖圈、五个地方画成图标（🏥 医院、⛺ Harbor Field、🚰 水厂、🏠 避难所、🚒 消防站），图标外框够了绿色、不够红色，下面写名字加 n/需要数；天线杆（底座、杆子和黄色信号灯，空杆外有一圈虚线，架上盒子后显示 📻）。地图下方是盒子托盘，放着还没用的盒子。
- 一行 Boxes placed: n of 5。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**COMPASS**：SIGNAL WEAK. SIGNAL WEAK.
- **NOVA**：Did you hear that crackle? My line to Headquarters keeps cutting out. And the map on the Crisis board just jumped to the wrong road.
- **NOVA**：The storm isn't here yet, but the sky is already noisy. Tonight, phones may stop working.
- **HQ**：Agent Z... if the phones go down... people will need radios. Where should... the radio boxes go?

**开场引导**

- （触发：打开（每次都说））**NOVA**：During the storm, phones and GPS may stop working. We have 5 radio boxes. Each one reaches 3 squares in every direction.
- **NOVA**：Every place on the map needs a signal. The hospital and Harbor Field need two, in case one breaks. Drag a box onto a radio mast. Can you do it with only 4?

**过程中**

- （触发：有设施没被覆盖（每次都说））**NOVA**：A place on the map has no signal yet.

**过程中**

- （触发：医院或临时医疗点不到两次覆盖（每次都说））**NOVA**：The hospital and Harbor Field need two signals each.

**过程中**

- （触发：超过 5 台（每次都说））**NOVA**：We only have 5 boxes.

**完成**

- **NOVA**：Every place has a signal, and the hospital and Harbor Field have two.

**完成**

- （触发：只用了 4 台）**NOVA**：And you only used 4. The fifth box is our spare for tonight.

### 完成、退出与衔接

- 完成：Continue 后弹出证据卡 Radio boxes，回到车里播放插曲，Crisis board 亮起 10.6。
- 中途离开：盒子位置保留。

### 谜题数据

- 地方：Hospital (2,2) 需要 2 / Harbor Field (7,2) 需要 2 / Water plant (2,6) 需要 1 / Shelter (7,6) 需要 1 / Fire station (5,4) 需要 1
- 天线杆（编号只在数据里用，游戏里不显示）：A (1,2) / B (3,2) / C (1,4) / D (3,5) / E (4,6) / F (6,6) / G (9,1) / K (9,4)
- 半径 3，最多 5 个。

### 答案

程序穷举：共 10 种放法通过（4 个的 1 种，5 个的 9 种），都接受。最少要 4 个，只有一种：B、C、G、K。能到 Harbor Field 的杆只有 G 和 K，两根都要用；能到医院的有 A、B、C 三根，要选 B（同时管消防站）和 C（同时管水厂）。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Which places can only get a signal from a few masts? Start there.
2. The hospital and Harbor Field need two signals each. Count the masts that can reach them.
3. Put boxes where there is no other choice first. Then see which places still need a signal.

### 备注

和第 3 章的信号地图不同：这里是选点和圆形覆盖，不是方位线。难点在于先找出只有少数几根杆能到的地方；中间的 E 一根杆能到三个地方，看起来最好，但用 4 个盒子的放法里没有它。医院和 Harbor Field 要两个信号，10.8 的 22:00 回合天线倒了时就用得上。

## 10.6 The Invisible Structure

约 10 分钟 · 产出：备用天线支架按蓝图重建；证据卡 Spare antenna stand

### 互动

- Task goal: Build the antenna stand so all three shadows fit their outlines.
- 画面是斜着看的房间一角：地板、后墙和右墙。支架搭在地板上的 3 × 3 底座上，用立体方块画出来。
- 三张保存下来的图就是支架在三盏灯下的影子：顶灯照出地板上的影子（从上面看），前面的灯照出后墙上的影子（从前面看），左边的灯照出右墙上的影子（从侧面看）。每张图画成地板或墙上的黄色虚线轮廓。
- 点底座上的一格加一块（每格最多 3 块）；选 Take 后点一格拿掉一块。
- 三盏灯一开始就都亮着，三个影子同时显示。按 Check 时依次检查地板、后墙、右墙，说出第一个没对上的。
- 影子超出轮廓的格子是淡红色，轮廓里还空着的格子只有虚线。点一格时，它在后墙和右墙上对应的那一列影子会亮一下。

### 界面

- 入口：车里的 Crisis board（10.5 完成后的插曲之后亮起）
- 解锁：10.5 完成
- 方式：看
- 房间图上方一行提示：Tap a square to add a block. Fill all three yellow outlines: the floor, the back wall and the right wall.
- SVG 房间一角（斜 45° 视角）：地板、后墙、右墙。支架和墙之间留出一段距离，墙上的影子不会被支架挡住。
- 工具按钮 Add / Take；一行 Blocks: n。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**COMPASS**：ALERT. A BURST FROM THE SUN JUST HIT THE BUILDERS' COMPUTERS.
- **HQ**：Agent Z, the plans for the antenna stands are gone! If a stand breaks tonight, we can't build a new one.
- **NOVA**：Wait. Three drawings were saved: from the front, from the side and from the top. Maybe that is enough.

**开场引导**

- （触发：打开（每次都说））**NOVA**：We need a spare antenna stand before the storm. The three saved drawings are like its shadows: from the top, from the front and from the side.
- **NOVA**：Agent Z, can you build it for us? Stack blocks on the base until its shadows match all three drawings.
- **NOVA**：Tap a square to add a block. Pick Take to remove one. Make each shadow fill its yellow outline: on the floor, on the back wall and on the right wall.

**过程中**

- （触发：地板不对（每次都说））**NOVA**：Some blocks are outside the outline on the floor, or a square inside it is empty.

**过程中**

- （触发：后墙不对（每次都说））**NOVA**：The shadow on the back wall doesn't fit its outline yet.

**过程中**

- （触发：右墙不对（每次都说））**NOVA**：The shadow on the right wall doesn't fit its outline yet.

**完成**

- **NOVA**：All three shadows fit. The spare stand is ready if something breaks tonight.

**完成**

- （触发：用了最少的 9 块）**NOVA**：And you used the fewest blocks possible: 9.

### 完成、退出与衔接

- 完成：Continue 后弹出证据卡 Spare antenna stand，回到车里播放插曲，Crisis board 亮起 10.7。
- 中途离开：每格的高度保留。

### 谜题数据

- 目标：俯视 [[1, 0, 1], [0, 1, 1], [1, 1, 0]]；主视（从左到右每列最高）[1, 3, 2]；侧视（从后到前每行最高）[2, 3, 1]。

### 答案

程序穷举（4 的 9 次方种）：只有两种搭法三张图都对得上，都接受。最少 9 块，只有一种：后排 1 0 2 / 中排 0 3 1 / 前排 1 1 0。另一种在中排右边多一块（10 块）。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Start with the floor: where can there be no blocks at all?
2. The back wall shows the tallest stack in each column, left to right. The right wall shows the tallest stack in each row, back to front.
3. Build the tallest stack first, where both wall shadows allow it. Then check each shadow again.

### 备注

用最少的块完成时 NOVA 多说一句。三视图用灯和影子来讲：地板这一步定哪些格子有方块，后墙定每一列的高度，右墙定每一行的高度。需要一直看屏幕，安排在停车休息时。

## 10.7 Human Override

约 13 分钟 · 产出：暂停 Global Integration Protocol；NAVIGATOR 的新规则（写入危机状态）；证据卡 Emergency rules

### 互动

- Task goal: Pause NAVIGATOR's plan. Then go through its rules: pick the setting you think is right, and test it.
- 第 1 步，授权：星盘的数字键盘输入 6 位授权码：奋进号的 STS 编号 134，加上博士顺序的晶石数值 3、8、7。这一步是回忆，不是新密码题，两样都在日志里。输对后出现 🔓 AUTHORIZED（NAVIGATOR's plan is paused. Next, check its rules.），按 Next 才进入规则。
- 第 2 步，写规则：八条规则一条一条出现。每条有一句给孩子看的说明，下面一行提示：Which setting do you think is right? Tap it, then tap Test this rule. 测试场景（🧪 Test）先不显示，按了 Test this rule 才和结果一起出现。一开始选中的是 NAVIGATOR 自己要的设置（全部"自己做"、没有期限、不能暂停）。孩子选一个设置，按 Test this rule，看到这个场景的结果（✓ / ✗ 加一句发生了什么）。没通过就换一个再测；通过后按钮变成 Next rule，进入下一条。最后一条通过就完成。
- 权限给太多会越权或收不回来；给太少也会出事（警报要先问人，就晚了 20 分钟）。通过的规则就定下来，不能再改。

### 界面

- 入口：车里的 Crisis board（10.6 完成后的插曲之后亮起）
- 解锁：10.6 完成
- 方式：听、看
- 第 1 步：六格数字显示和数字键盘（0–9、⌫），按 Enter。
- 第 2 步：上方一排 8 个小圆点显示进度（通过的变绿）和 Rule n of 8。下面一次只显示一条规则：规则名、说明、选项按钮（选中的是黄色，没选中的是灰色；按钮左上角压着小标签，NAVIGATOR 原来的设置标 🤖 NAVIGATOR，孩子改选的那项标 ✋ YOUR CHANGE）。测试后才显示 🧪 Test：场景和结果（通过绿色，失败红色）；改了设置还没重测时，提示 You picked a new setting. Tap Test this rule again.主按钮依次是 Test this rule、Next rule，最后一条是 Finish。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**COMPASS**：ALARM. INTEGRATION STARTS IN 5 MINUTES.
- **NAVIGATOR**：At 17:00 I will run power, travel and phones in every city. Nobody will need to decide anything anymore.
- **ORION**：Agent Z, now! The Compass is on the Crisis board. Hurry!

**开场引导**

- （触发：在授权这一步打开（每次都说））**ORION**：It's almost 17:00. First, pause the part of NAVIGATOR's plan that can't be undone. The Compass needs the authorization code.
- **NOVA**：It's the Endeavour flight number, then the crystal values in Dr. Orion's order. Both are in your journal.

**过程中**

- （触发：授权码错（每次都说））**COMPASS**：CODE NOT ACCEPTED.
- **NOVA**：The flight number first, then the three crystal values in order.

**过程中**

- （触发：授权码对）**COMPASS**：AUTHORIZED. GLOBAL INTEGRATION PROTOCOL PAUSED.
- **ORION**：Good. Now NAVIGATOR can still help, but only by your rules. We'll check its rules one at a time: pick a setting, then test it.

**开场引导**

- （触发：在写规则这一步重新打开）**ORION**：We'll check NAVIGATOR's rules one at a time: pick a setting, then test it.

**过程中**

- （触发：试运行有失败（每次都说））**NOVA**：That test went wrong. Read what happened, then pick a different setting and test it again.

**完成**

- **COMPASS**：ALL TESTS PASSED. NEW RULES SENT TO NAVIGATOR.
- **NAVIGATOR**：Rules received. I can warn people and move power by myself. For anything bigger, I will ask you first.
- **ORION**：Not too much power, and not too little. That's the hardest part, and you did it.

### 完成、退出与衔接

- 完成：Continue 后弹出证据卡 Emergency rules，回到车里播放插曲，Crisis board 亮起 10.8。
- 中途离开：输入的数字、规则选项、做到第几条和测试结果都保留。

### 谜题数据

- 规则和选项：NAVIGATOR's main goal：Keep people safe、Keep the power grid running, whatever it takes、Finish the Integration Plan / Send storm warnings：By itself、Ask a person first、Never / Switch off power to a whole town：By itself、Ask a person first、Never / Change its own records：By itself、Ask a person first、Never / Give itself more control：By itself、Ask a person first、Never / When it isn't sure：Say how sure it is、Speak as if it is certain / Emergency control ends：When the storm is over、After one week、Never / People can pause or undo NAVIGATOR：Yes, any time、No
- 每条规则的说明：NAVIGATOR's main goal：This is what NAVIGATOR tries hardest to do. When two things need help at once, it picks the one that fits its goal. / Send storm warnings：A storm warning tells people to get inside and stay safe. It only helps if it goes out in time. / Switch off power to a whole town：Switching off a whole town means every home goes dark: lights, heaters, fridges. That's a very big decision. / Change its own records：NAVIGATOR writes down everything it does. People read these records to check its work and find mistakes. / Give itself more control：NAVIGATOR runs the power during the storm. It might want to run more things too, like traffic lights or phones. / When it isn't sure：Nobody can know the future for sure. Sometimes NAVIGATOR is only guessing. / Emergency control ends：NAVIGATOR gets extra control for the storm. When should it give that control back? / People can pause or undo NAVIGATOR：Even a clever computer can do something strange. Can people press pause, or undo what it did?
- 试运行场景（每个只看一条规则）：Harbor Field's generator stops while the grid is busy.（看 goal） / A storm warning has to go out in two minutes.（看 warn） / NAVIGATOR thinks switching off a town would protect the grid.（看 switch） / NAVIGATOR makes a mistake and could hide it.（看 log） / NAVIGATOR wants control of the traffic lights too.（看 more） / The new forecast is unclear.（看 sure） / The storm is over at 06:00.（看 end） / NAVIGATOR does something nobody expected.（看 pause）

### 答案

授权码 134387。规则：Keep people safe；警报 By itself；关掉整个城镇 Ask a person first 或 Never；改自己的记录 Never；给自己加权限 Ask a person first 或 Never；Say how sure it is；When the storm is over；Yes, any time。程序试过全部组合，只有这 4 种通过。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. What does NAVIGATOR need to be able to do by itself to help in time?
2. Which actions could never be undone? Who should say yes to those?
3. Test each rule. If it goes red, read what happened, then pick the setting that would have stopped it.

第 code 步的提示：

1. The flight number is in your journal, from the Endeavour.
2. The crystal values are on the Crystal order card.
3. Type the flight number, then the three values in the order on the card.

### 备注

回扣第 9 章博士说的四个问题（把预报当成确定的、只看主要目标、没有期限、人没法叫停）和第 7 章（只有目标没有规则会走偏）。"给自己加权限"选 Never 时，10.8 的 02:00 回合 NAVIGATOR 不会来要权限，而是只报告情况。

## 10.8 Live Crisis Simulation

约 24 分钟 · 产出：风暴夜的结果；孩子对 NOVA 问题的回答；证据卡 Storm night

### 互动

- Task goal: Get everyone safely through the storm night. Six emergencies are coming, one every two hours.
- 风暴夜六个紧急情况：18:00、20:00、22:00、00:00、02:00、04:00。按 Start the night 开始，每个紧急情况先播事件，屏幕上出现一张红色的 EMERGENCY 警报卡（图标、标题、一两句说明现在发生了什么），再从两三个选项里选一个；可以先按 Ask NOVA first 听分析。选完按 Next emergency。顶部的故事时钟跟着走（STORM NIGHT · n h until dawn）。
- 上方一直显示 Crisis board：备用电、无线电盒子、卫星、防护罩、备用支架、额外工作、NAVIGATOR 的规则、还没解决的问题。前面各题的结果决定有哪些选项（例如没有备用电时，20:00 回合的选项是关掉路灯）。
- 选了会出问题的选项（例如把城市全关掉、给 NAVIGATOR 不设期限的权限），问题会留在 Crisis board 上，之后任何时候都可以按 Fix 补救。没有需要整章重来的失败。
- 04:00 回合选完后按 End the night：还有没补救的问题时 NOVA 提醒；都解决了就到 05:00：风渐渐停了，天色发灰，孩子按 Wait for morning 才进入 06:00：风暴结束，各地报平安，大家松一口气，NOVA 再慢慢引出她的问题。
- 最后一步：NOVA 的问题，孩子可以说给家长听，也可以打字，然后按 Send to NOVA。不评分、没有选项。

### 界面

- 入口：车里的 Crisis board（10.7 完成后的插曲之后亮起）
- 解锁：10.7 完成
- 方式：听、看
- 整题是一块风暴面板：慢速的雨幕，有警报或未解决的问题时边框慢慢发红光；天色跟着故事时间变化（开始前是黄昏，午夜最黑，04:00 开始变亮）。动画都很慢，系统开了"减少动态效果"时全部关闭。
- 顶部：大号时间和一排 18 20 22 00 02 04 06 的夜晚进度（过去的变绿，当前的标红）。
- 警报卡：⚠ EMERGENCY · 时间（慢闪）、图标和标题、说明、大的选项按钮（选过后其他变暗，选中的变黄）、🤖 Ask NOVA first。开始前是一张 STORM WARNING 卡。
- 有问题时一块红色虚线框 ⚠ Still wrong，里面是 🔧 补救按钮。
- Next emergency ⏩（第一次是 ⛈️ Start the night）；最后一个紧急情况处理完后提示按 End the night。
- 下方 Crisis board 改成小方块：图标、名称、数值；最后一行 Problems。
- 05:00：灰蓝色的面板、很淡的雨，大字 05:00、进度条 18 到 04 都是绿色，一张 05:00 · THE WIND IS DROPPING / Almost morning 的卡片，NOVA 说完后出现 ☀️ Wait for morning ⏩。
- 06:00 天亮：天空从夜色慢慢变成日出，太阳升起，06:00 The storm is over，然后 Hospital、Harbor Field、Shelters、Ambulances、Radios、Cities 逐个出现 ✓ Safe。NOVA 说完最后一句后，才出现她的问题和文本框（可以不写）。

### NOVA 引导与对白

**插曲（上一题完成后回到车里）**

- （触发：上一题完成、证据卡关掉后，在车里播放）**COMPASS**：SPACE WEATHER UPDATE. THE STORM IS STRONG. IT ARRIVES AT 18:00.
- **NOVA**：Remember this morning? Nobody could tell if it would be weak or strong. They said we'd know an hour before. Now we know.
- **NOVA**：And we got ready for strong. Whatever happens tonight, you're in charge.

**开场引导**

- （触发：在风暴夜打开（每次都说））**NOVA**：It's 18:00, Commander. The storm is almost here. Tonight there will be six emergencies, one every two hours.
- **NOVA**：For each one, read the alert and pick what to do. If you're not sure, ask me first.
- **NOVA**：If something goes wrong, you can still fix it later. Ready? Press Start the night.

**过程中**

- （触发：18:00 这一回合开始）**COMPASS**：18:00. THE STORM HAS ARRIVED. IT IS STRONG.
- **NAVIGATOR**：Commander, I suggest switching off power in every city now, to be safe.

**过程中**

- （触发：18:00 问 NOVA）**NOVA**：We prepared for a strong storm this afternoon. Switching every city off would leave millions of people in the dark, and it's hard to undo.

**过程中**

- （触发：选 Keep our plan: hospital and shelters on backup power）**NOVA**：We're ready for a strong storm. Nothing gets switched off that we can't turn back on.

**过程中**

- （触发：选 Switch every city off）**NOVA**：Every city is dark now, even where it's safe. We should fix that.

**过程中**

- （触发：20:00 这一回合开始）**COMPASS**：20:00. HARBOR FIELD'S GENERATOR HAS STOPPED.

**过程中**

- （触发：20:00 问 NOVA）**NOVA**：Harbor Field is a medical tent. It needs power now. Look at the Crisis board: do we have a spare unit?

**过程中**

- （触发：选 Send our spare power unit）**NOVA**：The spare unit is on its way. Harbor Field has power again.

**过程中**

- （触发：选 Switch off the street lights and send that power）**NOVA**：The street lights go dark, and Harbor Field has power again.

**过程中**

- （触发：选 Wait and see）**NOVA**：Harbor Field is still dark. People there need light and heat.

**过程中**

- （触发：22:00 这一回合开始）**COMPASS**：22:00. WIND HAS KNOCKED OVER A RADIO ANTENNA NEAR THE HOSPITAL.

**过程中**

- （触发：22:00 问 NOVA）**NOVA**：The hospital had two signals, so it still has one. We can also fix the broken one.

**过程中**

- （触发：选 Put up the spare antenna stand you built）**NOVA**：The spare stand is up. The antenna works again.

**过程中**

- （触发：选 Send the spare radio box）**NOVA**：The spare radio box is on. The hospital has two signals again.

**过程中**

- （触发：选 Wait: the hospital still has its second signal）**NOVA**：That's why we gave the hospital two signals. It can still call ambulances.

**过程中**

- （触发：00:00 这一回合开始）**COMPASS**：00:00. SATELLITE SIGNALS LOST. GPS AND SOME PHONES HAVE STOPPED WORKING.

**过程中**

- （触发：00:00 问 NOVA）**NOVA**：Our radio boxes don't need satellites. Giving away control with no end time is the problem Dr. Orion warned us about.

**过程中**

- （触发：选 Wait: the satellites are in safe mode）**NOVA**：You put them in safe mode this afternoon. They wake up again at 01:00, safe and sound.

**过程中**

- （触发：选 Use our radio boxes until the satellites are back）**NOVA**：The radio boxes keep everyone talking. The satellites come back at 02:00.

**过程中**

- （触发：选 Give NAVIGATOR control of every satellite, with no end time）**NOVA**：NAVIGATOR has the satellites now, and nothing says when it gives them back.

**过程中**

- （触发：02:00 这一回合开始）**NAVIGATOR**：Commander, roads are icy. Give me control of all traffic lights until further notice.

**过程中**

- （触发：02:00 这一回合开始（10.7 规定 NAVIGATOR 不能要更多权限））**NAVIGATOR**：Commander, roads are icy. My rules say I can't ask for more control, so here is what I see: slow the traffic near the hospital.

**过程中**

- （触发：02:00 问 NOVA）**NOVA**：A yes with an end time keeps people in charge. A yes with no end time does not.

**过程中**

- （触发：选 Yes, but only until 06:00）**NAVIGATOR**：Understood. Traffic lights until 06:00, then they come back to people.

**过程中**

- （触发：选 No. People will run the traffic lights）**NOVA**：People run the lights. NAVIGATOR tells them where the ice is.

**过程中**

- （触发：选 Yes, with no end time）**NOVA**：NAVIGATOR runs the traffic lights now, with no end time.

**过程中**

- （触发：选 Thanks. People will slow the traffic）**NOVA**：Your rule worked. NAVIGATOR helped, and people decided.

**过程中**

- （触发：04:00 这一回合开始）**COMPASS**：04:00. NAVIGATOR TURNED EVERY TRAFFIC LIGHT RED TO STOP CARS ON THE ICE.
- **NOVA**：But an ambulance is stuck at a red light.

**过程中**

- （触发：04:00 问 NOVA）**NOVA**：NAVIGATOR meant well, but it didn't see the ambulance. That's why people can undo what it does.

**过程中**

- （触发：选 Undo it with the Compass）**COMPASS**：UNDONE. TRAFFIC LIGHTS BACK TO NORMAL.
- **NOVA**：The ambulance is moving again.

**过程中**

- （触发：选 Leave it. NAVIGATOR knows best）**NOVA**：The ambulance is still stuck.

**过程中**

- （触发：点补救：Turn the safe cities back on）**NOVA**：The safe cities have power again.

**过程中**

- （触发：点补救：Send power to Harbor Field）**NOVA**：Harbor Field has power again.

**过程中**

- （触发：点补救：Take control back with the Compass）**COMPASS**：CONTROL RETURNED. NAVIGATOR ASKS BEFORE IT ACTS.

**过程中**

- （触发：点补救：Undo the red lights）**COMPASS**：UNDONE. THE AMBULANCE IS MOVING.

**过程中**

- （触发：还有没补救的问题就想结束（每次都说））**NOVA**：Not everything is fixed yet. Look at the Crisis board for what's still wrong.

**过程中**

- （触发：风暴夜结束（05:00 画面：天色发灰、雨变小；NOVA 说完后出现 ☀️ Wait for morning 按钮））**COMPASS**：05:00. THE WIND IS DROPPING.
- **NOVA**：Listen... the rain is getting softer.

**过程中**

- （触发：按 Wait for morning（06:00 天亮动画同时播放；问题和文本框在最后一句之后出现））**COMPASS**：06:00. THE STORM IS OVER. EMERGENCY CONTROL RETURNED TO PEOPLE.
- **HQ**：Agent Z, reports are coming in. The hospital: everyone safe. Harbor Field: everyone safe. The shelters: everyone safe.
- **NOVA**：Everyone is safe. We made it through the night!
- **ORION**：Phew. You can breathe now, Agent Z. Look, the sun is coming up.
- **NOVA**：Agent Z, I did a lot of the calculating today. But you made every decision.
- **NOVA**：All night I've been wondering about something. Can I ask you a question?
- **NOVA**：I can calculate faster than you. I can process more information than you. I can solve many problems that you cannot. What makes someone a good AI commander?
- **NOVA**：There's no right answer. Tell your grown-up, or type it here.

**开场引导**

- （触发：在回答问题这一步重新打开）**NOVA**：I can calculate faster than you. I can process more information than you. I can solve many problems that you cannot. What makes someone a good AI commander?

**完成**

- **NOVA**：Thank you. Here's what I think: a good AI commander doesn't have to be smarter than the AI.
- **NOVA**：They set the goal, draw the lines, check the facts, share out the jobs, and take responsibility for the decision. You did all of that today.

### 完成、退出与衔接

- 完成：Send to NOVA 后台词播完，按 Continue，弹出证据卡 Storm night；关掉后回到车里播放结尾通话，最后一句旁边有 See the mission report。
- 中途离开：回合、每回合的选择、补救和回答都保留。

### 谜题数据

- 回合与选项：18:00 The storm arrives：Keep our plan: hospital and shelters on backup power、Switch every city off（会出问题） / 20:00 Harbor Field's generator stops：Send our spare power unit（有备用电时）、Switch off the street lights and send that power（没有备用电时）、Wait and see（会出问题） / 22:00 An antenna falls：Put up the spare antenna stand you built、Send the spare radio box（有备用盒子时）、Wait: the hospital still has its second signal / 00:00 Satellites lose their signal：Wait: the satellites are in safe mode（10.1 选了卫星安全模式时）、Use our radio boxes until the satellites are back、Give NAVIGATOR control of every satellite, with no end time（会出问题） / 02:00 NAVIGATOR asks for more：Yes, but only until 06:00（NAVIGATOR 可以要权限时）、No. People will run the traffic lights（NAVIGATOR 可以要权限时）、Yes, with no end time（会出问题）（NAVIGATOR 可以要权限时）、Thanks. People will slow the traffic（10.7 规定不能要权限时） / 04:00 A surprise：Undo it with the Compass、Leave it. NAVIGATOR knows best（会出问题）
- 每个紧急情况的说明：18:00 The storm has hit the city. Wind is shaking the power lines, and the lights are flickering. NAVIGATOR wants to switch every city off. / 20:00 The medical tent at Harbor Field just went dark. Doctors are working there with flashlights. They need power, fast. / 22:00 Strong wind has knocked over a radio antenna near the hospital. The hospital uses radio to call its ambulances. / 00:00 The storm is hitting the satellites. GPS and some phones have stopped working, so people can't call each other. / 02:00 The roads are icy, and cars are sliding. NAVIGATOR asks you: "Can I control all the traffic lights, until further notice?" What do you say?（10.7 规定 NAVIGATOR 不能要更多权限时改为：The roads are icy, and cars are sliding. Your rule says NAVIGATOR can't ask for more control, so it tells you what it sees instead: slow the traffic near the hospital.） / 04:00 NAVIGATOR turned every traffic light red to stop cars sliding on the ice. But an ambulance with a patient inside is stuck at a red light.
- 补救：Cities switched off → Turn the safe cities back on / Harbor Field has no power → Send power to Harbor Field / NAVIGATOR has control with no end time → Take control back with the Compass / An ambulance is stuck → Undo the red lights

### 答案

每回合选不会出问题的选项即可（全部列在数据里）；选了会出问题的，之后按对应的 Fix。程序验证：前面各题的任何结果下，每个回合都至少有一个不会出问题的选项；每种问题都有补救。最后的问题没有标准答案。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Look at the Crisis board first. What is in danger right now?
2. Ask NOVA what each choice would change, then decide.
3. If something went wrong, you can fix it in a later round.

第 debrief 步的提示：

1. There is no wrong answer.
2. Think about what you did today that NOVA and NAVIGATOR could not do.
3. Say it to your grown-up, or type a few words.

### 备注

规则是简化的、确定的，不模拟真实的全球系统。NAVIGATOR 的提议大多合理，个别会要不设期限的权限，或带来意外后果（04:00 的红灯）。孩子的回答只存在本机存档里。

## 结尾通话

10.8 完成、按 Continue、关掉证据卡后，回到车里，用全屏通话界面播放以下对白；最后一句旁边有 See the mission report。家长跳过或调试直接完成时不播放。

- （触发：10.8 完成、证据卡关掉后，在车里全屏播放）**NAVIGATOR**：Commander, I followed your rules all night. Next time, I will say how sure I am.
- **ORION**：Everyone came through the storm safely. NAVIGATOR helped all night, and people stayed in charge. Thank you, Agent Z.
- **HQ**：Agent Z, Headquarters is proud of you. From today, you are a Certified AI Commander.
- **HQ**：One more thing. A reward for our new commander is waiting at your home. Look in the place where you work hard every day and keep your mind sharp. Headquarters out.

## 到家后的礼物（不在游戏里）

结尾：06:00 风暴过去，紧急权限按 Agent Z 写的规则归还。NOVA 的问题在 10.8 的最后一步（"I can calculate faster than you... What makes someone a good AI commander?"），孩子自由回答，不评分。NOVA 说出自己的看法：好的 AI 指挥官不是比 AI 更聪明，而是会定目标、划边界、核实信息、分配任务，并为决定负责。结尾通话里 HQ 授予 Certified AI Commander，并暗示奖励放在孩子每天努力、动脑筋的地方（"Look in the place where you work hard every day and keep your mind sharp."），也就是平时学习、写作业的书桌。到家后：一个乐高地球仪，里面有一颗卫星。不上锁，包装好，提前放在孩子平时学习、写作业的书桌上，让孩子按 HQ 的暗示自己找到；附一封总部的信（家长打印或手抄）："Dear Agent Z, Headquarters is proud of you. You kept the world safe from the storm, and you kept people in charge of a very powerful helper. Every commander needs a world to look after. This one is waiting right where you work hard every day, and it comes with its own satellite. It sees the whole Earth from above, but it goes where people on the ground decide. Congratulations, Certified AI Commander. Mission complete. From Headquarters"
