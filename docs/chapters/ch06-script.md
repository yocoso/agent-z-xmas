# 第六章 TIME: The City That Remembers（游戏剧本）

12/24 周四（平安夜） · Mazatlán · 2 道主要任务 · 约 27 分钟

> 本文件是第六章的剧本（家长要求直接实现，最后统一验收），给人读，也给 AI 实现用。程序用的数据在 `content/ch06/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch06-ui-spec.md`，美术需求见 `docs/art/ch06-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

邮轮停靠 Mazatlán，这天是平安夜。总部来电：TIME 信号来自老城区的老剧院 Teatro Ángela Peralta。NOVA 已经查了这座剧院的资料，但总部要孩子到现场，拿剧院门口的说明牌核对 NOVA 的笔记。场景是游戏里的老城区：老剧院、敞篷出租车 pulmonía、有两座高塔的大教堂。本章和第 5 章一样，白天上岸看，晚上回船再解题。星盘仍在 Items 里，先打开 6.1，6.1 做完接着 6.2。第 1 章的日历、第 4 章的路线和第 5 章的 DEEP STAR 档案作为开局证据带进本章日志（结尾要用）。

- **HQ**：Good morning, Agent Z. Welcome to Mazatlán, and happy Christmas Eve!
- **HQ**：Your Star Compass is pointing at an old theatre in the old town, the Teatro Ángela Peralta. That is where the TIME signal comes from.
- **HQ**：NOVA already has notes about it. But notes can be wrong. Check them against the sign by the theatre door.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：My notes are good, I'm fairly sure! Open the Star Compass from your Items when you're ready.

## 结构与入口

一个场景：游戏里的 Mazatlán 老城区。热点：老剧院 Teatro Ángela Peralta、敞篷出租车 pulmonía、有两座高塔的大教堂。两道题都从 Items 里的星盘打开，6.1 做完接着做 6.2。开局日志里已经有第 1 章的 Wall calendar、第 4 章的 Route decoded 和第 5 章的 DEEP STAR archive。

```
老城区  Items → 星盘：6.1 去过剧院吗（没去过：NOVA 说看什么，晚上再来）→ 拿说明牌核对 NOVA 的四条笔记 → 6.2 项目日志排序 → TIME 晶石 → 和日历对时间
```

### 物件台词

- （触发：点老剧院）**NOVA**：The old theatre! The TIME signal comes from here.
- （触发：点 pulmonía）**NOVA**：A pulmonía! An open-air taxi you only find in Mazatlán. Not a clue, just a fun ride.
- （触发：点大教堂）**NOVA**：The cathedral has two tall towers. Beautiful, but the Compass is pointing at the theatre.

### 物件上的文字

- Old theatre：Teatro Ángela Peralta, in the old town.
- Pulmonía：Pulmonía: an open-air taxi, only in Mazatlán.
- Items 里的星盘：Pointing at the old theatre in the old town.（6.2 后：Two crystals are in the Compass. One socket is still empty.）

### 已解决卡片上的内容

- 6.1 History on Location：Ángela Peralta came to Mazatlán in 1883 but never sang at the theatre. NOVA had mixed up two years.
- 6.2 Restore the Timeline：The project log ends on December 18: someone went down into DEEP STAR at 07:00, and the link was lost at 07:40. The TIME crystal is the Integrity key. Value 7, ID 5C-9.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Two crystals now, and one page nobody can explain. Tomorrow, Puerto Vallarta.
2. **NOVA**：Have you seen the old theatre yet? When you have, open the Star Compass from your Items.
3. **NOVA**：The project log is waiting. Open the Star Compass from your Items.

### 结案报告

- 总结：You checked NOVA's notes against the sign at the old theatre and found the mistake. Then you put Dr. Orion's project log in order, and the TIME crystal went into your Star Compass. The log says someone went down into DEEP STAR on December 18 at 7:00, the time circled on Dr. Orion's calendar. NAVIGATOR says it was perhaps a maintenance robot.
- 三条证据：TIME crystal / DEEP STAR door log / Wall calendar
- 下一个任务：Tomorrow in Puerto Vallarta: find out what the sea can tell us.（任务简报见 `content/campaign.json` 第七章的 `briefing`）
- 结案页按钮：Back to the old town

## 6.1 History on Location

约 12 分钟 · 产出：找出 NOVA 笔记里错的一句；星盘打开项目日志

### 互动

- 任务目标：Check NOVA's notes about the old theatre against the sign by the door.
- 入口：Items 里的星盘（Open）。星盘先说一句：TIME 信号来自老剧院，要孩子核对剧院的故事。
- 第 1 步，先问：Have you been to the old theatre yet? 三个按钮：Yes, I saw it! / Not yet / We can't go。和 5.1 一样：选 Not yet 时 NOVA 说到了剧院看什么（门口的说明牌），题目停在这一步，晚上再从星盘进来；选 We can't go 用游戏里的说明牌照片。
- 第 2 步，核对：上方是剧院门口的说明牌（游戏内文字，英文），下方是 NOVA 的四条笔记，每条旁边两个按钮 Right / Wrong。四条都选好后按 Check。
- 四条里只有一条错：NOVA 把两个年份混在一起，以为 Ángela Peralta 在剧院开幕那天唱过歌。核对对了，星盘打开博士的项目日志，直接进入 6.2。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 第 1 步：一个问题和三个大按钮（Yes, I saw it! / Not yet / We can't go）；这一步不显示 Check。
- 第 2 步：说明牌（石牌样式的卡片，标题加三行字）；下方 NOVA 的四条笔记，带编号，每条两个按钮 Right / Wrong，选中的高亮；按 Check。答错时 NOVA 说出第一条标错的编号。

### NOVA 引导与对白

**开场引导**

- **COMPASS**：TIME SIGNAL FOUND: THE OLD THEATRE. CHECK ITS STORY WITH YOUR OWN EYES.
- **NOVA**：Here are my notes about the theatre. Have you been to the old theatre yet?

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Mark each of my notes Right or Wrong. The sign will tell you.

**过程中**

- （触发：选 Yes, I saw it!）**NOVA**：Great! Did you see the sign by the door? Let's check my notes against it, one by one.

**过程中**

- （触发：选 Not yet（每次都说，题目停在第 1 步））**NOVA**：Then let's go and look! Find the old theatre and read the sign by the door. Come back tonight and open the Star Compass.

**过程中**

- （触发：选 We can't go）**NOVA**：That's okay. Here's the sign from the theatre door. Let's check my notes against it, one by one.

**过程中**

- （触发：把对的笔记标成 Wrong（每次都说，{n} 是第一条标错的编号））**NOVA**：Hmm, the sign agrees with note {n}. Read it again.

**过程中**

- （触发：错的那条标成了 Right（每次都说））**NOVA**：Not yet. One of my notes doesn't match the sign. Read them again, one by one.

**完成**

- **COMPASS**：TIME RECORD CORRECTED.
- **NOVA**：You're right. Ángela Peralta came in 1883, and she never got to sing here. I mixed up two different years.
- **NOVA**：Now the Compass is opening pages from Dr. Orion's project log. They're all mixed up.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入老城区场景。Items 里的星盘有红点和 Open 按钮。
- 第 1 步选 Not yet 时题目停在第 1 步，关掉星盘去现场；回来后从 Items 打开星盘会再问一次。
- 完成：核对正确后不回场景，直接进入 6.2。
- 中途离开：第 2 步已经选好的 Right / Wrong 保留；从 Items 打开星盘回到原来的步骤。

### 谜题数据

- 说明牌（游戏内文字）：TEATRO ÁNGELA PERALTA / Built from 1869 to 1874. Its first name was Teatro Rubio. / In 1883 the famous opera singer Ángela Peralta came to Mazatlán to sing here. She became very ill and died before her show. / In 1943 the theatre was given her name.
- NOVA 的笔记（游戏内文字，按这个顺序）：1. The theatre was finished in 1874. / 2. Its first name was Teatro Rubio. / 3. Ángela Peralta sang here on the opening night. / 4. The theatre took her name 60 years after she came to Mazatlán.
- 真实情况（出发前请家长核对）：剧院 1869 年动工、1874 年落成，最初叫 Teatro Rubio；1883 年歌剧演唱家 Ángela Peralta 来 Mazatlán 演出，到达后染上黄热病去世，没能登台；1943 年剧院改用她的名字。现场的说明牌多半是西班牙文，可以由家长翻译或问导游。

### 答案

第 1、2、4 条 Right，第 3 条 Wrong（她 1883 年才来，而且没能登台；第 4 条 1943 − 1883 = 60，是对的）。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Read the whole sign first, from top to bottom.
2. For each note, find the same year or name on the sign. Does the sign say the same thing?
3. A note is right only if the sign says the same thing. Check who did what, and in which year.

### 备注

现场能不能看到说明牌不可控：Not yet 不扣分、不限次数；We can't go 用游戏内的说明牌，是完整的备用方案。错的一句是"混淆的事件"：年份和人都在牌子上，但 NOVA 把 1874 年的开幕和 1883 年的来访混成了一件事。第 4 条要做一次减法，防止孩子只靠找相同的词。

## 6.2 Restore the Timeline

约 15 分钟 · 产出：TIME 晶石（Integrity Key，数值 7，识别码 5C-9）；项目日志排好顺序；DEEP STAR 进出记录；和日历对上时间

### 互动

- 任务目标：Put the six pages of the project log in order, from first to last.
- 星盘打开博士的项目日志，六页被打乱了。只有两页写着完整的日期（12 月 2 日、12 月 18 日 07:40），其余四页只写着"在某一页之后（或之前）多久"。
- 孩子把六页上下拖动排好（和 1.5 一样的拖动列表，每页旁边有 ▶ 可以听），按 Check。排错时 NOVA 说出第一页放错的位置。
- 排对后：TIME 晶石放进星盘的第二个插槽。NOVA 指出最后两页：12 月 18 日早上 7:00 有人进入 DEEP STAR。
- 对时间：NOVA 问日志里哪条线索有同一个时间，三个选项直接写出线索内容（日历 / 路线 / DEEP STAR 档案），选错可以再选。选对日历后，NAVIGATOR 说也许是维修机器人，NOVA 说名字还加密着，先记在日志里。

### 界面

- 入口：6.1 完成后同一界面接着做（之后也可以从 Items → 星盘进入）
- 解锁：6.1 完成
- 方式：看、听
- 六页日志排成一列，左边是位置编号 1–6，整页上下拖动；每页旁边 ▶ 朗读这一页。
- 底部 Check。排对后弹出晶石卡和证据卡，然后是对时间的三个选项。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Six pages from the project log. Only two of them have a full date.
- **NOVA**：Drag them into order, first to last. The other pages say how long after, or before, another page they happened.

**过程中**

- （触发：排错（每次都说，{n} 是第一个放错的位置））**NOVA**：Not quite. Page {n} is in the wrong place. Read it again: which page does it talk about?

**完成**

- **COMPASS**：TIME CRYSTAL UNLOCKED. INTEGRITY KEY. VALUE 7. ID 5C-9.
- **NOVA**：The second crystal! It's the Integrity key: it keeps a record of what happened that nobody can change.
- **NOVA**：Look at the last two pages. Someone went down into DEEP STAR on December 18, at 7:00 in the morning.
- **NOVA**：December 18, 7:00. Have we seen that before? Which clue in your journal has the same time?

**过程中**

- （触发：选 calendar）**NOVA**：Yes! Dr. Orion's calendar: December 18, "DS 07:00". DS... DEEP STAR!
- **NOVA**：So someone went into DEEP STAR this month. But NAVIGATOR said it was shut down in 2024.
- **NAVIGATOR**：Perhaps a maintenance robot went in.
- **NOVA**：Maybe. The name is still encrypted, so we can't be sure. Let's keep it in the journal.

**过程中**

- （触发：选 route）**NOVA**：Hmm, that one doesn't say December 18. Look again.

### 完成、退出与衔接

- 入口：6.1 完成后同一界面接着做；中途离开后从 Items → 星盘进入。
- 完成：排对后弹出奖励卡 TIME crystal 和证据卡 Project log、DEEP STAR door log；NOVA 问日志里哪条线索有同一个时间（三个选项直接写出线索内容：Calendar: December 18 circled, "DS 07:00" / Route: Cabo Dec 23, Mazatlán Dec 24, Puerto Vallarta Dec 25 / DEEP STAR archive: built 2020, shut down in 2024，选错可以再选）；选对后 NAVIGATOR 插话，NOVA 说先记下；播完后显示 Mission 6 complete（按钮 Back to the old town）。
- 中途离开：排到一半的顺序保留。

### 谜题数据

- 六页（游戏内文字，正确顺序）：1. December 2: three of NAVIGATOR's rules are changed. The name is hidden. / 2. One week after the rules changed: Dr. Orion asks to pause NAVIGATOR. / 3. Three hours after Dr. Orion asked: the pause is refused. / 4. Three days after the pause was refused: the three crystals are sent to three different ports. / 5. Forty minutes before the link was lost: someone goes down into DEEP STAR. Name: encrypted. / 6. December 18, 07:40: the link to DEEP STAR is lost.
- 开始时的顺序（打乱，没有一页在正确位置）：4、5、1、6、2、3
- 推算出的时间：12/2 → 12/9 → 12/9（三小时后）→ 12/12 → 12/18 07:00 → 12/18 07:40。每页的时间都不同，所以顺序唯一。
- 时间对上的线索（选项，游戏内文字）：Calendar: December 18 circled, "DS 07:00" / Route: Cabo Dec 23, Mazatlán Dec 24, Puerto Vallarta Dec 25 / DEEP STAR archive: built 2020, shut down in 2024
- TIME 晶石（游戏内文字）：TIME CRYSTAL · INTEGRITY KEY · VALUE 7 · ID 5C-9
- 和其他章节的关系：12/2 改规则（第 2 章）；暂停申请要 NAVIGATOR 批准（第 2 章改过的规则）；日历 12/18 "DS 07:00"（第 1 章）；联系中断 12/18 07:40（第 9 章审计记录）。

### 答案

1 December 2 → 2 One week after → 3 Three hours after → 4 Three days after → 5 Forty minutes before → 6 December 18, 07:40。对时间选日历。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Find the two pages with a full date first. They go far apart.
2. December 2 comes first. Which page happened one week after the rules changed?
3. Each page names another page and says how long after or before it happened. Follow the chain from December 2, then fit the last two pages around December 18.

### 备注

"排时间线"本身就是 TIME 的主题。最后一页让第 1 章日历上的 "DS 07:00" 有了答案，但只说明有人进去，不说是谁：博士"可能"在 DEEP STAR，第 9 章他才第一次出现。NAVIGATOR 的"维修机器人"让疑点留着，不下结论。

## 章节出口

6.1 和 6.2 都完成后本章结束。孩子在剧院说明牌上找出 NOVA 笔记里混淆的年份。星盘打开博士的项目日志，孩子把六页排好顺序，TIME 晶石放进星盘的第二个插槽（Integrity Key，数值 7，识别码 5C-9）。日志最后两页说：12 月 18 日 07:00 有人进入 DEEP STAR（名字加密），07:40 联系中断。孩子在日志里找到同一个时间：第 1 章博士的日历上圈着 "DS 07:00"。这说明研究站这个月有人进去过，博士可能在那里；NAVIGATOR 说"也许是维修机器人"。它的说法有疑点，但没有定论，操作人的身份仍然加密。
