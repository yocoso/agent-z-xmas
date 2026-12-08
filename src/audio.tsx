import { useEffect, useState, useSyncExternalStore } from 'react'

const recordings = import.meta.glob<string>('./recordings/*.wav', { eager: true, query: '?url', import: 'default' })
const chapterRecordings = import.meta.glob<string>('./assets/ch*/voice/*.m4a', {
  eager: true, query: '?url&no-inline', import: 'default',
})
const chapterVariants = import.meta.glob<Record<string, Record<string, string>>>('./assets/ch*/voice/variants.json', {
  eager: true, import: 'default',
})
let player: HTMLAudioElement | undefined
let generation = 0
let pace = 1

/** What is playing now, so a play button can show Pause for its own line. `key` is the line's id and text. */
export interface NarrationState { key: string | null; status: 'idle' | 'playing' | 'paused' }
let state: NarrationState = { key: null, status: 'idle' }
let source: 'clip' | 'speech' | null = null
const listeners = new Set<() => void>()
function setState(next: NarrationState) {
  state = next
  listeners.forEach(listener => listener())
}
const narrationKey = (id: string, text: string) => `${id}\n${text}`

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function useNarrationState(): NarrationState {
  return useSyncExternalStore(subscribe, () => state)
}

/** True when this line is the one playing or paused. */
export function isNarrating(current: NarrationState, id: string, text: string) {
  return current.status !== 'idle' && current.key === narrationKey(id, text)
}

export function pauseNarration() {
  if (state.status !== 'playing') return
  if (source === 'clip') player?.pause()
  else window.speechSynthesis?.pause()
  setState({ ...state, status: 'paused' })
}

export function resumeNarration() {
  if (state.status !== 'paused') return
  if (source === 'clip') void player?.play().catch(() => {})
  else window.speechSynthesis?.resume()
  setState({ ...state, status: 'playing' })
}

/** The play button: start this line, or pause / resume it if it is the line already playing. */
export function toggleNarration(id: string, text: string, start: () => void) {
  if (!isNarrating(state, id, text)) start()
  else if (state.status === 'playing') pauseNarration()
  else resumeNarration()
}

export function setNarrationPace(value: number) {
  pace = value
  if (player) player.playbackRate = pace
}

export function stopAudio() {
  generation++
  player?.pause()
  if (player) player.onended = null
  window.speechSynthesis?.cancel()
  source = null
  if (state.status !== 'idle') setState({ key: null, status: 'idle' })
}

export function playNarration(id: string, text: string, onUnavailable?: (message: string) => void, onEnded?: () => void) {
  stopAudio()
  const request = generation
  const key = narrationKey(id, text)
  const finished = () => {
    if (request !== generation) return
    source = null
    setState({ key: null, status: 'idle' })
  }
  function speak() {
    if (request !== generation) return
    const voices = window.speechSynthesis?.getVoices() ?? []
    const voice = voices.find(candidate => candidate.localService && candidate.lang === 'en-US') ??
      voices.find(candidate => candidate.localService && candidate.lang.startsWith('en'))
    if (!voice) {
      finished()
      onUnavailable?.('Device narration unavailable. Read the text on this screen.')
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.rate = 0.9 * pace
    utterance.onend = () => { if (request === generation) { finished(); onEnded?.() } }
    utterance.onerror = () => {
      if (request === generation) { finished(); onUnavailable?.('Narration unavailable. Read the text on this screen.') }
    }
    source = 'speech'
    setState({ key, status: 'playing' })
    window.speechSynthesis.speak(utterance)
  }
  const [chapter, line] = id.split(':')
  const voiceDirectory = `./assets/${chapter}/voice`
  const clip = chapterVariants[`${voiceDirectory}/variants.json`]?.[line]?.[text] ?? line
  const recording = clip
    ? chapterRecordings[`${voiceDirectory}/${clip}.m4a`]
    : recordings[`./recordings/${id}.wav`]
  if (recording) {
    // Reuse the media element so Safari can keep its playback permission between lines.
    player ??= new Audio()
    player.src = recording
    player.playbackRate = pace
    player.onended = () => { if (request === generation) { finished(); onEnded?.() } }
    source = 'clip'
    setState({ key, status: 'playing' })
    player.play().catch((error: unknown) => {
      if (request !== generation) return
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        finished()
        onUnavailable?.('Tap Play to hear this line.')
      } else speak()
    })
  } else {
    speak()
  }
}

export function enableNarrationFromGesture() {
  if (player?.paused && state.status === 'playing') void player.play().catch(() => {})
}

export function Listen({ id, text, label = 'Listen' }: { id: string; text: string; label?: string }) {
  const [status, setStatus] = useState('')
  const narration = useNarrationState()
  const playing = isNarrating(narration, id, text) && narration.status === 'playing'
  useEffect(() => { setStatus('') }, [id])

  function play() {
    setStatus('')
    toggleNarration(id, text, () => playNarration(id, text, setStatus))
  }

  const name = playing ? 'Pause' : label
  return <><button className="listen" type="button" aria-label={name} title={name} aria-pressed={playing} onClick={play}>
      <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>{label !== 'Listen' && <span>{label}</span>}</button>
    {status && <span className="listen-status" role="status">{status}</span>}</>
}
