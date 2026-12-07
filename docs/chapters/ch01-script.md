# 第一章 The Missing Scientist（游戏剧本）

12/19 周六 · San Jose → Los Angeles · 9 道主要任务 · 约 91 分钟

> 本文件是第一章的定稿剧本，给人读，也给 AI 实现用。程序用的数据在 `content/ch01/`，两者必须保持一致：改剧本时同步改数据。
> 通用的界面规则见 `docs/ui/ch01-ui-spec.md`，美术需求见 `docs/art/ch01-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

车上，手机震动，屏幕显示"Incoming call: Headquarters"。孩子点"接听"。对白分几小段播放，中间有一次孩子点"I'm in!"的确认，节奏放慢，不赶。

- **HQ**：Agent Z, this is Headquarters. We have a case for you.
- **HQ**：Do you know Dr. Orion? He's one of our top scientists. His team built one of the most powerful computer systems in the world.
- **HQ**：Yesterday morning, he didn't come to work. His phone is turned off. His coffee cup is still on his desk, half full. It looks like he left in a hurry.
- **HQ**：Nobody knows where he went. That's why we called you. You notice things other people miss.
- **Z**：（孩子点按钮）I'm in!
- **HQ**：Great. We made a copy of his office on your screen, so you can look around from the car. Tap anything that looks interesting.
- **HQ**：His office is full of files and numbers, so we're sending you a helper. It's called NOVA.
- **NOVA**：Hi, Agent Z! I'm NOVA. I'm really fast at sorting and counting. I'll help you whenever you need me.
- **HQ**：Your first job: find out what Dr. Orion was working on. Take your time. Headquarters out.

开场对白本身播放约 65 秒。

## 结构与入口

办公室里有三个入口：电脑（主线）、保险箱、无线电。电脑做完后点亮墙上屏幕和保险箱；无线电一直可以做，但最后一步要等书架的密码表。入口按依赖关系依次解锁。连续的题（1.2→1.3、1.4→1.5、1.7→1.8→1.9）在同一个界面里接着做，做完一题自动进入下一题，不回到办公室。

```
开始      1.1 搜办公室（场景） → 1.2 密码（电脑） → 1.3 文件夹（电脑）
电脑之后  1.4 路线（墙上屏幕） → 1.5 纸条（墙上屏幕） → 取密码表（书架）
          1.6 保险箱（和上一行可任选先后）
随时可做  1.7 调频（无线电） → 1.8 哔声（无线电） → 1.9 解密（无线电，需要密码表）
```

每完成一题，NOVA 用一句话提示"现在有新东西可以看了"。回到办公室或回看做完的题时，NOVA 会直接说下一步去哪里（见"再次进入与回顾"）。

## 提示

孩子界面没有 Hint 按钮。每题的三级提示保留在数据里（下面各题"提示"一节），目前游戏里不显示。

## 再次进入与回顾

- 每次进入一个物品、题目或回到办公室，NOVA 的对话和第一次一样重新出现：物品的那句话、题目的开场引导都会再说一遍。离开一个界面时，那个界面还没播完的对话会丢掉，不会带到下一个界面。
- 没做完的题：和第一次进入一样，从开场引导开始，之前填的内容保留。
- 做完的题：点电脑、墙上屏幕、无线电或保险箱，不再打开题目，而是显示"已解决"卡片，列出每道题的结果。NOVA 先说 We already solved this one. Here's what we found.，再说下一步。（1.1 的"NOVA's summary"做完后消失，所以 1.1 的结果只在下面列出，不会单独显示。）
- 从题目或物品返回办公室时，NOVA 说一句下一步。

### 已解决卡片上的内容

- 1.1 Office Search：Records: the calendar, the safe, the photo, the radio. Guesses: a holiday, a break-in.
- 1.2 Computer Access：Password: 5281.
- 1.3 Project Investigation：Dr. Orion's project: P-12 Voyager. It opened the team list and the deleted-message log.
- 1.4 The Backup Run：The backup reached the exit through the Workshop, Comms and Control, before the energy ran out.
- 1.5 Rebuild the Note：IF THE RADIO EVER SPEAKS IN NUMBERS, LOOK BEHIND THE BRASS BOOKEND. — O.
- 1.6 The Locked Safe：Safe code: 6294. Inside: the Star Compass and Dr. Orion's card: "When all three are home…"
- 1.7 Radio Frequency：Frequency: 89.7 MHz, the research network.
- 1.8 Signal Reconstruction：The beeps: 15, 33, 14, 15, 11, 51, 34, 45, 42.
- 1.9 Radio Decryption：ENDEAVOUR. The space shuttle at the California Science Center.

### 下一步（按顺序取第一条满足条件的）

1. （1.9 已完成）**NOVA**：We've solved everything in this office. Great work, Agent Z.
2. （1.1 未完成 且 看过 6 个物品）**NOVA**：My summary is ready. Tap NOVA's summary and help me sort it.
3. （1.1 未完成）**NOVA**：Keep looking around. Tap anything that catches your eye.
4. （1.2 未完成）**NOVA**：Next: the computer wants its password.
5. （1.3 未完成）**NOVA**：Let's finish on the computer. Which project was Dr. Orion working on?
6. （1.4 未完成）**NOVA**：The wall screen is on. Let's find that deleted message.
7. （1.5 未完成）**NOVA**：The message came back in pieces. Let's put it together on the wall screen.
8. （1.6 未完成）**NOVA**：The safe is still locked. The team list might help.
9. （还没拿到 binder）**NOVA**：Dr. Orion's note said to look behind the brass bookend. Let's check the bookshelf.
10. （1.7 未完成）**NOVA**：The radio has a message. Let's tune it in.
11. （1.8 未完成）**NOVA**：The radio is beeping. Let's work out the numbers.
12. （其他情况）**NOVA**：We have the numbers and the binder. Let's decode the radio message.

## 1.1 Office Search

新设计 · 约 10 分钟 · 产出：证据清单；电脑可以开始破解

### 互动

- 可点物件：桌上合影（四名研究员，胸牌数字可见，博士的胸牌写着 Team Lead；翻到背面写着"Year one of our new project · 2018"）、墙上日历（12 月 18 日圈着"DS 07:00"，本周三写着"Team meeting"）、桌面铭牌、书架和黄铜书挡、半杯咖啡（呼应开场）、保险箱（四个拨盘）、墙上基地屏幕（黑屏）、电脑、无线电（红灯："1 message, unreadable"）。
- 每点一件物品，播一句旁白，自动存进日志。
- 看完至少 6 件后，NOVA 给出一段"快速总结"，孩子把 6 句话分成"有记录可查"和"只是猜测"两类。

### 界面

- 入口：办公室场景（开场后直接进入）
- 解锁：无
- 方式：听 + 看
- 办公室插图上 10 个热点：合影、日历、铭牌、书架、咖啡杯、保险箱、电脑、无线电、墙上基地屏幕、门。
- 点热点弹出物件特写卡：大图和一句旁白（旁白在上方对话区播放）。第一次点开自动存进日志。
- 合影特写多一个 Flip 按钮，翻到背面看到手写的字。日志里只有一张合影卡，翻过之后这张卡自动补上背面的内容；只能在办公室里翻，日志里不能翻。
- 电脑、保险箱、墙上屏幕此时是"锁着"状态，点开只有一句说明，例如 "The screen is dark. Something must switch it on."
- 看过至少 6 件后，NOVA 在对话区说 "I wrote a quick summary."，主区域切换成分类面板。
- 分类面板：6 张语句卡，下方两个大桶 Record 和 Guess。拖卡入桶，或先点卡再点桶。全部放好才能提交，提交后逐张显示对错和理由。
- 听模式：NOVA 一句一句念，孩子按 Record 或 Guess 两个大按钮。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Okay, Agent Z. This is Dr. Orion's office, exactly the way he left it.
- **NOVA**：Detectives start by looking. Tap anything that catches your eye. I'll save everything you find in your journal.
- **NOVA**：If something is locked or switched off, that's okay. We can come back to it later.

**过程中**

- （触发：点电脑（锁着））**NOVA**：It wants a password. Let's look around first. People often leave clues on their desks.
- （触发：点保险箱（锁着））**NOVA**：Four dials. We need a clue before we try.
- （触发：点墙上屏幕（黑屏））**NOVA**：It's dark. Something else must switch it on.
- （触发：点无线电）**NOVA**：One message, but it can't read it. Hmm.
- （触发：点咖啡杯）**NOVA**：Still half full. He really did leave in a hurry.
- （触发：点实验室的门，每次都说）**NOVA**：Locked. Dr. Orion's lab. We don't need it for this case.（这扇门整个游戏都不会打开，只是场景的一部分。）
- （触发：点合影）**NOVA**：Four researchers, all wearing badges with numbers. Dr. Orion's badge says Team Lead.
- （触发：紧接上一句，合影特写出现 Flip 按钮）**NOVA**：Wait, there's writing on the back. Can you flip it over?
- （触发：孩子点 Flip）**NOVA**："Year one of our new project. 2018." So the team started something new in 2018.
- （触发：点日历）**NOVA**：December 18 is circled: DS, 7:00. And on Wednesday it says Team meeting. So his project was still going this week.
- （触发：点铭牌）**NOVA**："Trust only records you can check twice." A record is something we can check, like a photo or a log.

**背景知识**

- （触发：看过 6 件物品后）**NOVA**：I wrote a quick summary of what we found. But I mixed up things we saw with things I guessed.
- **NOVA**：A record is something you can point to: a photo, a calendar, a log. A guess is an idea that nothing proves yet.
- **NOVA**：Guesses aren't bad. We just have to check them. Can you sort my sentences into Record and Guess?

**完成**

- **NOVA**：Nice sorting. Now we know which clues we can trust. Let's try that computer.

### 完成、退出与衔接

- 完成：分类全部正确后，NOVA 说完成台词，分类面板自动关闭，回到办公室场景。
- 解锁：电脑热点从灰色变为发光，并出现小圆点。其他热点不变。
- 进入下一题：孩子点电脑，开始 1.2。不自动跳转，让孩子自己选。
- 中途离开：分类面板右上角有关闭按钮，已放好的卡片保留。重新打开的方式是点场景里出现的"NOVA's summary"卡片（看过 6 件物品后常驻，直到分类完成）。

### 谜题数据

- "The calendar has December 18 circled."
- "Orion went on vacation."
- "The safe has four dials."
- "The photo shows four researchers."
- "Someone broke into the office."
- "The radio has one message it cannot read."
- 桌面铭牌写着：Trust only records you can check twice.（全剧口号，第一次出现）

### 答案

有记录：日历、保险箱、合影、无线电。猜测：度假、有人闯入。

### 提示（由浅到深，第三级不直接给答案）

1. A record is something you can point to in the office.
2. For each sentence, ask: which object proves it?
3. Two of the sentences can't be proved by anything in the office. Which two?

### 备注

日历上的"DS"是 DEEP STAR 的伏笔，第 5 章回收。

## 1.2 Computer Access

沿用原题 · 约 10 分钟 · 产出：电脑解锁，看到项目文件夹

### 互动

- 电脑屏幕显示四次失败尝试的日志。孩子可以在"笔记"里划掉数字或标记确定的数字，用键盘或数字键盘输入。
- 提交后才判定；错误反馈只指出哪一行对不上。

### 界面

- 入口：电脑
- 解锁：1.1 完成
- 方式：看
- 全屏终端界面，沿用现有 PIN 组件。
- 上方：4 行尝试记录，每行右侧用数字写出"位置对"（Exact）和"数字对但位置错"（Misplaced）的个数。记录里的数字跟着笔记变：划掉的变暗加删除线，确定的变绿。
- 中间：笔记（Notepad），有一行说明"点一次划掉，点两次标为确定，点三次清除"；0–9 十个数字格在"未知 / 排除 / 确定"三态间切换，排除显示 ✕ 并变暗，确定显示 ✓ 并变绿。
- 下方：数字键盘和 Unlock 按钮。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The computer wants a four-digit password. Someone already tried four times this morning, and the computer kept a log.

**背景知识**

- **NOVA**：For each try, the computer shows two numbers.
- **NOVA**：The first number counts digits that are right and in the right spot. The second counts digits that are in the password, but in the wrong spot.
- **NOVA**：Every digit in the password is different. And if a digit isn't counted at all, it isn't in the password.
- **NOVA**：Use the notepad under the log. Tap a digit once to cross it out, and twice if you're sure it's in the password. I'll remember your marks.

**过程中**

- （触发：打开 30 秒后还没有任何标记）**NOVA**：I could list all 5,040 possible codes, but reading them out would take all day. The log will get us there faster.
- （触发：孩子把 0 和 9 都标为排除）**NOVA**：Nice! Why can't 0 and 9 be in it? You just found the trick.
- （触发：第一次提交错误）**NOVA**：Close. Check your guess against each line of the log, one line at a time.

**完成**

- **NOVA**：We're in! And look: there's a folder for every project Dr. Orion worked on.

### 完成、退出与衔接

- 完成：密码正确后，登录界面用约 1 秒的过渡变成电脑桌面，NOVA 说完成台词。
- 进入下一题：不回办公室，同一个电脑全屏界面直接进入 1.3，桌面上出现 6 个文件夹，孩子先自己看，30 秒后 NOVA 抢答。
- 中途离开：左上角 Back 回到办公室，划掉的数字和位置标记全部保留，再点电脑时原样恢复。

### 谜题数据

- 四位密码，数字各不相同。
- 1234 → 1 个位置对，1 个数字对但位置错
- 5678 → 1 个位置对，1 个数字对但位置错
- 2590 → 0 个位置对，2 个数字对但位置错
- 8051 → 1 个位置对，2 个数字对但位置错

### 答案

5281（唯一解，已穷举验证）

### 提示（由浅到深，第三级不直接给答案）

1. Exactly two digits come from 1234 and two from 5678.
2. So 0 and 9 can't be in the code. Look again at 2590.
3. Two digits from 2590 must be in the code. Which positions are they not allowed to be in?

### 备注

沿用原有谜题和提示，数据不变。

## 1.3 Project Investigation

新设计 · 约 12 分钟 · 产出：找到 Project Voyager；拿到团队名单；发现博士昨晚写的一条消息 23:52 被删除

### 互动

- 目标：从电脑里 6 个项目文件夹中，选出博士最近在做的那个。每个文件夹显示编号、名称、负责人、开始年份、最后更新年份。
- 第 1 步，先自己看：打开桌面后有 30 秒让孩子自己浏览 6 个文件夹，NOVA 不说话。30 秒后 NOVA 抢答 Tidewater，理由是它只按"最近更新"排了序。孩子在 30 秒内点了某个文件夹，NOVA 马上抢答，不用等满 30 秒。每次进入只抢答一次。
- 第 2 步，孩子决定怎么处理 NOVA 的答案：三个按钮，Accept NOVA's answer / Check NOVA against our evidence / Pick the newest folder（沿用原"向总部汇报"的选择题机制）。选错不扣分：选"接受"或"选最新"时，总部追问 "What evidence did you check?"，按钮回到可选状态。
- 第 3 步，装入证据：选"核对"后，界面出现两个证据槽和一个 Verify 按钮。孩子打开日志，从自己收集的证据卡里挑两张装进去，可以随意替换。装的时候没有任何对错提示。
- 第 4 步，Verify：孩子按 Verify 后，NOVA 逐张说看法。有无关的卡，NOVA 指出这张和项目无关，验证不通过，孩子换卡再按 Verify。合影卡没翻过背面，NOVA 只读出 Team Lead，然后问"这张照片上还有别的吗？"，孩子要回办公室把照片翻过来。两张都对，NOVA 读出 Team Lead、背面的 2018 和日历上的会议，并因此承认 Tidewater 不对。
- 第 5 步，自己判断：Verify 通过后，孩子用证据排除不符合的文件夹，直接点选认为对的那个（再点取消），然后按 Open folder。选错时，NOVA 只问一句（例如"这是博士的项目吗？"），不说答案。
- 第 6 步，打开 Voyager：大部分文件加密，只有两样能打开。一是团队名单（四个名字和三句入职先后的说明），自动存进日志，1.6 保险箱要用；二是一条日志记录：博士昨晚写的一条消息在 23:52 被删除，由此引出 1.4。

### 界面

- 入口：电脑（解锁后显示桌面）
- 解锁：1.2 完成
- 方式：听 + 看
- 桌面：6 张文件夹卡片排成网格，每张显示编号、名称、负责人、开始年份、更新年份。
- 打开桌面后 30 秒内 NOVA 不说话，让孩子自己浏览；30 秒后 NOVA 抢答 Tidewater，对话区下沿出现三个选择按钮。
- 选"核对"后：文件夹网格上方出现两个空的证据槽、孩子收集过的所有证据卡（每张一张卡片，带 Read card 按钮）和一个 Verify 按钮（两个槽都装上才能按）。把卡拖进槽里，或者点一下卡放进下一个空槽；先点一个槽再点卡，可以换掉槽里的卡。往下翻卡片时证据槽固定在顶部。装的时候不提示对错。
- 装进去的证据卡在槽里显示缩略图，可以点开看大图；合影卡如果已经翻过，大图能看到正反两面。
- 选择：Verify 通过后才能选文件夹。整张文件夹卡片就是按钮，点一下选中（琥珀色边框和 ✓ Selected），再点取消；选中后按 Open folder。选错时 NOVA 在对话区问一句。没有单独的 Select 按钮，也不再有变灰。
- 左上角有 Back to office。回去重看物件（例如去翻照片）时，1.3 的状态全部保留：选择、已装的证据、变灰的文件夹。
- 听模式：NOVA 一次念一个文件夹，孩子按 Keep 或 Drop；证据卡也可以由 NOVA 念出内容。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Six projects. Take a look at them. Which one was Dr. Orion working on right before he left?

**过程中**

- （触发：打开桌面 30 秒后（孩子先自己看文件夹），NOVA 抢答）**NOVA**：Oh! I sorted them by date. Tidewater is Dr. Orion's, and it was updated this year. That must be it!
- （触发：紧接着弹出三按钮）**NOVA**：What do you want to do with my answer?
- （触发：选 Accept 或 Pick the newest）**HQ**：Before we accept it: what evidence did you check?
- （触发：紧接上一句）**NOVA**：Good question. I only looked at the dates.
- （触发：选 Check NOVA against our evidence）**NOVA**：Good idea. Load two pieces of evidence that tell us about his project. When you're ready, press Verify.
- （触发：按 Verify，其中有一张无关的证据卡（每张无关卡说一次））**NOVA**：Let's see. This one doesn't tell us anything about a project. Try a different card.
- （触发：按 Verify，装了合影卡但孩子在办公室还没翻到背面）**NOVA**：The badge says Team Lead, so it's one of Dr. Orion's projects. Was there anything else on this photo?
- （触发：第二次及以后按 Verify，合影卡还是没翻过）**NOVA**：Photos sometimes have writing on the back. Let's go back to the office and flip it over.
- （触发：按 Verify，两张都对：先说合影）**NOVA**：The badge says Team Lead, so it's one of Dr. Orion's projects. And the back says year one was 2018.
- （触发：紧接上一句：再说日历）**NOVA**：And a team meeting this week. So the project was still running this year.
- （触发：紧接上一句）**NOVA**：Wait. Tidewater started in 2020. So it can't be Tidewater. I stopped too early.
- （触发：紧接上一句，文件夹可以点了）**NOVA**：Now use the evidence. Tap a folder to grey it out if it doesn't fit. Tap it again to bring it back.
- （触发：选了不是博士负责的文件夹（例：Beacon））**NOVA**：Hmm. Are you sure that's Dr. Orion's project?
- （触发：选了不是 2018 年开始的文件夹）**NOVA**：Did that one start at the right time?
- （触发：选了今年没更新的文件夹（例：Lantern））**NOVA**：Is that one still running this year?

**完成**

- **NOVA**：Project Voyager. Most of it is locked, but two things open.
- **NOVA**：One is the team list. Four names, and some notes about who joined when. I'll put it in your journal.
- **NOVA**：The other is a log. Look at this line: "Message deleted, 23:52, last night."
- **HQ**：Deleted the night before he vanished. We need to see that message.

### 完成、退出与衔接

- 完成：打开 Voyager 后，先显示团队名单（存进日志，日志图标加 1），再显示"Message deleted, 23:52"的记录，总部说完台词。界面底部出现 Close computer 按钮。
- 退出：点 Close computer 回到办公室。
- 解锁：墙上屏幕亮起，显示"1 deleted file: backup at base"；保险箱热点同时变为发光。NOVA 在对话区说：Look, the wall screen just switched on. And we have the team list now. Maybe it helps with the safe.
- 进入下一题：孩子可以先点墙上屏幕（1.4），也可以先点保险箱（1.6），顺序随意。
- 中途离开：Back 回到办公室。已经做过的选择、装进槽里的证据卡和变灰的文件夹都保留；重新进入时停在原来那一步。

### 谜题数据

- P-07 Harbor · Dr. Lin · 2016 · 更新 2019
- P-11 Aurora · Dr. Orion · 2012 · 更新 2017
- P-12 Voyager · Dr. Orion · 2018 · 更新 2026
- P-13 Lantern · Dr. Orion · 2018 · 更新 2020
- P-14 Tidewater · Dr. Orion · 2020 · 更新 2026
- P-15 Beacon · Dr. Patel · 2018 · 更新 2026
- 选择题：Accept NOVA's answer / Check NOVA against our evidence / Pick the newest folder
- 正确的两张证据卡：合影（正面 Team Lead，背面 Year one · 2018）、日历（本周三 Team meeting）

### 答案

先选"Check NOVA against our evidence"，装入合影卡和日历卡，再选 P-12 Voyager。

### 提示（由浅到深，第三级不直接给答案）

1. Which cards in your journal say something about Dr. Orion's work?
2. Load the team photo and the calendar. Did you look at both sides of the photo?
3. Ask three questions about each folder: Is it Dr. Orion's? Did it start in the right year? Is it still running?

### 备注

NOVA 的错误由原始文件揭示，没有预告"AI 会骗人"。设计检查：三条线索每条都必须用上。少了"博士负责"，Beacon 也符合；少了"2018 年开始"，Tidewater 也符合；少了"今年还在更新"，Lantern 也符合。所以孩子不能只靠一两条线索猜中。

## 1.4 The Backup Run

沿用原题 · 约 8 分钟 · 产出：取回博士那条消息的备份，但已经碎成 5 块

### 互动

- Voyager 文件夹里，博士昨晚写的一条消息在 23:52 被删除了。研究网络的基地服务器上还有备份。
- 孩子在基地地图上规划侦察小车的路线：先取中继零件，再打开备份，再上传，最后离开（沿用原侦察路线谜题）。
- 可以撤销、重来；电量不够时反馈指出是哪一段太贵，不给路线。

### 界面

- 入口：墙上基地屏幕
- 解锁：1.3 完成（屏幕亮起，并显示"1 deleted file: backup at base"）
- 方式：看
- 路线地图，沿用现有路线组件：节点可点，已走路径加粗，可以重复经过。
- 顶部：电量条（18 格，实时扣减，低于 2 格变红；条上 2 格处有一条红线）、旁边写着 Keep at least 2 left at the Exit，以及按顺序编号的必经点：① Workshop → ② Comms → ③ Control → ④ Exit，到过的点编号变成 ✓。
- 底部：Undo、Reset、Send scout。
- 电量不够时，反馈指出最贵的那一段。

### NOVA 引导与对白

**开场引导**

- **HQ**：Orion wrote a message last night. Someone deleted it at 23:52.
- **NOVA**：Good news: the research base keeps a backup of every file. We just have to go and get it.

**背景知识**

- **NOVA**：A backup is a spare copy, kept somewhere safe in case the first one gets lost.
- **NOVA**：Dr. Orion has a little robot scout at the base. Every tunnel uses some of its power. The number on a tunnel is how much.
- **NOVA**：Here's the plan. Pick up a relay part in the Workshop. Open the backup in Comms. Send it home from Control. Then leave by the Exit.
- **NOVA**：The scout starts with 18 units, and it should keep at least 2 for emergencies.
- **NOVA**：You can go through a room more than once. Tap the rooms in order. If you change your mind, press Undo.

**过程中**

- （触发：剩余电量低于 5 且还没到 Exit）**NOVA**：We're getting low. Is there a cheaper way?
- （触发：到达 Exit 但剩余不足 2）**NOVA**：We made it, but there's nothing left for emergencies. Can we save a bit more?
- （触发：还没去 Workshop 就进了 Comms）**NOVA**：The backup is in Comms, but we need the relay part from the Workshop first.

**完成**

- **NOVA**：Upload complete! Uh-oh. The file came back in pieces.

### 完成、退出与衔接

- 完成：小车到达 Exit 且剩余电量至少 2 格时，播放上传完成和"文件碎了"两句。
- 进入下一题：不回办公室，同一个墙上屏幕界面直接切到 1.5 的碎片面板。
- 中途离开：Back 回到办公室，已走的路线草稿保留。

### 谜题数据

- 路线：先到 Workshop 取中继零件，再到 Comms 打开备份，从 Control 上传，最后到 Exit，至少剩 2 格电。起始 18 格电，隧道双向。
- 边：Dock–Workshop 6，Dock–Junction 2，Dock–Service Bay 3，Workshop–Junction 2，Workshop–Comms 7，Junction–Comms 3，Junction–Control 4，Junction–Service Bay 2，Service Bay–Control 5，Comms–Control 3，Comms–Exit 6，Control–Exit 3

### 答案

Dock → Junction → Workshop → Junction → Comms → Control → Exit，花 15 格，剩 3 格（唯一）

### 解开后得到

- 损坏的备份文件：5 块文字碎片。进入 1.5。

### 提示（由浅到深，第三级不直接给答案）

1. Some tunnels cost less if you go through the Junction. You can visit a room twice.
2. Keep two units in reserve. Compare the different ways into the Workshop.
3. The direct tunnel from the Workshop to Comms costs 7. Is there a cheaper way around?

### 备注

路线数据和答案沿用原题。

## 1.5 Rebuild the Note

新设计 · 约 6 分钟 · 产出：博士的纸条：指向黄铜书挡后面的密码表

### 互动

- 屏幕上 5 块碎片，每块是几个词。NOVA 也可以一块一块念出来，适合在车上听。
- NOVA 不讲规则，让孩子自己试。碎片之间没有重复的词，靠读通句子来排：博士的消息以 IF 开头，以签名"— O."结尾，中间三块只有一种排法读得通。
- 5 块碎片排成一列（开始是打乱的），孩子上下拖动重新排序（或说给家长听，由家长摆），排好后按 Check。5 块都属于博士的消息，没有干扰项。

### 界面

- 入口：墙上基地屏幕（1.4 完成后自动弹出）
- 解锁：1.4 完成
- 方式：听
- 一列 5 张碎片卡，左边是位置编号 1–5，开始是打乱的顺序。
- 按住一张卡上下拖动，其他卡自动让位，松手就放下。摆的过程中没有对错提示（不变色、不连线）。随时可以按 Check。
- 每张卡有一个小喇叭，点了就念这块。
- Check 正确后，5 块连成一整条，整句朗读一遍，书架热点开始发光。Check 不对时，只由 NOVA 说一句，不标出哪块错了。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The backup broke into five pieces. Can you put Dr. Orion's message back together?
- **NOVA**：Tap ▶ to hear a piece. Drag the pieces up and down until the message makes sense.

**过程中**

- （触发：5 块都放好、按 Check 但顺序不对）**NOVA**：Hmm, that doesn't read quite right yet. Try moving some pieces around.

**完成**

- **NOVA**："If the radio ever speaks in numbers, look behind the brass bookend."
- **NOVA**：The radio! And the bookshelf has a brass bookend.
- （触发：孩子去书架取出册子）**NOVA**：There's a thin binder hidden behind it. It's a table of letters and numbers. Let's keep it. I have a feeling we'll need it.

### 完成、退出与衔接

- 完成：5 块拼对后整句朗读，面板显示"Note saved to journal"，下方出现 Back to office 按钮。
- 退出：点 Back to office 回到办公室。书架热点开始发光。
- 书架：点书架，进入物件特写，出现 Take the binder 按钮。拿到后册子存进日志的"物品"栏，书架变为已完成。
- 进入下一题：如果保险箱还没做，它仍在发光；无线电一直可点。孩子自己选下一步。
- 中途离开：Back 回到办公室，已经放好的碎片保留。

### 谜题数据

- A：LOOK BEHIND THE
- B：IF THE RADIO
- C：BRASS BOOKEND. — O.
- D：EVER SPEAKS
- E：IN NUMBERS,

### 答案

B → D → E → A → C：If the radio ever speaks in numbers, look behind the brass bookend. — O.（唯一）

### 解开后得到

- 博士的纸条，存进日志。孩子去书架，在黄铜书挡后面找到一本册子，里面是密码表，1.9 解无线电时要用。

### 提示（由浅到深，第三级不直接给答案）

1. Read each piece out loud. Which one sounds like the start of a sentence?
2. Dr. Orion's messages start with IF and end with his signature, O.
3. Put the first and last pieces in place. Then try the middle pieces one by one until the sentence makes sense.

### 备注

按家长意见去掉了干扰碎片，碎片之间也不再有重复的词（原来相邻两块重叠两个词）。第一块（IF 开头）和最后一块（签名结尾）是固定的；中间三块的 6 种排法里只有 EVER SPEAKS / IN NUMBERS, / LOOK BEHIND THE 读得通。游戏不显示提示（见"提示"）。

## 1.6 The Locked Safe

新设计 · 约 10 分钟 · 产出：星盘（无法启动）+ 博士的顺序卡片

### 互动

- 团队名单是在 1.3 打开 Voyager 文件夹时拿到的，已经在日志里。名单没有写入职年份，只有三句说明。合影里每个人胸牌上有一个数字。
- 保险箱门上贴着博士的便签：Our badges, in the order we joined.（NOVA 读出来）。密码就是按入职先后读出四人的胸牌数字。NOVA 只读便签，不说要用哪些证据。

### 界面

- 入口：保险箱
- 解锁：1.3 完成（团队名单在 Voyager 文件夹里）。之前点开显示 "Four dials. We need a clue first."
- 方式：听
- 保险箱特写：4 个拨盘，每个上下箭头或上下滑动，0–9。
- 不放参考卡，也不提示要用哪些证据。孩子要自己想到去日志里翻合影和团队名单，或者回办公室看合影。
- Open 按钮提交。打开过程只用一个简短的门开动画。
- 打开后弹出奖励卡：星盘（可旋转查看三个空插槽）和博士的卡片。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Four dials. And there's a sticky note on the safe door in Dr. Orion's handwriting: "Our badges, in the order we joined."
- **NOVA**：Hmm. Badges… and who joined when. Have we seen anything like that?

**过程中**

- （触发：密码错误）**NOVA**：The dials won't budge.
- （触发：孩子直接按照片站位输入 4692）**NOVA**：That's the order they're standing in the photo. Is it the order they joined?

**完成**

- **NOVA**：It's open! What is that?
- **COMPASS**：NO RELAY SIGNAL.
- **NOVA**：Some kind of brass instrument, with three empty sockets. It won't switch on yet.
- **NOVA**：There's a card, too: "When all three are home…" I don't understand it yet. I'll save it to your journal.

### 完成、退出与衔接

- 完成：密码正确后播放开门动画，弹出两张奖励卡（星盘、卡片）。孩子点 Got it 关闭。
- 退出：回到办公室，保险箱变为已完成，星盘出现在日志的"物品"栏。
- 进入下一题：不指定。剩下还没做的入口（墙上屏幕或无线电）继续发光。
- 中途离开：Back 回到办公室，拨盘数字和名字卡的排列都保留。

### 谜题数据

- 合影里从左到右，胸牌数字：Kim 4 · Orion 6 · Diaz 9 · Ruiz 2（站位顺序故意和入职顺序不同）
- 线索 1：Orion founded the team.
- 线索 2：Kim joined right after Diaz.
- 线索 3：Ruiz joined before Diaz.

### 答案

顺序 Orion、Ruiz、Diaz、Kim → 6294（唯一）

### 解开后得到

- 黄铜星盘：三个空插槽，小屏幕显示 NO RELAY SIGNAL。
- 星盘旁边一张博士手写的卡片：When all three are home, the third goes before the first. The other two keep their order. 这张卡片现在用不上，自动存进日志，第 9 章排晶石顺序时才用。

### 提示（由浅到深，第三级不直接给答案）

1. Your journal has two things about the team: the photo and the team list.
2. The team list tells you who joined before whom. The photo shows their badge numbers.
3. Orion is first. Use the other two clues to work out who comes second.

### 备注

卡片是解开保险箱后的奖励，不是这道题的线索。它就是原设定里"第三个放到第一个前面"的警告，第 9 章用来排出 387。

## 1.7 Radio Frequency

新设计 · 约 10 分钟 · 产出：无线电调到 89.7，研究网络的下一次广播到达（接 1.8）

### 互动

- 无线电的接收日志记下了今晚收到的所有信号。普通电台一直待在同一个频率上；博士的研究网络为了不被偷听，每 40 分钟换一次频率。
- 孩子先从日志里认出哪些是普通电台（频率重复出现），剩下的就是研究网络。再找出它换频率的规律，推出下一个频率，转动调频旋钮。
- 说明书：本机波段 88.0–108.0。如果算出来超过 108.0，超出多少，就从 88.0 往上加多少。

### 界面

- 入口：无线电
- 解锁：一直可以做（1.1 后就能点）
- 方式：听 + 看
- 无线电面板：接收日志是一张两列的表（Time | Frequency），旁边是一直展开的说明书卡。
- 调频：数字大屏显示当前频率，下面一个横向滑条（88.0–108.0），以及 −1.0 / −0.1 / +0.1 / +1.0 四个按钮。
- 没有 Listen 按钮：转到哪个频率就直接播哪个。转到 101.5 屏幕显示 Playing: ♪ Music 并播音乐，转到 92.3 显示 Playing: ☁ Weather report 并播天气，同时有一句旁白；其他频率显示 Static，不说话（拖动滑条时不会一直出声）。研究网络在转动时听不到，只有按 Tune in 提交时才判定，所以扫一遍滑条找不到答案。
- 题目顶部一行任务：Find the frequency of the research network's next transmission, tune the radio to it, and get ready to receive.
- Tune in 按钮提交。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The radio has one message it couldn't read. Maybe it just isn't tuned to the right station.

**背景知识**

- **NOVA**：Every radio station has its own number, called a frequency. To hear a station, you turn the dial to its number.
- **NOVA**：Ordinary stations stay on the same number all the time. But the research network moves. It jumps to a new frequency every 40 minutes, so nobody can listen for long.
- **NOVA**：This radio only goes from 88.0 up to 108.0. It works a bit like a clock: after 12 comes 1 again.
- **NOVA**：So if a number goes past 108.0, you start again from 88.0. For example, 1 past 108.0 lands on 89.0.
- **NOVA**：Here's tonight's log. Which signals are ordinary stations, and which one keeps moving? Let's find the frequency of its next transmission and get ready to receive it.

**过程中**

- （触发：转到 101.5）**RADIO**：Music…
- （触发：紧接上一句）**NOVA**：That's just the music station.
- （触发：转到 92.3）**RADIO**：…cloudy tonight, with a light wind from the west…
- （触发：紧接上一句）**NOVA**：That's just the weather report.
- （触发：在普通电台的频率上按 Tune in）**NOVA**：That's one of the ordinary stations. The research network won't be there.
- （触发：在其他错误频率上按 Tune in，每次都说）**RADIO**：Static…
- （触发：紧接上一句）**NOVA**：Nothing's coming through. The network won't be on that frequency next. Let's look at the log again.
- （触发：按 Listen，旋钮推到了最高 108.0，想往上超过；旋钮本身到不了 109.7）**NOVA**：Nothing. This radio stops at 108.0. Remember the clock?

**完成**

- **RADIO**：Beep… beep-beep…
- **NOVA**：Something's coming through!

### 完成、退出与衔接

- 完成：调到 89.7 并点 Tune in 后，先播放哔声，再播放 NOVA 的完成台词。
- 进入下一题：不回办公室，同一个无线电界面直接切到 1.8 的接收面板。
- 中途离开：Back 回到办公室，当前频率保留。

### 谜题数据

- 19:20 · 94.9
- 19:30 · 101.5
- 20:00 · 98.6
- 20:15 · 92.3
- 20:30 · 101.5
- 20:40 · 102.3
- 21:15 · 92.3
- 21:20 · 106.0
- （游戏里的日志不标电台名字，孩子要自己认出哪些在重复。）
- 说明书第 1 页：Ordinary stations stay on one frequency. The research network hops every 40 minutes and always steps up by the same amount.

### 答案

普通电台：101.5（音乐台）和 92.3（天气台），频率不变。研究网络：19:20、20:00、20:40、21:20，每次 +3.7。下一次 106.0 + 3.7 = 109.7，超过 108.0 的 1.7 从 88.0 加回去 → 89.7

### 提示（由浅到深，第三级不直接给答案）

1. Ordinary stations stay put. Which frequencies appear more than once?
2. Cross those out. How much does the moving signal go up each time?
3. Your next number will be past 108.0. Remember what the manual says about going past the top.

### 备注

按家长意见重新设计：真实电台的频率是固定的，只有研究网络会跳频（真实世界里也有这种防偷听的技术）。输入 109.7 的反馈："This radio stops at 108.0. Check the manual." 不说答案。

## 1.8 Signal Reconstruction

新设计 · 约 10 分钟 · 产出：9 个两位数：15 33 14 15 11 51 34 45 42

### 互动

- 承接 1.7，同一个无线电界面，不回到办公室：调到 89.7 后，研究网络的广播到达。它不说话，只发出 9 组长短不同的哔声，每组之间有一声提示音隔开。
- 无线电说明书里有一张"哔声对照表"：13 种长短组合，每种对应一个两位数。其中 5 种是干扰项，这次广播里不会出现，有几种和正确的组合很像（例如 ▪▬▬ 和 ▬▬▪）。
- 孩子一组一组地听，在对照表里找到对应的两位数，填进 9 个格子。哔声可以无限次重听。有屏幕版：▬ 表示长，▪ 表示短。

### 界面

- 入口：无线电（1.7 完成后自动切到接收界面）
- 解锁：1.7 完成
- 方式：听
- 上方：9 个信号格排成一行（手机上排成 3×3），每格有一个圆形播放按钮，点了就重播这一组哔声；当前格高亮。格子里只有播放按钮，不显示哔声符号（显示了就等于给出答案），这一题必须用听的。
- 下方：哔声对照表，13 张小卡，每张是一个两位数和它的符号（▬ ▪），旁边 ▶ 播放这张卡的哔声来对比。
- 把卡拖到某个信号格上放下，或者点一下卡填进当前格（自动跳到下一个空格）；填好的格子右上角有 ✕ 可以清掉。9 格填满后才能 Check。
- Check 正确后，按顺序播放整串数字。答错只由 NOVA 说一句，不标出是哪一格。

### NOVA 引导与对白

**开场引导**

- **NOVA**：It's the research network! But it isn't talking. It's sending beeps.
- **NOVA**：The radio manual has a table. Each pattern of long and short beeps stands for a two-digit number. Listen to each group and find it in the table.

**过程中**

- （触发：9 格填满、按 Check 但有错（不说是哪一格））**NOVA**：Hmm, some of those numbers don't match their beeps. Listen again.

**完成**

- **NOVA**：Got it! Fifteen, thirty-three, fourteen… It's all numbers.
- **NOVA**："If the radio ever speaks in numbers…" That's Dr. Orion's note!

### 完成、退出与衔接

- 完成：9 格全部填对后，按顺序播放整串数字。
- 进入下一题，分三种情况：
- ① 已经拿到书架上的册子：同一个无线电界面直接进入 1.9。
- ② 已经拼出纸条，但还没去书架：数字串存进日志，NOVA 说 Remember Dr. Orion's note? 出现 Back to office 按钮，书架在发光。
- ③ 还没拼出纸条：数字串存进日志，NOVA 说 We need something that turns numbers into letters. Let's keep looking around the office. 出现 Back to office 按钮。
- 之后孩子拿到册子，再点无线电时直接从 1.9 开始，不用重做 1.7 和 1.8。
- 中途离开：Back 回到办公室，已填的数字保留。

### 谜题数据

- 对照表（两位数 · 哔声）：11 ▪▪　12 ▪▪▪　14 ▪▬　15 ▬▪　24 ▬▬▬　33 ▬▬　34 ▪▪▬　35 ▪▬▬　42 ▪▬▪　43 ▬▪▬　45 ▬▪▪　51 ▬▬▪　53 ▪▪▪▬
- 干扰项（不会出现）：12、24、35、43、53
- 广播的 9 组哔声：▬▪ | ▬▬ | ▪▬ | ▬▪ | ▪▪ | ▬▬▪ | ▪▪▬ | ▬▪▪ | ▪▬▪

### 答案

15 33 14 15 11 51 34 45 42（每组哔声在表里只对应一个数，答案唯一）

### 提示（由浅到深，第三级不直接给答案）

1. Listen to one group at a time. Count the beeps.
2. Then listen for which beeps are long. Find that pattern in the table.
3. Some patterns look alike, like short-long-long and long-long-short. Listen to the order carefully.

### 备注

按家长意见简化：去掉了二进制编号和拼片段，改成直接查表。听力有困难或晕车时，用屏幕符号版或家长念出来。

## 1.9 Radio Decryption

沿用原题 · 约 15 分钟 · 产出：ENDEAVOUR；明天去 California Science Center

### 互动

- 承接 1.8：1.8 排好的数字串直接带进这一题，显示在屏幕上方。还需要 1.5 指向的书架密码表，如果还没拿到，先去书架。
- 第一层：用书挡后面的册子（棋盘密码表）把数字对解成字母，先行后列，I/J 同格（沿用原题）。
- 第二层：三家博物馆各藏一架航天飞机，孩子从名单里选出奋进号在哪里，决定明天去哪里。

### 界面

- 入口：无线电
- 解锁：1.8 完成。若还没拿到书架的密码表，显示数字串，NOVA 说 "We need something to turn these numbers into letters."
- 方式：看
- 上方：9 组数字对，每组下面一个字母槽，当前槽高亮。
- 下方：密码表卡（5×5），点格子把字母填进当前槽，自动跳到下一个。9 个字母填满后出现 Check；答错只由 NOVA 说一句，不标出哪一格错。NOVA 不讲读法，读法只在提示里。
- 解出 ENDEAVOUR 后进入第二层：三张博物馆卡片，选一张。
- 选对后播放信标完整语音和总部结束语，然后显示第一章的里程碑卡（见下方"完成、退出与衔接"）。

### NOVA 引导与对白

**开场引导**

- **NOVA**：Numbers, just like Dr. Orion's note said. Let's open the binder from the bookshelf. There's a five by five table inside.
- （触发：已拼出纸条，但还没拿册子）**NOVA**：Remember Dr. Orion's note? Something on the bookshelf can turn numbers into letters.
- （触发：还没拼出纸条）**NOVA**：We need something that turns numbers into letters. Let's keep looking around the office.

**过程中**

- （触发：9 个字母填满、按 Check 但不对（不说是哪一格））**NOVA**：Hmm, that doesn't spell anything yet. Look at the table again.
- （触发：解出 ENDEAVOUR 后）**NOVA**：Endeavour is the name of a real space shuttle. It flew to space 25 times, and now it lives in a museum.
- （触发：紧接上一句）**NOVA**：Here are three museums that each keep a space shuttle. Which one has Endeavour?

**完成**

- **RADIO**：Automatic message. A copy of the original plans is kept with Endeavour's flight records. Flight number… [static]…
- **NOVA**：It's an automatic message from the research network. A copy of Dr. Orion's original plans is hidden with the space shuttle Endeavour's records. But the signal cut off before it said which flight.
- **HQ**：Endeavour is right here in Los Angeles. Tomorrow, you'll visit it.
- **NOVA**：Tomorrow we'll find out which flight it means. Great work today, Agent Z.

### 完成、退出与衔接

- 完成第一层：解出 ENDEAVOUR 后，同一界面进入第二层，出现三张博物馆卡片。
- 完成第二层：选对博物馆后，播放完整信标和总部的结束语。
- 章节结束：显示 Mission 1 complete 页面，从上到下：一句话总结（Dr. Orion is missing, but he left clues in his office. You followed them to a radio message: a copy of his original plans is hidden with the space shuttle Endeavour.）；What you found，3 条关键证据，每条一行标题加一句说明，不放大图；Next mission 卡（Tomorrow: visit the space shuttle Endeavour at the California Science Center and find out which flight has the original plans.）；底部 Back to the office 按钮。
- 回到办公室后可以继续点各个物件回看结果，NOVA 说 We've solved everything in this office. Great work, Agent Z.。这一页关掉后不会再自动弹出。
- 之后：回到任务列表，第二章显示为锁定，到 12 月 20 日或家长解锁后才能开始。
- 中途离开：Back 回到办公室，已填的字母保留。

### 谜题数据

- 密码表：第 1 行 A B C D E；第 2 行 F G H I/J K；第 3 行 L M N O P；第 4 行 Q R S T U；第 5 行 V W X Y Z
- 博物馆：Kennedy Space Center Visitor Complex（Atlantis）· Smithsonian Udvar-Hazy Center（Discovery）· California Science Center（Endeavour）

### 答案

ENDEAVOUR → California Science Center

### 提示（由浅到深，第三级不直接给答案）

1. Each pair of numbers points to one square in the table.
2. The first number is the row, the second is the column. I and J share a square.
3. 15 means row 1, column 5. Do every pair the same way.

### 备注

无线电讯息是研究网络的自动信标，不是博士本人发的任务指令。

## 章节出口

无线电自动消息解出 ENDEAVOUR：博士原始计划的副本和奋进号的飞行记录存放在一起，但具体是哪一次飞行，信号受损听不清。总部定下明天去 California Science Center。孩子还不知道 NAVIGATOR、晶石和太阳风暴。
