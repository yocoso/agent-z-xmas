import endeavourBlueprint from '../assets/ch02/briefing.webp'
import cruiseShipBlueprint from '../assets/ch03/briefing.webp'
import compassBlueprint from '../assets/ch04/briefing.webp'
import archBlueprint from '../assets/ch05/briefing.webp'
import theatreBlueprint from '../assets/ch06/briefing.webp'
import bayBlueprint from '../assets/ch07/briefing.webp'
import dayEightBlueprint from '../assets/ch08/briefing.webp'
import dayNineBlueprint from '../assets/ch09/briefing.webp'
import dayTenBlueprint from '../assets/ch10/briefing.webp'

const blueprints: Record<string, { src: string; alt: string }> = {
  'day-02': { src: endeavourBlueprint, alt: 'Blueprint of a space shuttle' },
  'day-03': { src: cruiseShipBlueprint, alt: 'Blueprint of a cruise ship' },
  'day-04': { src: compassBlueprint, alt: 'Blueprint of the Star Compass' },
  'day-05': { src: archBlueprint, alt: "Blueprint of the arch at Land's End" },
  'day-06': { src: theatreBlueprint, alt: 'Blueprint of the Teatro Ángela Peralta façade' },
  'day-07': { src: bayBlueprint, alt: 'Blueprint of Puerto Vallarta Bay' },
  'day-08': { src: dayEightBlueprint, alt: 'Blueprint of a cruise ship at sea' },
  'day-09': { src: dayNineBlueprint, alt: 'Blueprint of three crystal layers sending a signal' },
  'day-10': { src: dayTenBlueprint, alt: 'Blueprint of the sun sending a wave towards the Earth and a satellite' },
}

export function BriefingArt({ chapterId }: { chapterId: string }) {
  const blueprint = blueprints[chapterId]
  if (!blueprint) return <RadarArt chapterId={chapterId} />
  return <img className="ch-briefing-art" {...blueprint}
    width={1536} height={1024} />
}

const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })

/** Today on this device, as YYYY-MM-DD, to compare with a mission's date. */
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/**
 * The next mission as an agent briefing: header strip, blueprint picture, Mission / Date / Objective, and a note
 * on whether it can be entered (before its day: locked; on its day but not built yet: coming soon).
 */
export function MissionBriefing({ chapter, objective }: {
  chapter: { id: string; day: number; date: string; title?: string; status?: string }; objective: string
}) {
  const reached = todayIso() >= chapter.date
  return <article className="ch-briefing" aria-label="Mission briefing">
    <header className="ch-briefing-head"><span className="ch-briefing-dot" aria-hidden="true" />Mission briefing
      <span className="ch-briefing-secret">Top secret</span></header>
    <BriefingArt chapterId={chapter.id} />
    <dl className="ch-briefing-fields">
      <dt>Mission</dt><dd className="ch-briefing-title">{String(chapter.day).padStart(2, '0')} · {chapter.title}</dd>
      <dt>Date</dt><dd>{longDate.format(new Date(chapter.date))}</dd>
      <dt>Objective</dt><dd>{objective}</dd>
    </dl>
    <p className="ch-briefing-lock"><span aria-hidden="true">🔒</span> {!reached
      ? 'Not open yet. This file unlocks on the day of the mission.'
      : 'Today is the day, but this mission is still being prepared.'}</p>
  </article>
}

/** Fallback briefing picture for a chapter without its own drawing: a radar scope, nothing that hints at the story. */
function RadarArt({ chapterId }: { chapterId: string }) {
  const n = chapterId.replace(/\D/g, '').padStart(2, '0')
  return <svg className="ch-briefing-art" viewBox="0 0 320 180" role="img" aria-label="Radar scope">
    <defs>
      <pattern id="rd-grid" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M16 0H0V16" fill="none" stroke="#5fb3c7" strokeOpacity=".14" strokeWidth="1" />
      </pattern>
      <radialGradient id="rd-sweep" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(160 92) scale(70)">
        <stop offset="0" stopColor="#7dffb0" stopOpacity=".35" /><stop offset="1" stopColor="#7dffb0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="320" height="180" fill="#0b2a3a" />
    <rect width="320" height="180" fill="url(#rd-grid)" />
    <g fill="none" stroke="#bfe9f5" strokeOpacity=".55">
      <circle cx="160" cy="92" r="24" /><circle cx="160" cy="92" r="46" /><circle cx="160" cy="92" r="68" />
      <path d="M160 20 V164 M88 92 H232" strokeOpacity=".3" />
    </g>
    <path d="M160 92 L160 24 A68 68 0 0 1 218 56 Z" fill="url(#rd-sweep)" />
    <circle cx="196" cy="70" r="3" fill="#ffc77d" />
    <g fill="#bfe9f5" fontFamily="ui-monospace, monospace" fontSize="9" letterSpacing=".08em">
      <text x="12" y="20">CASE {n} · SIGNAL</text>
      <text x="12" y="168">SOURCE: CLASSIFIED</text>
      <text x="246" y="20" fill="#ffc77d">SCANNING</text>
    </g>
  </svg>
}
