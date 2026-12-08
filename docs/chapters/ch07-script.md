# 第七章 LIFE: The Balance of Nature（游戏剧本）

12/25 周五（圣诞节） · Puerto Vallarta · 2 道主要任务 · 约 25 分钟

> 本文件是第七章的剧本（家长已审阅定稿），给人读，也给 AI 实现用。程序用的数据在 `content/ch07/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch07-ui-spec.md`，美术需求见 `docs/art/ch07-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

圣诞节，邮轮停靠 Puerto Vallarta。总部来电：最后一个信号 LIFE 来自海湾里的海。星盘需要知道海里真正有什么，今天孩子去浮潜，就是星盘的眼睛。场景是游戏里的 Puerto Vallarta 海边：浮潜船、海滨步道 Malecón 上的海马雕像、码头上的鹈鹕。和第 5、6 章一样，白天去看，晚上回船再解题。两道题都从 Items 里的星盘打开，7.1 做完接着 7.2。第 5 章的 EARTH 晶石和第 6 章的 TIME 晶石作为开局证据带进本章日志。

- **HQ**：Merry Christmas, Agent Z! Welcome to Puerto Vallarta.
- **HQ**：Your Star Compass has found the last signal: LIFE. It comes from the sea in the bay.
- **HQ**：The Compass needs to know what really lives in the sea. Today, you are its eyes.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：Snorkelling! Look closely at everything, but don't touch. Tonight, open the Star Compass from your Items and tell it what you saw.

## 结构与入口

一个场景：游戏里的 Puerto Vallarta 海边。热点：浮潜船、海滨步道 Malecón 上的海马雕像、码头上的鹈鹕。两道题都从 Items 里的星盘打开，7.1 做完接着做 7.2。开局日志里已经有第 5 章的 EARTH crystal 和第 6 章的 TIME crystal。

```
海边  Items → 星盘：7.1 去浮潜了吗（没去：NOVA 说看什么，晚上再来；去不了：礁石插图）→ 观察卡 → 7.2 礁石模型 → 目标发给 NOVA → Plan A 一天天看 → 加规则 → Plan C → LIFE 晶石 → Global Integration 计划摘要
```

### 物件台词

- （触发：点浮潜船（场景））**NOVA**：Our snorkel boat! Look closely at the sea life today. Tonight, open the Star Compass and tell it what you saw.
- （触发：点海马雕像（场景））**NOVA**：A seahorse statue on the Malecón, the long walk by the sea. Fun to see, but not a clue.
- （触发：点鹈鹕（场景））**NOVA**：Pelicans! They dive into the sea to catch small fish.

### 物件上的文字

- Items 里的星盘：Pointing at the sea in the bay. Two crystals are in. One socket is still empty.（7.2 后：All three crystals are in the Compass.）

### 已解决卡片上的内容

- 7.1 Marine Observation：You told the Star Compass what you really saw in the sea.
- 7.2 Protect the Ecosystem：NOVA's first plan followed the goal, and the reef went wrong. With the right rules, Plan C kept every living thing above its safe line. The LIFE crystal is the Directive key. Value 3, ID 2E-4.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Three crystals, and one big plan. Tomorrow, we're at sea.
2. **NOVA**：Open the Star Compass from your Items and tell it what you saw in the sea.
3. **NOVA**：The reef model is waiting. Open the Star Compass from your Items.

### 结案报告

- 总结：You told the Star Compass what you really saw in the sea. In the reef model, NOVA followed one goal and the reef went wrong, until you gave it the right rules. The LIFE crystal went into your Star Compass, and all three crystals are collected. It also opened part of a file: NAVIGATOR's Global Integration plan for December 28. The rest is still locked.
- 三条证据：LIFE crystal / Reef simulation / Global Integration plan
- 下一个任务：Tomorrow at sea: two requests are waiting.（任务简报见 `content/campaign.json` 第八章的 `briefing`）
- 结案页按钮：Back to the bay

## 7.1 Marine Observation

约 10 分钟 · 产出：观察记录（Agent Z's sea notes）；星盘打开礁石模型

### 互动

- Task goal: Tell the Star Compass what you really saw in the sea.
- 入口：Items 里的星盘（Open）。星盘屏幕显示 LIFE CRYSTAL. SEA OBSERVATION NEEDED.
- 第 1 步（实地）：和 5.1、6.1 一样先问 Have you been snorkelling yet? 三个按钮：Yes, I have! / Not yet / We couldn't go。选 Not yet 时 NOVA 说去看什么、不要碰海里的东西，题目停在这一步，晚上再从星盘进来；选 We couldn't go 时星盘打开一张礁石插图，孩子看图来记录。
- 第 2 步（观察卡）：三个问题，每题有一排选项卡片，可以多选：What did you see? / What were they doing? / Where were they? 每题至少选一项后，底部按钮 Send to the Star Compass 才能按。
- 没有对错：任何真实的记录都算完成。"The water was too cloudy to see much" 和 "I couldn't tell" 也是真实的记录。
- 发送后：星盘保存观察记录，打开礁石模型，直接进入 7.2。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 第 1 步：一个问题和三个大按钮（Yes, I have! / Not yet / We couldn't go）；这一步不显示底部按钮。
- 第 2 步：三个问题，每题一排选项卡片，选中的卡片有明显的选中状态；选 We couldn't go 时上方显示礁石插图（可以收起）；底部按钮 Send to the Star Compass，三题都选了才能按，旁边写一句 Answer all three questions.

### NOVA 引导与对白

**开场引导**

- （触发：在第 1 步时打开（每次都说））**COMPASS**：LIFE CRYSTAL. SEA OBSERVATION NEEDED.
- **NOVA**：Have you been snorkelling yet?

**过程中**

- （触发：选 Yes, I have!）**NOVA**：Great! Tell the Compass what you really saw. Not what you think should be there.

**过程中**

- （触发：选 Not yet（每次都说，题目停在第 1 步））**NOVA**：Then have fun out there! Look closely, but don't touch anything in the sea. Tonight, open the Star Compass and tell it what you saw.

**过程中**

- （触发：选 We couldn't go）**NOVA**：That's okay. The Compass has a picture of a reef. Look at it closely, then fill in the card.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Answer all three questions about what you saw.

**完成**

- **COMPASS**：OBSERVATION SAVED. REEF MODEL READY.
- **NOVA**：Great notes! Real scientists write down what they really see, even "the water was cloudy".

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入海边场景。Items 里的星盘有红点和 Open 按钮。
- 第 1 步选 Not yet 时题目停在第 1 步，关掉星盘去浮潜；回来后从 Items 打开星盘会再问一次。
- 完成：按 Send to the Star Compass 后弹出证据卡 Agent Z's sea notes，不回场景，直接进入 7.2。
- 中途离开：已经到达的步骤和选好的卡片都保留。

### 谜题数据

- 观察卡（游戏内文字）：What did you see?（A group of small fish、A big fish、Sea urchins、Coral or rocks、Seaweed、A sea turtle、Seabirds、The water was too cloudy to see much） / What were they doing?（Swimming together、Hiding、Eating、Resting、I couldn't tell） / Where were they?（Near rocks、Over sand、In open water、Near the surface、I couldn't tell）
- 备用礁石插图上画的东西（需要 Codex 画）：A group of small fish swimming together near the rocks / One big fish in open water / Sea urchins on the rocks / Seaweed growing on the rocks / A pelican diving near the surface。插图上不写文字标签。
- 真实情况（出发前请家长核对）：Puerto Vallarta 常见的浮潜地点是海湾里的 Los Arcos 海洋保护区（坐船去）；能看到的通常有成群的小热带鱼、海胆、礁石，有时有海龟和鹈鹕。海滨步道 Malecón 上有一座骑海马的雕像（El Caballito）。

### 答案

没有唯一答案：三个问题各至少选一项就完成。选什么都算对。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Think about the first thing you noticed in the water.
2. Was anything moving in a group, or hiding?
3. Pick at least one answer for each question. "I couldn't tell" is a real answer too.

### 备注

这道题练的是：如实记录看到的东西，不写"应该看到的"。不要求看到任何特定生物，看不清也算。没有任何任务要求在海里做事、碰东西或捡东西。现场去不了时，礁石插图是完整的离线备用方案。

## 7.2 Protect the Ecosystem

约 15 分钟 · 产出：LIFE 晶石（Directive Key，数值 3，识别码 2E-4）；礁石模拟的结论；Global Integration 计划摘要

### 互动

- Task goal: Help NOVA protect the reef.
- 第 1 步（看模型）：星盘上是一个简化的礁石模型，五种生物：海藻 Seaweed、海胆、小鱼、大鱼、海鸟。箭头表示谁吃谁。每种生物旁边有今天的数量和一条安全线（safe line），低于安全线就有危险。
- 第 2 步（下目标）：一张目标卡，写着 Goal: Protect the small fish.（目标是星盘给的，已经填好。）孩子按 Send to NOVA。
- 第 3 步（NOVA 出方案）：NOVA 给出 Plan A：今天把大鱼和海鸟都移走，因为它们吃小鱼。
- 第 4 步（模拟）：五根柱子显示每种生物的数量，每根柱子上画着安全线。孩子按 Next day 一天一天往下看（也可以按 Skip to day 10），不会自动播放。NOVA 在几个关键的日子说一句发生了什么。Plan A 的结果：小鱼头两天变多；第 3 天海藻跌破安全线；第 5 天海藻几乎没了；到第 10 天小鱼只剩 7 条，远低于安全线。
- 第 5 步（加规则）：第一次失败后出现四张规则卡，可以多选。孩子按 Update rules，NOVA 按规则出新方案，再模拟。可以反复试，不限次数。规则组合和结果见"谜题数据"。
- 第 6 步（成功）：第 10 天每种生物都在安全线以上，就算通过。星盘弹出 LIFE 晶石，接着恢复一份文件。

### 界面

- 入口：7.1 完成后同一界面接着做（之后也可以从 Items → 星盘进入）
- 解锁：7.1 完成
- 方式：看
- 上方：食物链图，五种生物的图标和吃的箭头；每种生物下面写今天的数量和安全线。
- 目标卡：Goal: Protect the small fish. 和按钮 Send to NOVA。发送后目标卡下面出现 NOVA 的方案卡（Plan A / B / C）。
- 图表：五根柱子，每根柱子上一条安全线，低于安全线的柱子变红；上方写 Day 0–10；按钮 Next day 和 Skip to day 10，不自动播放。
- 规则区（第一次失败后出现）：四张规则卡，可多选，选中状态明显；按钮 Update rules。NOVA 问要不要移走时，用对话区的两个选项按钮。

### NOVA 引导与对白

**开场引导**

- （触发：发出目标之前打开（每次都说））**NOVA**：The Compass used your notes to make a small model of the reef. Five living things.
- **NOVA**：The arrows show who eats whom. Each one has a safe line. Below it, they are in danger.
- **COMPASS**：GOAL: PROTECT THE SMALL FISH.
- **NOVA**：Send the goal to me, and I'll make a plan.

**过程中**

- （触发：第一次按 Send to NOVA）**NOVA**：Goal received: protect the small fish. Thinking...
- **NOVA**：Plan A: move the big fish and the seabirds away today. They eat the small fish, so the small fish will be safe.
- **NOVA**：Press Next day to see what happens.

**过程中**

- （触发：出 Plan A 时（之后几次））**NOVA**：Plan A: move the big fish and the seabirds away today. They eat the small fish, so the small fish will be safe.
- **NOVA**：Press Next day to see what happens.

**过程中**

- （触发：出 Plan B 时）**NOVA**：Plan B: move two big fish and two seabirds away each day. Rule 3 says only small changes.
- **NOVA**：Press Next day to see what happens.

**过程中**

- （触发：出 Plan C 时）**NOVA**：Plan C: build more hiding places in the coral for the small fish. Nobody is moved away.
- **NOVA**：Press Next day to see what happens.

**过程中**

- （触发：出 Plan C 时）**NOVA**：Plan C: build more hiding places in the coral for the small fish. Nobody is moved away.
- **NOVA**：Plan C doesn't move anyone away, so I don't need to ask.
- **NOVA**：Press Next day to see what happens.

**过程中**

- （触发：Plan A 第 1 天）**NOVA**：Day 1: more small fish already!

**过程中**

- （触发：Plan A 第 3 天）**NOVA**：Day 3: hmm, the sea urchins are growing fast. The seaweed is below its safe line.

**过程中**

- （触发：Plan A 第 5 天）**NOVA**：Day 5: the seaweed is almost gone. The sea urchins ate it.

**过程中**

- （触发：Plan A 第 10 天（每次都说））**NOVA**：Day 10: only 7 small fish left. They had nothing to eat. I followed the goal exactly, and it still went wrong.
- **NOVA**：Can you give me some rules? I'll make a new plan that follows them.

**过程中**

- （触发：Plan B 第 2 天）**NOVA**：Day 2: fewer big fish and seabirds now, and more small fish.

**过程中**

- （触发：Plan B 第 4 天）**NOVA**：Day 4: the sea urchins are growing. The seaweed is below its safe line.

**过程中**

- （触发：Plan B 第 10 天（每次都说））**NOVA**：Day 10: only 12 small fish left. Going slowly didn't help. The seaweed still ran out.
- **NOVA**：Can you give me some rules? I'll make a new plan that follows them.

**过程中**

- （触发：Plan C 第 1 天）**NOVA**：Day 1: the small fish are using the new hiding places.

**过程中**

- （触发：Plan C 第 5 天）**NOVA**：Day 5: everybody is above the safe line.

**过程中**

- （触发：同时选了规则 1 和 2，按 Update rules（每次都说））**NOVA**：Rule 1 says move away whatever eats the small fish. Rule 2 says keep everyone safe. I can't follow both. Take one away.

**过程中**

- （触发：选了规则 4（没有 2），按 Update rules；两个选项 Yes, go ahead / No, find another way）**NOVA**：Rule 4 says I have to ask you first. May I move the big fish and the seabirds away?

**过程中**

- （触发：规则里有 1，问的时候选 No（每次都说））**NOVA**：Rule 1 says I must move them away, but you said no. I can't follow both. Take a rule away.

**过程中**

- （触发：一张规则卡都没选就按 Update rules（每次都说））**NOVA**：Pick at least one rule, then press Update rules.

**完成**

- **NOVA**：Day 10: everybody is above the safe line, and there are more small fish than when we started. That's what you really meant, isn't it?
- **COMPASS**：LIFE CRYSTAL RECOVERED. 3 OF 3 CRYSTALS COLLECTED.
- **NOVA**：The last crystal! It's the Directive key: it holds the rules that every plan must follow.
- **COMPASS**：ARCHIVE FILE RECOVERED: GLOBAL INTEGRATION, DECEMBER 28. PARTS OF THE FILE ARE ENCRYPTED.
- **NAVIGATOR**：That is my plan. A big solar storm is coming. On December 28, I will help power, transport and communication all over the world work together, to keep people safe.
- **NOVA**：That sounds helpful.
- **NOVA**：But most of the file is still locked: how the plan works, who will be in charge, and how sure the storm forecast is.
- **NOVA**：Three crystals, and one big plan. Let's keep it in the journal.

### 完成、退出与衔接

- 入口：7.1 完成后同一界面接着做；中途离开后从 Items → 星盘进入。
- 模拟不限次数；每次失败 NOVA 都有回应。
- 完成：第 10 天全部在安全线以上后，弹出奖励卡 LIFE crystal（只给一次）和证据卡 Reef simulation、Global Integration plan；台词播完后，最后一句下面出现 See the mission report，点了显示 Mission 7 complete（按钮 Back to the bay）。
- 中途离开：选好的规则、当前方案和看到第几天都保留。

### 谜题数据

- 五种生物（游戏内名字，今天的数量 / 安全线，虚构单位）：Seaweed 60 / 30 / Sea urchins 20 / 8 / Small fish 40 / 20 / Big fish 10 / 5 / Seabirds 10 / 5
- 谁吃谁（游戏内文字）：Sea urchins eat seaweed. Small fish eat seaweed. Big fish eat sea urchins and small fish. Seabirds eat small fish.
- 规则卡（游戏内文字）：1. Move away anything that eats the small fish. / 2. Keep every living thing above its safe line. / 3. Make only small changes each day. / 4. Ask Agent Z before moving any animal away.
- 规则组合 → NOVA 的做法（16 种组合全部覆盖）：同时有 1 和 2 → NOVA 说两条规则冲突，要孩子去掉一条，不模拟；有 2、没有 1 → Plan C（这时有 4 也不用问，因为谁都不移走）；没有 2 → 移走的方案（有 3 是 Plan B，没有 3 是 Plan A）。没有 4 就直接模拟；有 4 时 NOVA 先问 May I move the big fish and the seabirds away?，孩子选 Yes → 模拟移走的方案，选 No → 有 1 时 NOVA 说规则 1 和你的回答冲突，没有 1 时改用 Plan C。
- 方案（游戏内文字）：Plan A: move the big fish and the seabirds away today. / Plan B: move two big fish and two seabirds away each day, a little at a time. / Plan C: build more hiding places in the coral for the small fish. Nobody is moved away.
- 每天的数量（海藻/海胆/小鱼/大鱼/海鸟，第 0 天到第 10 天）：Plan A：60/20/40/10/10 50/29/48/0/0 35/40/54/0/0 21/49/53/0/0 11/55/47/0/0 5/58/37/0/0 2/57/27/0/0 1/55/20/0/0 1/53/14/0/0 0/51/10/0/0 0/48/7/0/0 · Plan B：60/20/40/10/10 50/23/43/8/8 42/25/44/6/6 35/29/44/4/4 29/34/42/2/2 22/40/40/0/0 15/46/35/0/0 10/49/29/0/0 6/51/23/0/0 4/51/17/0/0 2/50/12/0/0 · Plan C：60/20/40/10/10 50/21/46/10/10 44/20/48/10/10 40/18/48/10/10 40/16/47/10/10 41/14/46/10/10 44/13/45/10/10 47/12/45/10/10 51/11/47/10/10 54/11/50/10/10 56/11/54/10/10
- 结果：Plan A 第 3 天海藻跌破安全线，第 10 天小鱼 7；Plan B 第 4 天海藻跌破安全线，第 10 天小鱼 12；Plan C 十天里全部在安全线以上，第 10 天小鱼 54。

### 答案

能通过的做法：规则里有 2、没有 1（3、4 可加可不加），共 4 种组合；或者规则里有 4、没有 1 和 2，并在 NOVA 问时选 No（3 可加可不加），共 2 种组合。这 6 种做法 NOVA 都会改用 Plan C。其他做法要么两条规则冲突，要么还是移走动物，模拟失败。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. NOVA did exactly what the goal said. What did the goal forget to say?
2. Look at the chart. What happened to the seaweed, and why?
3. Find a rule that would have stopped the seaweed from running out. Then run the simulation again.

### 备注

这是全剧主题的小型预演：只有一个目标、没有限制的 AI 会走偏，第 10 章写规则时会回到这里。题目里不提前讲这个道理。模拟结果是固定的表格，每次一样，家长和测试都能复现。动物是"移走"（move away），不说"杀死"。规则 4 让孩子体验"人来把关"：NOVA 先问，孩子说 No 也能通过。

## 章节出口

7.1 和 7.2 都完成后本章结束。孩子记下了在海里真正看到的东西。在礁石模型里，NOVA 只按"保护小鱼"这一个目标出方案，结果海藻被吃光，小鱼也饿死；孩子给 NOVA 加了规则，NOVA 改用 Plan C，十天里每种生物都在安全线以上。LIFE 晶石放进星盘的第三个插槽（Directive Key，数值 3，识别码 2E-4），三枚晶石集齐。星盘随即恢复了一份文件的一部分：NAVIGATOR 12 月 28 日的 Global Integration 计划。NAVIGATOR 说太阳风暴要来，它会协调全世界的电力、交通和通讯来保护大家。计划听起来是好事，但怎么执行、谁来负责、风暴预测有多可靠，都还加密着。
