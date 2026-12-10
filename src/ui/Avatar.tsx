/** Small speaker portraits and tool icons, drawn inline so they work offline and take the speaker's colour. */
import type { ReactNode } from 'react'

const faces: Record<string, ReactNode> = {
  // Robot head: antenna, screen face, two eyes, smile
  NOVA: <>
    <line x1="12" y1="2.5" x2="12" y2="5.5" /><circle cx="12" cy="2.5" r="1" fill="currentColor" />
    <rect x="4.5" y="5.5" width="15" height="12" rx="3.5" />
    <circle cx="9" cy="11" r="1.4" fill="currentColor" /><circle cx="15" cy="11" r="1.4" fill="currentColor" />
    <path d="M9.5 14.5q2.5 1.6 5 0" /><line x1="3" y1="10" x2="3" y2="13" /><line x1="21" y1="10" x2="21" y2="13" />
    <path d="M8 17.5v3h8v-3" />
  </>,
  // Headquarters operator: head with headset and microphone
  HQ: <>
    <circle cx="12" cy="9.5" r="4" /><path d="M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5" />
    <path d="M6.5 10a5.5 5.5 0 0 1 11 0" /><rect x="5" y="9" width="2.4" height="3.6" rx="1" fill="currentColor" />
    <rect x="16.6" y="9" width="2.4" height="3.6" rx="1" fill="currentColor" /><path d="M17.8 12.6q0 2.4-3.3 2.6" />
  </>,
  // Central AI: a brain (two halves with folds) with two network nodes
  NAVIGATOR: <>
    <path d="M11.5 4.5a3 3 0 0 0-5 1.6 3 3 0 0 0-2.3 3.9 3.2 3.2 0 0 0 .6 5.2 3 3 0 0 0 3.2 3.5 2.8 2.8 0 0 0 3.5 1.3z" />
    <path d="M12.5 4.5a3 3 0 0 1 5 1.6 3 3 0 0 1 2.3 3.9 3.2 3.2 0 0 1-.6 5.2 3 3 0 0 1-3.2 3.5 2.8 2.8 0 0 1-3.5 1.3z" />
    <path d="M12 4.6v15.4" /><path d="M8 8.5q1.6.4 2 2" /><path d="M6.8 13q1.8-.3 2.8 1.2" /><path d="M16 8.5q-1.6.4-2 2" /><path d="M17.2 13q-1.8-.3-2.8 1.2" />
    <circle cx="9" cy="17" r=".8" fill="currentColor" /><circle cx="15" cy="17" r=".8" fill="currentColor" />
  </>,
  // Dr. Orion: person with glasses
  ORION: <>
    <circle cx="12" cy="9" r="4" /><path d="M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5" />
    <circle cx="10.3" cy="9" r="1.2" /><circle cx="13.7" cy="9" r="1.2" /><line x1="11.5" y1="9" x2="12.5" y2="9" />
  </>,
  // Star Compass: compass rose
  COMPASS: <>
    <circle cx="12" cy="12" r="8.5" /><path d="M12 5l2 7-2 7-2-7z" fill="currentColor" /><path d="M5 12l7-1.6L19 12l-7 1.6z" />
  </>,
  // Radio: speaker with sound waves
  RADIO: <>
    <rect x="3.5" y="8" width="11" height="10" rx="1.5" /><circle cx="9" cy="13" r="2.4" /><line x1="6" y1="8" x2="12" y2="4" />
    <path d="M17 10q1.6 3 0 6" /><path d="M19.5 8.5q2.6 4.5 0 9" />
  </>,
}

/** 9.2: both callers look exactly like Dr. Orion. */
const SAME_FACE: Record<string, string> = { 'CALLER 1': 'ORION', 'CALLER 2': 'ORION' }

export function Avatar({ speaker, size = 'small' }: { speaker: string; size?: 'small' | 'large' }) {
  const face = faces[SAME_FACE[speaker] ?? speaker]
  return <span className={`ch-avatar ch-avatar-${size}`} data-speaker={speaker} aria-hidden="true">
    {face
      ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{face}</svg>
      : <b>{speaker.slice(0, 1)}</b>}
  </span>
}

const tools: Record<'back' | 'journal' | 'items' | 'pause', ReactNode> = {
  back: <path d="M19 12H5m6 6-6-6 6-6" strokeWidth="2" />,
  journal: <><path d="M5 3.5h12.5a1.5 1.5 0 0 1 1.5 1.5v15H6.5A1.5 1.5 0 0 1 5 18.5z" /><line x1="8" y1="3.5" x2="8" y2="20" />
    <line x1="11" y1="8" x2="16" y2="8" /><line x1="11" y1="11.5" x2="16" y2="11.5" /></>,
  items: <><path d="M4 8.5h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M8.5 8.5V6.5a3.5 3.5 0 0 1 7 0v2" />
    <line x1="4" y1="13" x2="20" y2="13" /><rect x="10.5" y="11.5" width="3" height="3" rx=".5" /></>,
  pause: <><line x1="9" y1="6" x2="9" y2="18" strokeWidth="2.6" /><line x1="15" y1="6" x2="15" y2="18" strokeWidth="2.6" /></>,
}

export function ToolIcon({ name }: { name: keyof typeof tools }) {
  return <svg className="ch-tool-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{tools[name]}</svg>
}
