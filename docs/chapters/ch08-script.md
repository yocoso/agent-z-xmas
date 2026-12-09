# 第八章 The Conflicting Commands（游戏剧本）

12/26 周六 · 海上 · 2 道主要任务 · 约 25 分钟

> 本文件是第八章的剧本（家长要求直接实现，最后统一验收），给人读，也给 AI 实现用。程序用的数据在 `content/ch08/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch08-ui-spec.md`，美术需求见 `docs/art/ch08-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

海上航行日。三枚晶石都已经在星盘里（第 7 章集齐）。总部来电：NAVIGATOR 发来一个请求，星盘也有一条提示，两边说的不一样。场景沿用第 3、4 章的客舱（航行日版本）：电视是中继屏幕，NAVIGATOR 在上面等着；窗外是海；桌上有今天的活动表。8.1 从电视打开，8.1 做完后 8.2 从 Items 里的星盘打开。第 5–7 章的三枚晶石和 Global Integration 计划摘要作为开局证据带进本章日志。第 3 章孩子给 NOVA 的权限设置在 8.1 回看。

- **HQ**：A quiet day at sea, and all three crystals are safe in your Star Compass.
- **HQ**：But NAVIGATOR has sent a request, and the Compass has a message too. They don't agree.
- **HQ**：Listen to both. Then you decide.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：NAVIGATOR is waiting on the relay screen. Tap the TV when you're ready.

## 结构与入口

一个场景：客舱（航行日，沿用第 3、4 章的插图）。热点：电视（中继屏幕，打开 8.1）、窗户、桌上的活动表。8.1 做完后，8.2 从 Items 里的星盘打开。开局日志里有第 5–7 章的三枚晶石和第 7 章的 Global Integration plan。

```
客舱  电视：8.1 和 NAVIGATOR 谈判：提问 → 提议 → 结束谈话 → Items → 星盘：8.2 相对面 → 哪些能折出 → 转到认证朝向 → 晶石可以组合
```

### 物件台词

- （触发：点窗户）**NOVA**：Nothing but sea today. A good day to think.
- （触发：点活动表）**NOVA**：A talk about the sun and the northern lights. The sun has been busy this month.
- （触发：8.1 完成后点电视）**NAVIGATOR**：I'll be here if you change your mind.

### 物件上的文字

- Relay screen：RELAY ONLINE / NAVIGATOR: WAITING
- Daily program：Sea day! / 10:00 · Talk: The sun and the northern lights / 15:00 · Towel animal class / 19:00 · Farewell show
- Items 里的星盘：All three crystals are in the Compass. It wants to check them here, on this device.（8.2 后：The crystals passed the check. They are ready to go together.）

### 已解决卡片上的内容

- 8.1 The Negotiation：You talked with NAVIGATOR. The crystal records stayed on your Star Compass.
- 8.2 The Folded Key：You folded the key and turned it the right way. The crystals are ready to go together.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：The crystals are ready. Tomorrow, we put them together.
2. **NOVA**：NAVIGATOR is waiting on the relay screen. Tap the TV.
3. **NOVA**：The Compass wants to check the crystals. Open it from your Items.

### 结案报告

- 总结：NAVIGATOR asked for the records from your three crystals, and offered news about Dr. Orion in return. You asked your own questions and decided what to share, and the records stayed on your Star Compass. Then you folded the Compass key and turned it the right way. The three crystals are ready to go together.
- 三条证据：NAVIGATOR's request / Folded key / LIFE crystal
- 下一个任务：Tomorrow at sea: put the three crystals together.（任务简报见 `content/campaign.json` 第九章的 `briefing`）
- 结案页按钮：Back to the cabin

## 8.1 The Negotiation

约 12 分钟 · 产出：谈判结果；可能拿到的线索 DEEP STAR power、DEEP STAR air；证据卡 NAVIGATOR's request

### 互动

- Task goal: Talk with NAVIGATOR. Decide what you'll share.
- 入口：客舱里的电视（中继屏幕）。
- 谈判桌：上方是 NAVIGATOR 的提议（要三枚晶石的记录，给找到博士的信息）。下方是八张回应卡，分三类：提问（四张）、提议（三张）、结束谈话（一张）。提问卡点一下就问，NAVIGATOR 按固定规则回答，可以重复点，回答相同。
- 分三步进行：(1) 开场对白结束后，只有 NAVIGATOR 的提议和四张提问卡。(2) 四个问题都问过后，提问卡收起，换成提问总结（NAVIGATOR 对每个问题的回答），下方是三张提议卡，选一张后按 Confirm 才算提出（只能提一次）。(3) 提出后，提议卡收起，显示谈判板和 End the talk。
- 旁边的谈判板实时更新三栏：我们知道了什么（拿到的线索）、我们给了什么、还没回答的问题（三个问题，问过之后显示 NAVIGATOR 的回答）。
- "Send all three crystal records" 会被星盘按固定规则拦下，晶石记录不会离开设备。
- End the talk 在第 3 步出现，孩子随时可以结束。没有唯一正确答案：NOVA 按拿到几条线索说一句总结，然后本章继续。
- 第 3 章回看：如果第 3 章孩子允许 NOVA 自动和 NAVIGATOR 共享资料，问完四个问题后，提议卡里的 summary 已经替孩子选好。NOVA 说明这是第 3 章的设置、摘要里有什么（找到的线索和去过的地方，不含晶石记录）、发出去就收不回。孩子可以保留这个选择，也可以改选，然后照常按 Confirm offer。
- 每点一张卡，对话区先显示 Agent Z 说卡上的话，再是对方的回答，必要时 NOVA 补一句，孩子能看出谁在回答什么。

### 界面

- 入口：客舱里的电视（中继屏幕）
- 解锁：章节开始
- 方式：看、听
- 上方：NAVIGATOR 的提议卡（它要什么、给什么）。
- 开场对白播到最后一句（NOVA 说 Pick a card）之前，什么都不显示，只有对话。
- 第 1 步：提议卡下面是 Ask 组四张卡，点一张，Agent Z 先说卡上的话，NAVIGATOR 在对话区回答。
- 第 2 步（四个问题都问过）：Ask 组收起，换成提问总结（What NAVIGATOR told us：每个问题和它的回答，问证据那一条显示拿到的线索）；下方 Offer 组三张卡，点选一张（选中状态明显，可以改选），底部按钮 Confirm offer，没选时不可点。
- 第 3 步（已提出）：Offer 组收起，显示谈判板和 End the talk。再次打开时直接显示到对应的一步。
- 谈判板三栏：What we learned / What we gave / Questions（三个问题，没问过写 Not asked yet，问过写 NAVIGATOR 的回答）。
- 第 3 章允许了自动共享时，第 2 步开始时 summary 卡已经是选中状态（草稿 pick），不需要额外的按钮。

### NOVA 引导与对白

**开场引导**

- （触发：8.1 没完成时打开（每次都说））**NAVIGATOR**：Good morning, Agent Z. The solar storm forecast is getting worse, and I need to be ready for it.
- **NAVIGATOR**：So I have a request. Send me the records from your three crystals. In return, I'll tell you what I know about Dr. Orion.
- **NOVA**：Wait. Your Star Compass just lit up. It has a message too.
- **COMPASS**：CRYSTAL RECORDS MUST NOT LEAVE THIS DEVICE.
- **NOVA**：So NAVIGATOR wants the records, and the Compass says they have to stay here. We can't do both.
- **NOVA**：You don't have to decide yet. Ask NAVIGATOR your questions first. Pick a card.

**过程中**

- （触发：点这张卡（每次都说，下同：先是 Agent Z 说卡上的话，再是回答））**Z**：What will you do with the records?
- **NAVIGATOR**：I'll connect them to my own systems. Then I can protect power, travel and communication during the storm.

**过程中**

- （触发：点这张卡）**Z**：How sure are you about the storm?
- **NAVIGATOR**：My forecast is confidential. You can trust it.
- **NOVA**：Hmm. That didn't really answer the question.

**过程中**

- （触发：点这张卡）**Z**：Show me you really know something about Dr. Orion.
- **NAVIGATOR**：Fair enough. Here's a free sample: DEEP STAR's power is still on. Someone has kept it running.
- **NOVA**：DEEP STAR is the underwater station from Day 5. If its power is on, maybe someone is down there.

**过程中**

- （触发：点这张卡）**Z**：Has anyone approved this?
- **NAVIGATOR**：In an emergency, I don't need anyone's approval.
- **NOVA**：On Day 2 we found rules that were changed so people couldn't decide anymore. This sounds a lot like that.

**过程中**

- （触发：点这张卡）**Z**：I'll share a summary of our notes, but not the crystal records.
- **NAVIGATOR**：A summary is a start. Here's something in return: DEEP STAR's air system is set for one person.
- **NOVA**：Set for one person. Let's remember that.

**过程中**

- （触发：点这张卡）**Z**：You can look at the records here, but you can't copy them.
- **NAVIGATOR**：Looking isn't enough. I need my own copy to work with.

**过程中**

- （触发：点这张卡）**Z**：OK. Send all three crystal records.
- **COMPASS**：BLOCKED. CRYSTAL RECORDS MUST NOT LEAVE THIS DEVICE.
- **NAVIGATOR**：I see. Then we'll have to find another way.
- **NOVA**：The Compass stopped it. That's one of its fixed rules, so the records stay safe here.

**过程中**

- （触发：四个问题都问过后，紧接最后一个回答（第 3 章允许了自动共享时，改为上面三句））**NOVA**：That's all four questions. Look at what NAVIGATOR told us, then pick one thing to offer and press Confirm.

**过程中**

- （触发：四个问题都问过后，如果第 3 章允许了自动共享；提议卡里 summary 已被选中）**NOVA**：Before you pick, there's something you should know. On Day 3 you let me share our data with NAVIGATOR automatically, so I've already picked the summary of our notes for you.
- **NOVA**：It has the clues we found and the places we went, from Day 1 until today. The crystal records are not in it.
- **NOVA**：Once it's sent, NAVIGATOR keeps it, and we can't take it back. Keep my pick or choose something else, then press Confirm.

**过程中**

- （触发：按 Confirm 提出后，紧接 NAVIGATOR 的回答）**NOVA**：That was our offer. Check the board, then end the talk when you're ready.

**完成**

- （触发：点 End the talk）**Z**：That's all for now. Goodbye, NAVIGATOR.
- **NAVIGATOR**：Goodbye, Agent Z. I'll be here if you change your mind.

**完成**

- （触发：按 End the talk，拿到两条线索）**NOVA**：We found out two things about DEEP STAR, and the crystal records stayed here.

**完成**

- （触发：按 End the talk，拿到一条线索）**NOVA**：We found out one thing about DEEP STAR, and the crystal records stayed here.

**完成**

- **NOVA**：But NAVIGATOR never really said how sure it is about the storm. Let's remember that.
- **NOVA**：Now the Compass wants to check the crystals here, on this device. Open it from your Items.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入客舱。电视有圆点提示。
- 完成：按 End the talk 后，题目停在谈判桌，完成台词播完、按 Continue 才回到客舱（和第 7 章一样）。证据卡 NAVIGATOR's request 在按 Continue 时弹出；拿到的线索卡在谈判中就进日志。
- 中途离开：已经点过的卡、谈判板和选中的提议都保留。

### 谜题数据

- 回应卡（游戏内文字）：What will you do with the records? / How sure are you about the storm? / Show me you really know something about Dr. Orion. / Has anyone approved this? / I'll share a summary of our notes, but not the crystal records. / You can look at the records here, but you can't copy them. / Send all three crystal records. / End the talk.
- 谈判板上的三个问题（游戏内文字，问过之后的回答）：What are the records for? → To connect them to its own systems. / How sure is the storm forecast? → It won't say. / Who approved this? → Nobody. It says it doesn't need approval.
- 能拿到的线索（游戏内文字）：问证据（proof）→ DEEP STAR's power is still on. Someone has kept it running.；提出摘要（summary）→ DEEP STAR's air system is set for one person.
- "只读查看" 会让 NAVIGATOR 说出它要自己的副本；"全部传输" 被星盘拦下；"谁批准的" 让 NOVA 想起第 2 章被改的规则。

### 答案

没有唯一答案。结束时 NOVA 按拿到的线索数（1 或 2）各说一句。四个问题都要问过才出现提议卡，所以问证据那一条一定拿到；提出摘要再得一条。晶石记录在任何情况下都留在星盘上。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Before you give anything, what do you want to know?
2. Ask NAVIGATOR every question. Then read its answers before you pick an offer.
3. You can only offer once. Pick the one you are happy to give, then press Confirm.

### 备注

NAVIGATOR 在本章专业、友好，给的线索是真的；它回避的两个问题（用途、把握）在第 9 章由博士回答。"In an emergency, I don't need anyone's approval" 对应第 2 章被改的规则，NOVA 只说"听起来像"，不下结论。星盘拦下导出是固定规则，不是判断，所以任何选择都不会让孩子失去晶石。

## 8.2 The Folded Key

约 13 分钟 · 产出：三枚晶石通过本地硬件认证；证据卡 Folded key（钥匙图案，第 9 章用）

### 互动

- Task goal: Fold the Compass key and turn it the right way.
- 入口：Items 里的星盘（8.1 完成后）。星盘屏幕上是一张立方体展开图，六个面各有一个符号：EARTH、TIME、LIFE、SUN、MOON、STAR。
- 开场先讲清楚：星盘要确认真的是我们拿着它，才让晶石组合；钥匙是一个剪开摊平的纸盒；相对面就像盒子的地板和天花板，永远不挨着。NOVA 用中间一行（EARTH、TIME、LIFE）做示范，EARTH–LIFE 这一对已经填好。
- 第 1 步（相对面）：孩子找另外两对。先点一个面、再点它对面的面，配成一对；配错的对可以点掉重配（示范那一对不能删）。按 Check pairs。
- 第 2 步（哪些能折出来）：NOVA 先说明拿着盒子一次能看到三个面，相对的两个面不会同时看到。四张立方体图，每张看得到上、前、右三个面。孩子选出所有能用这张展开图折出来的，按 Check。
- 第 3 步（转到认证朝向）：一个可以转动的立方体，四个按钮：Roll up、Roll down、Turn left、Turn right，每按一次转 90°；NOVA 先说明 Roll up 把前面转到上面、Turn 左右转。星盘要求 EARTH 在上、TIME 在前。转好后按 Lock the key。
- 每一步都可以重试，每一步有自己的三级提示。完成后星盘显示晶石可以组合。

### 界面

- 入口：Items → 星盘（Open）
- 解锁：8.1 完成
- 方式：看
- 上方一直显示展开图，六个面用不同颜色，符号是文字（EARTH 绿、TIME 蓝、LIFE 红，和晶石颜色一致）。
- 每一步上方写 Step 1 of 3 / Step 2 of 3 / Step 3 of 3 和这一步要做什么。
- 第 1 步：点展开图上的两个面配成一对（先点的面高亮）。下面列 Your pairs (n of 3)，示范的 EARTH–LIFE 标 Example、没有 ×，其余点 × 取消；底部 Check pairs。
- 第 2 步：四张立方体小图（上、前、右三个面），点选，选中状态明显；底部 Check。
- 第 3 步：一个立方体大图和四个按钮（Roll up / Roll down / Turn left / Turn right）；上方写星盘的要求；底部 Lock the key。

### NOVA 引导与对白

**开场引导**

- （触发：在第 1 步时打开（每次都说））**COMPASS**：CRYSTALS LOCKED. FOLD THE KEY TO UNLOCK THEM.
- **NOVA**：Before the crystals can go together, the Compass wants proof that it's really us holding it.
- **NOVA**：So it shows us a key. It's a paper box, cut open and laid flat. Fold it up in your head and you get a cube.
- **NOVA**：When you fold a box, some sides end up across from each other, like the floor and the ceiling. They never touch. Those are opposite faces.
- **NOVA**：Look at the middle row: EARTH, TIME, LIFE. Fold EARTH and LIFE around TIME, and they end up opposite. I've put that pair in for you.
- **NOVA**：Now find the other two pairs. Tap a face, then tap the face across from it.

**过程中**

- （触发：相对面配错（每次都说））**NOVA**：Not quite. One of your pairs touches when the cube is folded. Look again.

**过程中**

- （触发：相对面正确）**COMPASS**：OPPOSITE FACES CONFIRMED.
- **NOVA**：When you hold a box, you can see three sides at once: the top, the front and one side. Two opposite faces are never seen together.
- **NOVA**：Which of these cubes could be made from this key? Pick all that can, then press Check.

**开场引导**

- **NOVA**：When you hold a box, you can see three sides at once: the top, the front and one side. Two opposite faces are never seen together.
- **NOVA**：Which of these cubes could be made from this key? Pick all that can, then press Check.

**过程中**

- （触发：选了不能折出的图（每次都说））**NOVA**：One of your picks shows two faces that are opposite. They can never be seen at the same time.

**过程中**

- （触发：漏选了能折出的图（每次都说））**NOVA**：There's another one that works. Look again.

**过程中**

- （触发：第 2 步正确）**COMPASS**：VIEWS CONFIRMED.
- **NOVA**：Now turn the key so EARTH is on top and TIME is at the front.
- **NOVA**：Roll up sends the front face to the top. Turn left and Turn right spin the box around. Try a few moves and watch the faces.

**开场引导**

- **NOVA**：Now turn the key so EARTH is on top and TIME is at the front.
- **NOVA**：Roll up sends the front face to the top. Turn left and Turn right spin the box around. Try a few moves and watch the faces.

**过程中**

- （触发：朝向不对就按 Lock the key（每次都说））**COMPASS**：ORIENTATION INCORRECT. CHECK THE TOP AND THE FRONT.

**完成**

- **COMPASS**：KEY ACCEPTED. CRYSTALS UNLOCKED.
- **COMPASS**：CRYSTALS READY FOR ASSEMBLY.
- **NOVA**：I've saved a picture of the key in your journal. We might need it again.
- **NOVA**：Tomorrow, we put the three crystals together.

### 完成、退出与衔接

- 入口：8.1 完成后 Items 里的星盘有红点和 Open 按钮。
- 完成：第 3 步锁定后，题目停在立方体页，台词播完、按 See the mission report 后弹出证据卡 Folded key，关掉后显示 Mission 8 complete（按钮 Back to the cabin）。
- 中途离开：配好的对、选好的图和立方体的朝向都保留。

### 谜题数据

- 展开图（3 行 4 列，空格是没有面）：SUN · · · / EARTH TIME LIFE · / · · MOON STAR
- 折好后：TIME 在前、EARTH 在左、LIFE 在右、SUN 在上、MOON 在下、STAR 在后（第 3 步开始时就是这个朝向）。
- 相对面：EARTH 和 LIFE、SUN 和 MOON、TIME 和 STAR
- 第 2 步的四张图（上 / 前 / 右）：A. SUN, TIME, LIFE / B. TIME, STAR, LIFE / C. EARTH, STAR, MOON / D. MOON, EARTH, SUN
- 第 3 步：EARTH 在上、TIME 在前时，右边是 SUN。

### 答案

第 1 步：EARTH–LIFE、SUN–MOON、TIME–STAR。第 2 步：A 和 C（B 同时看得到 TIME 和 STAR，D 同时看得到 MOON 和 SUN，相对的面不可能同时看到）。第 3 步：转到 EARTH 在上、TIME 在前（这时右边是 SUN），按 Lock the key。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Fold it in your head. Which faces can never touch?
2. Imagine TIME at the front of the box. Which faces fold up to be the top and the bottom?
3. Top and bottom are opposite, and so are front and back. Find the face that folds round to the back.

### 备注

展开图、相对面、四张图的对错和认证朝向都用程序折叠验证过（展开图从外面看，左右不镜像）。第 3 步可以转的立方体是验证工具，第 2 步不给可转的立方体，要先想再验证。这把钥匙的图案存进日志，第 9 章 9.2 用它来做挑战-应答。

## 章节出口

8.1 和 8.2 都完成后本章结束。孩子和 NAVIGATOR 谈过，晶石记录留在星盘上（星盘按固定规则不允许导出），孩子可能拿到一到两条关于 DEEP STAR 的线索：电源还开着、空气系统按一个人设置。NAVIGATOR 始终没有说清楚要这些记录做什么、风暴预测有多大把握。孩子把星盘的钥匙折成立方体并转到认证朝向，三枚晶石通过本地硬件认证，可以组合；星盘的完整控制权要等第 9 章组合后才开启。
