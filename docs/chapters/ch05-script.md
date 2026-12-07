# 第五章 EARTH: Where the Land Ends（游戏剧本）

12/23 周三 · Cabo San Lucas · 2 道主要任务 · 约 28 分钟

> 本文件是第五章的剧本（家长要求直接实现，最后统一验收），给人读，也给 AI 实现用。程序用的数据在 `content/ch05/`，两者必须保持一致：改剧本时同步改数据。
> 界面规则见 `docs/UI_GUIDELINES.md` 和 `docs/ui/ch05-ui-spec.md`，美术需求见 `docs/art/ch05-art-brief.md`。玩家看到的对白是英文，说明文字是中文。

## 开场

邮轮停靠 Cabo San Lucas。总部来电，星盘第一次指向一个具体地点：陆地尽头的拱门 El Arco。场景是游戏里的 Cabo 港口：远处的拱门、去拱门的玻璃底游船、礁石上晒太阳的海狮。星盘仍在 Items 里，先打开 5.1，5.1 做完接着 5.2。第 3 章 NAVIGATOR 的设施清单和第 4 章的三个信号作为开局证据带进本章日志（结尾要用）。

- **HQ**：Good morning, Agent Z. Welcome to Cabo San Lucas.
- **HQ**：Your Star Compass is pointing at the arch at the very end of the land. That is where the EARTH signal comes from.
- **Z**：（孩子点按钮）Let's go!
- **NOVA**：There's the arch! Let's open the Star Compass and see what it needs.

## 结构与入口

一个场景：游戏里的 Cabo 港口。热点：远处的拱门、玻璃底游船、礁石上的海狮。两道题都从 Items 里的星盘打开，5.1 做完接着做 5.2。开局日志里已经有第 3 章的 NAVIGATOR's facility list 和第 4 章的 Three signals、Route decoded。

```
Cabo 港口  Items → 星盘：5.1 点四处观察 → 找 NOVA 的错句 → 给探测地图标海名 → 5.2 带充电的探测器路线 → 日志对质
```

### 物件台词

- （触发：点拱门）**NOVA**：The arch! El Arco, at Land's End.
- （触发：点玻璃底游船）**NOVA**：Glass-bottom boats go out to the arch. If your family takes one, look closely at the two beaches.
- （触发：点海狮）**NOVA**：Sea lions, sunbathing on the rocks. Not a clue, just very relaxed.

### 物件上的文字

- The arch：El Arco, the arch at Land's End.
- Glass-bottom boat：Boat trips to the arch, every hour.
- Items 里的星盘：Pointing at the arch at the end of the land.（5.2 后：The EARTH crystal is in the first socket. Two sockets are still empty.）

### 已解决卡片上的内容

- 5.1 Field Investigation：NOVA said Lover's Beach faces the Pacific. Your eyes showed it faces the calm Sea of Cortez.
- 5.2 Earth Key：The probe reached the EARTH node. The EARTH crystal is the Authority key, which decides who can give the Compass orders. Value 8, ID A7-3.

### 下一步（按顺序取第一条满足条件的）

1. **NOVA**：One crystal, and one big question. Tomorrow, Mazatlán.
2. **NOVA**：The Compass wants us to look at the arch. Open it from your Items.
3. **NOVA**：The probe is ready. Open the Star Compass from your Items.

### 结案报告

- 总结：You checked the arch with your own eyes and caught a mistake in NOVA's map. The probe reached the EARTH node, and the first crystal went into your Star Compass. It also opened an old archive about DEEP STAR, an underwater research station, but NAVIGATOR said there were none.
- 三条证据：EARTH crystal / DEEP STAR archive / NAVIGATOR's facility list
- 下一个任务：Tomorrow in Mazatlán: find out what the old town remembers.（任务简报见 `content/campaign.json` 第六章的 `briefing`）
- 结案页按钮：Back to the harbour

## 5.1 Field Investigation

约 14 分钟 · 产出：四条观察记录；改正 NOVA 地图描述里的错句；在探测地图上标对两片海

### 互动

- 任务目标：Look at the arch with your own eyes, find NOVA's mistake, and label the probe map.
- 入口：Items 里的星盘（Open）。星盘屏幕：NODE EARTH · LAND'S END · LOCAL OBSERVATION REQUIRED，下面是 NOVA 写的一段地图描述（三句话）。
- 第 1 步，观察：一张可以左右看的拱门全景图（游戏内插画）：陆地尽头的拱门、拱门附近一条窄窄的沙滩，沙滩两边各是一片海滩，一边海水平静、有人在游泳，一边浪很大、立着"禁止游泳"的牌子；角落有星盘的方向指针。孩子点四样东西，每点一样，观察记录里多一条：拱门、平静那边的海滩、浪大那边的海滩、方向指针。坐游船去拱门的话（家长陪同，可选），可以对照真的看。
- 第 2 步，找 NOVA 的错误：NOVA 的三句描述并排列出，孩子点出错的那一句，再从三个改法里选对的一个，按 Check。点了对的句子时，NOVA 说那句和观察记录对得上；改法选错时，NOVA 请孩子再看记录。
- 第 3 步，标地图：探测地图上画着陆地尽头和两片海滩（写着名字），两片海没有名字。孩子把 Pacific Ocean 和 Sea of Cortez 两个标签拖到对应的海上（或先点标签再点海），按 Check。
- 标对后地图转到正确方向，直接进入 5.2。

### 界面

- 入口：顶栏 Items → 星盘（Open）
- 解锁：章节开始
- 方式：看
- 顶部：星盘屏幕一行 NODE EARTH · LAND'S END · LOCAL OBSERVATION REQUIRED。
- 第 1 步：拱门全景图（可左右滑动），四个可点的地方有轻微发光；点过的打勾。右边（手机上在下方）是观察记录卡，一条条出现。
- 第 2 步：NOVA 的三句描述（带 NOVA 头像），点一句选中；下方出现三个改法，选一个；按 Check。答错时选中的句子标红。
- 第 3 步：探测地图（俯视）：陆地尽头、两片海滩写着名字、两片海是虚线空槽；下方两个可拖的标签。

### NOVA 引导与对白

**开场引导**

- **COMPASS**：NODE EARTH. LAND'S END. LOCAL OBSERVATION REQUIRED.
- **NOVA**：I wrote a map description of the arch. Look at the arch yourself and tap what you see. If you are on the boat, use your own eyes!

**开场引导**

- （触发：在第 2 步时重新打开）**NOVA**：Four notes. Now check my description against them. One of my sentences is wrong.

**开场引导**

- （触发：在第 3 步时重新打开）**NOVA**：Put the two sea names on the probe map. Lover's Beach faces the Sea of Cortez.

**过程中**

- （触发：四处都点过）**NOVA**：Four notes. Now check my description against them. One of my sentences is wrong.

**过程中**

- （触发：选了对的句子（每次都说））**NOVA**：That sentence matches your notes. Look at the others.

**过程中**

- （触发：句子选对、改法不对（每次都说））**NOVA**：That's the wrong sentence, but the fix doesn't match your notes yet. Which water does Lover's Beach have, and which sea is on its side?

**过程中**

- （触发：找到错句并改对）**NOVA**：You caught my mistake. Lover's Beach is on the calm side, the Sea of Cortez. Now put the two sea names on the probe map.

**过程中**

- （触发：海名放错（每次都说））**NOVA**：Not yet. Which beach is on each side? Lover's Beach faces the Sea of Cortez.

**完成**

- **COMPASS**：MAP ALIGNED. PROBE READY.
- **NOVA**：The map turned the right way round. Now we can send the probe down to the EARTH node.

### 完成、退出与衔接

- 入口：接听总部来电、开场对白后进入 Cabo 港口场景。Items 里的星盘有红点和 Open 按钮。
- 流程：观察、找错、标地图在同一个星盘界面里依次展开。
- 完成：地图标对后不回场景，直接进入 5.2。
- 中途离开：记下的观察、选过的句子和放好的标签都保留；从 Items 打开星盘回到原来的步骤。

### 谜题数据

- NOVA 的地图描述：1. The arch stands at the very tip of the land.（对）/ 2. Lover's Beach has big waves and faces the Pacific Ocean.（错）/ 3. Divorce Beach is on the other side of the sand.（对）
- 观察记录（点了才出现）：拱门 → The arch is at the very tip of the land. / 平静的海滩 → Lover's Beach: calm water, on the east side. / 浪大的海滩 → Divorce Beach: big waves and a "no swimming" sign, on the west side. / 方向指针 → Compass: the Pacific Ocean is to the west. The Sea of Cortez is to the east.
- 改法选项：Lover's Beach has calm water and faces the Sea of Cortez.（对）/ Lover's Beach has calm water and faces the Pacific Ocean. / Lover's Beach has big waves and faces the Sea of Cortez.
- 探测地图：两片海滩的名字已标出；西边和东边两片海空着。标签：Pacific Ocean → 西边（Divorce Beach 那一边）；Sea of Cortez → 东边（Lover's Beach 那一边）。
- 真实地理（出发前请家长核对）：El Arco 在 Baja California 半岛最南端；Lover's Beach（Playa del Amor）朝向 Sea of Cortez，海水平静；Divorce Beach（Playa del Divorcio）朝向太平洋，浪大，不能游泳。

### 答案

错句是第 2 句；改成 Lover's Beach has calm water and faces the Sea of Cortez.；地图上 Pacific Ocean 标在西边，Sea of Cortez 标在东边。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. Tap everything in the picture first. Your notes are your evidence.
2. Which side is Lover's Beach on? And which sea is on that side?
3. Compare each of NOVA's sentences with your notes, one at a time.

### 备注

现场能见度、天气和是否坐游船都不可控，游戏内全景图是完整的备用方案；现场只是对照。三步层层递进：先观察（记录）、再用记录核实 AI 的说法、最后把改正后的事实用到地图上。NOVA 只错一句，另外两句是对的，孩子要逐句核对。

## 5.2 Earth Key

约 14 分钟 · 产出：探测器到达 EARTH 节点；EARTH 晶石（Authority Key，数值 8，识别码 A7-3）；DEEP STAR 档案；找出矛盾

### 互动

- 任务目标：Steer the probe to the EARTH node without running out of power.
- 探测地图转正后，水下有六个地点：Launch（出发）、Charging buoy（充电浮标，+5）、Reef gap（礁石缺口）、Sensor cache（传感器仓）、Kelp station（海藻站，+4）、EARTH node（终点）。线上写着走这一段要用的电量。
- 规则（写在地图旁）：探测器出发时有 6 格电，最多只能存 8 格；每个充电点只能用一次；必须先经过 Sensor cache，才能去 EARTH node。
- 孩子一站一站点地点，探测器沿线走过去，电量条实时变化（旁边写着还剩几格）。电量不够走某一段时，那一段点不了，NOVA 说电不够。走到终点后按 Send probe。
- 没经过 Sensor cache 就去终点、或者电用完了，NOVA 各有一句回应；Undo 可以退一步。
- 到达后：EARTH 晶石第一次出现，放进星盘的第一个插槽。晶石还打开了一份旧档案 DEEP STAR。

### 界面

- 入口：5.1 完成后同一界面接着做（之后也可以从 Items → 星盘进入）
- 解锁：5.1 完成
- 方式：看
- 探测地图：六个地点（充电点标 +5 / +4，用过后变灰），每段线上标耗电。
- 地图上方：电量条（几格，满格 8），旁边写 "x left"；规则三条写在旁边。
- 底部：Undo 和 Send probe。到达终点后弹出晶石卡和档案卡。

### NOVA 引导与对白

**开场引导**

- **NOVA**：The probe starts with 6 units of power and can hold 8. The direct way needs 11.
- **NOVA**：Visit the Sensor cache first, and use the chargers. Each charger works only once.

**过程中**

- （触发：走了电量不够的线（每次都说））**NOVA**：The probe doesn't have enough power for that path.

**过程中**

- （触发：没去传感器仓就到终点（每次都说））**NOVA**：We need the Sensor cache before the EARTH node.

**过程中**

- （触发：电量剩不到 2 且没到终点（只说一次））**NOVA**：Careful, the probe is almost out of power.

**完成**

- **COMPASS**：EARTH CRYSTAL UNLOCKED. AUTHORITY KEY. VALUE 8. ID A7-3.
- **NOVA**：A crystal! It slid into the first socket of your Star Compass. It's the Authority key: it decides who can give the Compass orders.
- **NOVA**：It opened an old archive, too: DEEP STAR. Project Voyager's underwater research station.
- **NOVA**：Wait. Something in your journal says something different. Which one?

**过程中**

- （触发：选 facilities）**NOVA**：Yes! NAVIGATOR told us there were no underwater stations.
- **NAVIGATOR**：DEEP STAR was shut down in 2024. That archive is old.
- **NOVA**：Maybe. Or maybe not. Let's keep both in the journal.

**过程中**

- （触发：选 signals）**NOVA**：Hmm, that one doesn't talk about underwater stations. Look again.

### 完成、退出与衔接

- 入口：5.1 完成后同一界面接着做；中途离开后从 Items → 星盘进入。
- 完成：按 Send probe 到达后弹出奖励卡 EARTH crystal 和证据卡 DEEP STAR archive；NOVA 请孩子在日志里找出矛盾的线索（三个选项：NAVIGATOR's facility list / Three signals / Route decoded，选错可以再选）；选对后 NAVIGATOR 解释，NOVA 说两条都留着；播完后显示 Mission 5 complete（按钮 Back to the harbour）。
- 中途离开：走到一半的路线保留（可以 Undo）。

### 谜题数据

- 地点：Launch(H)、Charging buoy(B, +5)、Reef gap(C)、Sensor cache(T)、Kelp station(D, +4)、EARTH node(A)
- 边（耗电）：H–T 5，H–B 3，H–C 2，C–B 2，C–D 3，B–T 4，T–D 2，T–A 6，D–A 5
- 起始 6 格电，最多 8 格；每个充电点只能用一次；必须先到 Sensor cache 再到 EARTH node。
- 验证：就算允许来回走，也只有两条路线能到：H-B-T-D-A（剩 1 格）和 H-C-B-T-D-A（剩 0 格），两条都算对。
- EARTH 晶石（游戏内文字）：EARTH CRYSTAL · AUTHORITY KEY · VALUE 8 · ID A7-3
- DEEP STAR 档案（游戏内文字）：DEEP STAR · Project Voyager's underwater research station · 40 m below the sea near Cabo · Built 2020

### 答案

H-B-T-D-A 或 H-C-B-T-D-A。

### 提示（由浅到深，第三级不直接给答案；游戏里不显示）

1. The direct way needs more power than the probe has. Which charger can you reach first?
2. Charging only adds up to 8. Plan so you arrive at each charger with some power used.
3. Go to the Sensor cache before the end, and think about which charger is on the way from there.

### 备注

路线数据沿用原题（就算允许来回走也恰好两解）。电量上限让"先充电"有讲究：电满时充电会浪费。

## 章节出口

5.1 和 5.2 都完成后本章结束。EARTH 晶石第一次出现，放进星盘的第一个插槽（Authority Key，数值 8，识别码 A7-3）。晶石还打开了一份旧档案：DEEP STAR，Project Voyager 的海底研究站。孩子在日志里找出和它矛盾的线索：第 3 章 NAVIGATOR 说"没有海底研究站"。问起时，NAVIGATOR 说 DEEP STAR 2024 年就关了，档案是旧的。现在还不能判断谁对，两条都留在日志里。
