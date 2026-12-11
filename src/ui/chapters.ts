/**
 * Which content each mission uses. A mission without content here is planned, not playable.
 * Add a line when a chapter is built (and set its `status` to "playable" in content/campaign.json).
 */
import campaign from '../../content/campaign.json'
import ch01 from '../../content/ch01/chapter.json'
import ch02 from '../../content/ch02/chapter.json'
import ch03 from '../../content/ch03/chapter.json'
import ch04 from '../../content/ch04/chapter.json'
import ch05 from '../../content/ch05/chapter.json'
import ch06 from '../../content/ch06/chapter.json'
import ch07 from '../../content/ch07/chapter.json'
import ch08 from '../../content/ch08/chapter.json'
import ch09 from '../../content/ch09/chapter.json'
import ch10 from '../../content/ch10/chapter.json'
import type { Chapter } from '../contracts/chapter'

export const chapterContent: Record<string, Chapter> = {
  'day-01': ch01 as unknown as Chapter,
  'day-02': ch02 as unknown as Chapter,
  'day-03': ch03 as unknown as Chapter,
  'day-04': ch04 as unknown as Chapter,
  'day-05': ch05 as unknown as Chapter,
  'day-06': ch06 as unknown as Chapter,
  'day-07': ch07 as unknown as Chapter,
  'day-08': ch08 as unknown as Chapter,
  'day-09': ch09 as unknown as Chapter,
  'day-10': ch10 as unknown as Chapter,
}

export type CampaignChapter = (typeof campaign.chapters)[number]

/** One mission as the mission list and the debug menu see it. */
export interface MissionInfo {
  chapter: CampaignChapter
  /** Content exists, so the mission can be played once it opens. */
  built: boolean
  progress: { solved: number; total: number }
  complete: boolean
  /** The call has been answered, so the mission can be re-entered before its date. */
  started?: boolean
  clues: number
}

export const missions = campaign.chapters
