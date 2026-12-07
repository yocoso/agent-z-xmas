# 第六章美术说明（给 UI 端）

第六章在 Mazatlán 老城区，平安夜。星盘指向老剧院 Teatro Ángela Peralta。新素材的编号已登记在 `content/assets.json`（`file` 为空、`status: needs-art`）。

## 风格

和前几章一致：写实的当代插画，色调安静，手机上看得清。不画人物、界面元素和水印；孩子要读的文字（剧院门口的说明牌）由 UI 用 HTML 画，图上的牌子留白。WebP，文件放在 `src/assets/ch06/`。

## 场景图

`art.oldtown`，竖屏可左右滑动的宽图（与前几章场景图同尺寸）：Mazatlán 老城区的小广场，上午阳光。中间是老剧院（新古典风格的浅色立面，门口有一块空白的说明牌）；左前方停着一辆 pulmonía（Mazatlán 特有的白色敞篷小出租车）；右后方远处是大教堂的两座高塔。三处清楚、互不重叠，便于放热点 `hs.theatre`、`hs.pulmonia`、`hs.cathedral`。

## 特写（1024 × 1024）

| 编号 | 内容 |
|---|---|
| `art.theatre` | 老剧院正面，门边的说明牌留白（文字由 UI 画）。 |
| `art.pulmonia` | 一辆 pulmonía 停在街边。 |
| `art.cathedral` | 大教堂和它的两座高塔。 |
| `art.crystal.time` | TIME 晶石：一块小小的蓝色晶体，微微发光，不写字。 |
| `art.compass.time` | 星盘（和前几章同一个星盘）：第一个槽是绿色 EARTH 晶石，第二个槽是蓝色 TIME 晶石，第三个槽空着。 |

## 任务简报图

和第 2–5 天同样的蓝图风格（1536 × 1024），登记在 `src/ui/BriefingArt.tsx`：

- `day-06`（第 5 章结案页显示）：Mazatlán 老剧院的立面蓝图。不画晶石、日志、DEEP STAR，不写字。
- `day-07`（第 6 章结案页显示）：Puerto Vallarta 海湾的蓝图，海面和礁石轮廓。不画鱼的种类、生态图表或晶石，不写字。
