# 第六章 TIME: The City That Remembers（游戏剧本）

12/24 周四（平安夜） · Mazatlán · 2 道主要任务 · 约 27 分钟

> 本文件是第六章的剧本（家长要求直接实现，最后统一验收），给人读，也给 AI 实现用。程序用的数据在 `content/ch06/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch06-ui-spec.md`，美术需求见 `docs/art/ch06-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

邮轮停靠 Mazatlán，这天是平安夜。总部来电：TIME 信号来自老城区的老剧院 Teatro Ángela Peralta。星盘收到一条和 TIME 晶石有关的历史记录，但记录坏了一部分：只知道是这座剧院的"开幕典礼"，年份和事件说明都丢了。场景是游戏里的老城区：老剧院、敞篷出租车 pulmonía、有两座高塔的大教堂。本章和第 5 章一样，白天上岸看，晚上回船再解题。星盘仍在 Items 里，先打开 6.1，6.1 做完接着 6.2。第 1 章的日历、第 4 章的路线和第 5 章的 DEEP STAR 档案作为开局证据带进本章日志（结尾要用）。

- **HQ**：Good morning, Agent Z. Welcome to Mazatlán, and happy Christmas Eve!
- **HQ**：Your Star Compass is pointing at an old theatre in the old town, the Teatro Ángela Peralta. That is where the TIME signal comes from.
- **HQ**：The Compass has found an old record about the theatre, but part of it is broken. You may need your own eyes for this one.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：I'm sure I can find what's missing! Open the Star Compass from your Items when you're ready.

## 结构与入口

一个场景：游戏里的 Mazatlán 老城区。热点：老剧院 Teatro Ángela Peralta、敞篷出租车 pulmonía、有两座高塔的大教堂。两道题都从 Items 里的星盘打开，6.1 做完接着做 6.2。开局日志里已经有第 1 章的 Wall calendar、第 4 章的 Route decoded 和第 5 章的 DEEP STAR archive。

```
老城区  Items → 星盘：6.1 坏掉的记录（试年份、问 AI）→ 去过剧院吗（没去过：NOVA 说看什么，晚上再来）→ 现场报告 → 修复两条记录 → 解码得到密钥 → TIME 晶石 → 6.2 项目日志排序 → 和日历对时间
```

### 物件台词

- （触发：点老剧院（场景））**NOVA**：The old theatre! The TIME signal comes from here.
- （触发：点 pulmonía（场景））**NOVA**：A pulmonía! An open-air taxi you only find in Mazatlán. Not a clue, just a fun ride.
- （触发：点大教堂（场景））**NOVA**：The cathedral has two tall towers. Beautiful, but the Compass is pointing at the theatre.

### 物件上的文字

- Old theatre：Teatro Ángela Peralta, in the old town.
- Pulmonía：Pulmonía: an open-air taxi, only in Mazatlán.
- Items 里的星盘：Pointing at the old theatre in the old town. It has found a broken TIME record.（6.1 后：Two crystals are in the Compass. One socket is still empty.）

### 已解决卡片上的内容

- 6.1 The Missing Context：The broken record only said "opening ceremony". The theatre first opened in 1874 and opened again after restoration in 1992, so nobody could say which one it meant. The two years gave the key DTPY, and the TIME crystal is the Integrity key. Value 7, ID 5C-9.
- 6.2 Restore the Timeline：The project log ends on December 18: someone went down into DEEP STAR at 07:00, and the link was lost at 07:40.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：Two crystals now, and one page nobody can explain. Tomorrow, Puerto Vallarta.
2. **NOVA**：The Star Compass still needs our help with its TIME record. Open it from your Items.
3. **NOVA**：The project log is waiting. Open the Star Compass from your Items.

### 结案报告

- 总结：NOVA and NAVIGATOR each had a real year, but the broken record couldn't say which one it meant. You checked the old theatre's sign, restored the records and decoded the key, and the TIME crystal went into your Star Compass. Then you put Dr. Orion's project log in order. The log says someone went down into DEEP STAR on December 18 at 7:00, the time circled on Dr. Orion's calendar. NAVIGATOR says it was perhaps a maintenance robot.
- 三条证据：TIME crystal / DEEP STAR door log / Wall calendar
- 下一个任务：Tomorrow in Puerto Vallarta: find out what the sea can tell us.（任务简报见 `content/campaign.json` 第七章的 `briefing`）
- 结案页按钮：Back to the old town

## 6.1 The Missing Context

约 15 分钟 · 产出：TIME 晶石（Integrity Key，数值 7，识别码 5C-9）；访问密钥；星盘打开项目日志

### 互动

- 任务目标：Help the Star Compass with its broken TIME record.
- 入口：Items 里的星盘（Open）。星盘屏幕显示一条坏掉的历史记录：地点是这座剧院，事件是"开幕典礼"，年份 ????，事件说明已损坏。
- NOVA 说是 1874 年，NAVIGATOR 说是 1992 年。两个年份都是真实事件，但两个 AI 都没有足够的证据说明这条记录指的是哪一次。题目一开始不说破这一点。
- 第 1 步（记录）：孩子可以输入一个年份试试（Try this year），也可以按五个按钮：Ask NOVA / Ask NAVIGATOR / Show the sources / There isn't enough information / Check the real theatre。输入 1874 或 1992 时星盘显示"记录匹配，但认证未完成，需要更多证据"，不说哪个年份错；输入别的年份显示没有记录。问两个 AI 时，它们如实说出自己的记录各是哪一次开幕。按后两个按钮之一进入第 2 步。
- 第 2 步（实地）：和 5.1 一样先问 Have you been to the old theatre yet? 三个按钮：Yes, I saw the sign! / Not yet / We can't see it。选 Not yet 时 NOVA 说到了剧院看什么（讲剧院历史的说明牌），题目停在这一步，晚上再从星盘进来；选 We can't see it 时打开星盘里的备份文件（说明牌的文字），不需要上网。
- 第 3 步（现场报告）：两个年份框（首次开幕年份、修复后重新开幕年份）和一个问题：这条坏掉的记录能确定是哪一年吗？Yes / No: not enough information。备份文件在这一步也能打开。按 Send report。
- 报告正确后星盘显示"证据审核完成，无法唯一确定原事件；有备份记录，修复它们可以找回访问密钥"，进入数据修复模式。这是星盘预设的检查结果，不是 AI 的判断。
- 第 4 步（修复记录）：两条备份记录，Record A 原始开幕 1 ? 7 ?，Record B 修复后重新开幕 1 9 ? ?。孩子填上缺的数字，按 Restore records。
- 第 5 步（解码）：10 × 10 解码表，行号和列号都是 0–9。孩子按解码步骤把两个年份各拆成两组两位数，第一位找行、第二位找列，得到四个字母，按时间顺序输入访问密钥，按 Unlock TIME crystal。表格里的格子可以点选做记号，程序不会自动高亮或填字母。
- 密钥正确：TIME 晶石放进星盘（2 OF 3 CRYSTALS COLLECTED），星盘恢复历史日志，直接进入 6.2。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 第 1 步：星盘屏幕样式的记录卡（等宽字体，年份 ????）；下方一个四位年份框和数字键盘，底部按钮 Try this year；再下面五个按钮（Ask NOVA 等）。
- 第 2 步：一个问题和三个大按钮（Yes, I saw the sign! / Not yet / We can't see it）；这一步不显示底部按钮。
- 第 3 步：备份文件按钮（Open the backup file，点开显示说明牌的文字，选 We can't see it 时默认打开）；两个四位年份框；一个问题和两个按钮；底部 Send report。
- 第 4 步：两张记录卡，已知数字显示出来，缺的数字是输入框；底部 Restore records。答错时 NOVA 说出哪条记录不对。
- 第 5 步：解码步骤和示例；10 × 10 解码表，行号、列号醒目且和字母颜色不同；点格子做记号（再点取消）；四个字母的密钥框；底部 Unlock TIME crystal。手机上表格要放得下、字能看清。

### NOVA 引导与对白

**开场引导**

- （触发：在第 1 步时打开（每次都说））**COMPASS**：TIME CRYSTAL. HISTORICAL AUTHENTICATION. YEAR MISSING. AUTHENTICATION REQUIRED.
- **NOVA**：I found a historical record of an opening ceremony in 1874. This is most likely the missing year.
- **NAVIGATOR**：My records indicate that an opening ceremony took place in 1992. I believe this is the year we are looking for.
- **NOVA**：Hmm, two different years. What do you want to do, Agent Z?

**过程中**

- （触发：输入 1874 或 1992（每次都说））**COMPASS**：HISTORICAL RECORD MATCHED. AUTHENTICATION INCOMPLETE. THE AVAILABLE DATA DOES NOT UNIQUELY IDENTIFY THE EVENT. ADDITIONAL EVIDENCE REQUIRED.

**过程中**

- （触发：输入别的年份（每次都说，{year} 是输入的年份））**COMPASS**：NO RECORD FOUND FOR {year}.

**过程中**

- （触发：按 Ask NOVA（每次都说））**NOVA**：My record is about the very first opening ceremony, in 1874. The broken record says "opening ceremony" too, so I picked 1874.

**过程中**

- （触发：按 Ask NAVIGATOR（每次都说））**NAVIGATOR**：My record is about the opening ceremony in 1992, after the theatre was restored. The broken record also says "opening ceremony".

**过程中**

- （触发：按 Show the sources（每次都说））**COMPASS**：SOURCE 1: OPENING CEREMONY, 1874. SOURCE 2: OPENING CEREMONY, 1992. BROKEN RECORD: OPENING CEREMONY, YEAR UNKNOWN. EVENT DESCRIPTION CORRUPTED.

**过程中**

- （触发：按 There isn't enough information）**NOVA**：You might be right. Then we need more evidence. Let's look at the real theatre.
- **NOVA**：Have you been to the old theatre yet? Look for a sign about its history.

**过程中**

- （触发：按 Check the real theatre）**NOVA**：Good idea. Real evidence is better than a guess.
- **NOVA**：Have you been to the old theatre yet? Look for a sign about its history.

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Have you been to the old theatre yet? Look for a sign about its history.

**过程中**

- （触发：选 Yes, I saw the sign!）**NOVA**：Great! Which years did the sign give? Fill in the field report.

**过程中**

- （触发：选 Not yet（每次都说，题目停在第 2 步））**NOVA**：Then let's go and look! Find the old theatre and look for a sign about its history. Which years does it give? Come back tonight and open the Star Compass.

**过程中**

- （触发：选 We can't see it）**NOVA**：That's okay. The Compass has a backup file with the words on the theatre's sign. Read it, then fill in the field report.

**开场引导**

- （触发：在第 3 步时重新打开）**NOVA**：Fill in the field report: two years, and one question.

**过程中**

- （触发：年份填错（每次都说））**NOVA**：Hmm, check the years again. When did the theatre first open? When did it open again?

**过程中**

- （触发：两个年份填反了（每次都说））**NOVA**：Those are the right years, but in the wrong boxes. Which one came first?

**过程中**

- （触发：最后一问选了 Yes（每次都说））**NOVA**：If yes, which year? The record only says "opening ceremony", and the theatre had one in both years.

**过程中**

- （触发：报告正确）**COMPASS**：EVIDENCE REVIEW COMPLETE. ORIGINAL EVENT CANNOT BE UNIQUELY IDENTIFIED.
- **COMPASS**：BACKUP HISTORICAL RECORDS AVAILABLE. RESTORE THE CORRUPTED RECORDS TO RECOVER THE ACCESS KEY. DATA RECOVERY MODE ENABLED.
- **NOVA**：So my year was real, and so was NAVIGATOR's. But the record never said which ceremony it meant.
- **NOVA**：Two backup records with missing digits. Can you fix them?

**开场引导**

- （触发：在第 4 步时重新打开）**NOVA**：Fill in the missing digits on both records.

**过程中**

- （触发：记录填错（每次都说，{n} 是第一条不对的记录 A 或 B））**NOVA**：Record {n} doesn't match your field report yet. Which event is it about?

**过程中**

- （触发：记录修复正确）**COMPASS**：RECORDS RESTORED. TIME DECODER UNLOCKED.
- **NOVA**：A grid of letters! Follow the decoder steps to find the four-letter key.

**开场引导**

- （触发：在第 5 步时重新打开）**NOVA**：Follow the decoder steps to find the four-letter key.

**过程中**

- （触发：密钥不对（每次都说））**COMPASS**：AUTHENTICATION FAILED. VERIFY THE HISTORICAL DATES, DECODING COORDINATES, AND CHRONOLOGICAL ORDER.

**完成**

- **COMPASS**：AUTHENTICATION SUCCESSFUL. TIME CRYSTAL RECOVERED.
- **COMPASS**：2 OF 3 CRYSTALS COLLECTED. HISTORICAL SYSTEM LOGS SUCCESSFULLY RECOVERED.
- **NOVA**：The second crystal! It's the Integrity key: it keeps a record of what happened that nobody can change.
- **NOVA**：Agent Z, the historical records have been recovered. I will now analyze the sequence of events leading to Dr. Orion's disappearance.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入老城区场景。Items 里的星盘有红点和 Open 按钮。
- 第 1 步试年份不限次数、不扣分；问 AI 和看来源的按钮可以反复按。
- 第 2 步选 Not yet 时题目停在第 2 步，关掉星盘去现场；回来后从 Items 打开星盘会再问一次。
- 完成：密钥正确后弹出奖励卡 TIME crystal（只给一次），不回场景，直接进入 6.2。
- 中途离开：已经到达的步骤、填好的年份、数字、格子记号和密钥都保留；从 Items 打开星盘回到原来的步骤。每一步有自己的三级提示。

### 谜题数据

- 星盘上的记录（游戏内文字）：TIME CRYSTAL: HISTORICAL AUTHENTICATION / Location: Teatro Ángela Peralta / Event: Opening Ceremony / Year: ???? / Additional Event Description: [DATA CORRUPTED] / STATUS: AUTHENTICATION REQUIRED
- 第 1 步的按钮（游戏内文字）：Ask NOVA / Ask NAVIGATOR / Show the sources / There isn't enough information / Check the real theatre
- 备份文件：剧院说明牌（游戏内文字）：TEATRO ÁNGELA PERALTA / The theatre first opened in 1874. Its first name was Teatro Rubio. / In 1943 it was named after the opera singer Ángela Peralta. / In 1975 a hurricane badly damaged the building. / After years of restoration, the theatre opened again in 1992.
- 现场报告（游戏内文字）：Original opening year / Reopening after restoration / Can the broken record be matched to just one year? / Yes / No: not enough information
- 备份记录（游戏内文字）：Record A: Original Opening, 1?7? / Record B: Reopening After Restoration, 19??
- 解码表（行 0–9，每行列 0–9）：0: Q F 7 K M 2 T X 9 B / 1: M 8 R 4 H 6 Y 1 D P / 2: C 5 N 2 W 8 K 4 S J / 3: U 9 G 7 P 3 E 6 L A / 4: B 2 V 8 F 1 Q 5 M T / 5: H 6 D 4 R 9 C 2 K N / 6: W 3 X 1 J 7 S 8 G U / 7: L 4 A 6 T 2 P 9 R V / 8: E 7 K 5 N 4 B 3 Z C / 9: S 1 Y 9 D 8 M 6 F Q
- 解码步骤（游戏内文字）：1. Split each restored year into two pairs of digits. / 2. For each pair, the first digit is the row. / 3. The second digit is the column. / 4. Find the letter at that place. / 5. Decode the original opening year first. / 6. Decode the reopening year second. / 7. Put the four letters together, in time order. / Example: 46 → row 4, column 6 → Q
- 真实情况（出发前请家长核对）：剧院 1874 年首次开幕，最初叫 Teatro Rubio；1943 年改用歌剧演唱家 Ángela Peralta 的名字；1975 年飓风严重损坏；修复后 1992 年重新开幕。现场的说明牌多半是西班牙文，可以由家长翻译或问导游。网上的备用资料：mazatlanvisit.com 的 Ángela Peralta Theatre 页面（游戏里不需要上网）。

### 答案

第 1 步：任何年份都不能通过，按 There isn't enough information 或 Check the real theatre 继续。第 3 步：1874、1992、No: not enough information。第 4 步：Record A 1874（填 8、4），Record B 1992（填 9、2）。第 5 步：18 → D，74 → T，19 → P，92 → Y，密钥 DTPY（大小写都可以）。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Look for a sign about the theatre's history near the theatre.
2. Could NOVA and NAVIGATOR be talking about different events in the theatre's history?
3. Find out when the theatre first opened, and when it opened again after it was restored.

### 备注

这道题练的是：AI 说的事实可以是真的，结论却没有根据；证据不够时，不下结论也是正确的决定；现场的证据可以用来核对 AI。题目里不提前讲这些道理。两个 AI 都没有说谎，问到具体问题时都如实回答；NAVIGATOR 在这里不表现出可疑。星盘不是 AI，只显示记录、运行预设的检查。现场能不能看到说明牌不可控：Not yet 不扣分、不限次数；We can't see it 用星盘里的备份文件，是完整的离线备用方案。第 3 步不说"开幕"和"重新开幕"是一回事：问题在于记录的事件说明坏了，而不是"开幕"这个词有两种意思。访问密钥 DTPY 在答对之前不出现在界面上；解码表的示例用 46，和答案无关。

## 6.2 Restore the Timeline

约 15 分钟 · 产出：项目日志排好顺序；DEEP STAR 进出记录；和日历对上时间

### 互动

- 任务目标：Put the six pages of the project log in order, from first to last.
- 星盘打开博士的项目日志，六页被打乱了。只有两页写着完整的日期（12 月 2 日、12 月 18 日 07:40），其余四页只写着"在某一页之后（或之前）多久"。
- 孩子把六页上下拖动排好（和 1.5 一样的拖动列表，每页旁边有 ▶ 可以听），按 Check。排错时 NOVA 说出第一页放错的位置。
- 排对后：星盘显示日志已恢复。NOVA 指出最后两页：12 月 18 日早上 7:00 有人进入 DEEP STAR。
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

- **COMPASS**：PROJECT LOG RESTORED.
- **NOVA**：Look at the last two pages. Someone went down into DEEP STAR on December 18, at 7:00 in the morning.
- **NOVA**：December 18, 7:00. Have we seen that before? Which clue in your journal has the same time?

**过程中**

- （触发：选对日历）**NOVA**：Yes! Dr. Orion's calendar: December 18, "DS 07:00". DS... DEEP STAR!
- **NOVA**：So someone went into DEEP STAR this month. But NAVIGATOR said it was shut down in 2024.
- **NAVIGATOR**：Perhaps a maintenance robot went in.
- **NOVA**：Maybe. The name is still encrypted, so we can't be sure. Let's keep it in the journal.

**过程中**

- （触发：选错（每次都说，再给一次选择））**NOVA**：Hmm, that one doesn't say December 18. Look again.

### 完成、退出与衔接

- 入口：6.1 完成后同一界面接着做；中途离开后从 Items → 星盘进入。
- 完成：排对后弹出证据卡 Project log、DEEP STAR door log；NOVA 问日志里哪条线索有同一个时间（三个选项直接写出线索内容：Calendar: December 18 circled, "DS 07:00" / Route: Cabo Dec 23, Mazatlán Dec 24, Puerto Vallarta Dec 25 / DEEP STAR archive: built 2020, shut down in 2024，选错可以再选）；选对后 NAVIGATOR 插话，NOVA 说先记下；播完后显示 Mission 6 complete（按钮 Back to the old town）。
- 中途离开：排到一半的顺序保留。

### 谜题数据

- 六页（游戏内文字，正确顺序）：1. December 2: three of NAVIGATOR's rules are changed. The name is hidden. / 2. One week after the rules changed: Dr. Orion asks to pause NAVIGATOR. / 3. Three hours after Dr. Orion asked: the pause is refused. / 4. Three days after the pause was refused: the three crystals are sent to three different ports. / 5. Forty minutes before the link was lost: someone goes down into DEEP STAR. Name: encrypted. / 6. December 18, 07:40: the link to DEEP STAR is lost.
- 开始时的顺序（打乱，没有一页在正确位置）：4、5、1、6、2、3
- 推算出的时间：12/2 → 12/9 → 12/9（三小时后）→ 12/12 → 12/18 07:00 → 12/18 07:40。每页的时间都不同，所以顺序唯一。
- 时间对上的线索（选项，游戏内文字）：Calendar: December 18 circled, "DS 07:00" / Route: Cabo Dec 23, Mazatlán Dec 24, Puerto Vallarta Dec 25 / DEEP STAR archive: built 2020, shut down in 2024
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

6.1 和 6.2 都完成后本章结束。NOVA 和 NAVIGATOR 各给了一个真实的开幕年份，孩子在剧院说明牌上发现剧院 1874 年首次开幕、1992 年修复后重新开幕，而坏掉的记录只写着"开幕典礼"，无法确定是哪一次。孩子修复两条备份记录，用解码表得到访问密钥，TIME 晶石放进星盘的第二个插槽（Integrity Key，数值 7，识别码 5C-9）。接着孩子把博士的项目日志排好顺序。日志最后两页说：12 月 18 日 07:00 有人进入 DEEP STAR（名字加密），07:40 联系中断。孩子在日志里找到同一个时间：第 1 章博士的日历上圈着 "DS 07:00"。这说明研究站这个月有人进去过，博士可能在那里；NAVIGATOR 说"也许是维修机器人"。它的说法有疑点，但没有定论，操作人的身份仍然加密。
