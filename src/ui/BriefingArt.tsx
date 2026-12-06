/**
 * Blueprint-style picture for the next mission's briefing card, drawn inline so it works offline.
 * Chapter 2 (the Endeavour archive): a space shuttle under a target reticle. Other chapters get a radar scope until
 * they have their own picture. The UI side may replace any of them with art; none may hint at the chapter's answers.
 */
export function BriefingArt({ chapterId }: { chapterId: string }) {
  if (chapterId !== 'day-02') return <RadarArt chapterId={chapterId} />
  return <svg className="ch-briefing-art" viewBox="0 0 320 180" role="img" aria-label="Blueprint of a space shuttle">
    <defs>
      <pattern id="bp-grid" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M16 0H0V16" fill="none" stroke="#5fb3c7" strokeOpacity=".18" strokeWidth="1" />
      </pattern>
    </defs>
    <rect width="320" height="180" fill="#0b2a3a" />
    <rect width="320" height="180" fill="url(#bp-grid)" />
    {/* shuttle, side view, nose to the right */}
    <g fill="none" stroke="#bfe9f5" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M58 104 L92 92 L214 88 Q246 88 262 98 Q246 108 214 108 L92 108 Z" />
      <path d="M118 108 L156 136 L196 136 L182 108" />
      <path d="M92 92 L74 62 L104 62 L130 90" />
      <path d="M214 88 L226 92 L238 92" opacity=".7" />
      <circle cx="236" cy="96" r="2.4" />
      <path d="M58 104 L44 98 M58 104 L44 110" />
      <path d="M100 98 H200" strokeDasharray="4 4" opacity=".6" />
    </g>
    {/* target reticle */}
    <g stroke="#ffc77d" strokeWidth="1.4" fill="none">
      <circle cx="176" cy="98" r="30" opacity=".85" />
      <circle cx="176" cy="98" r="44" opacity=".35" strokeDasharray="3 5" />
      <path d="M176 58 V74 M176 122 V138 M136 98 H152 M200 98 H216" />
    </g>
    {/* labels */}
    <g fill="#bfe9f5" fontFamily="ui-monospace, monospace" fontSize="9" letterSpacing=".08em">
      <text x="12" y="20">CASE 02 · TARGET FILE</text>
      <text x="12" y="168">34.0157° N · 118.2863° W</text>
      <text x="236" y="20" fill="#ffc77d">TARGET</text>
    </g>
  </svg>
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
