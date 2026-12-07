import { useEffect, useState } from 'react'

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

export function setNarrationPace(value: number) {
  pace = value
  if (player) player.playbackRate = pace
}

export function stopAudio() {
  generation++
  player?.pause()
  if (player) player.onended = null
  window.speechSynthesis?.cancel()
}

export function playNarration(id: string, text: string, onUnavailable?: (message: string) => void, onEnded?: () => void) {
  stopAudio()
  const request = generation
  function speak() {
    if (request !== generation) return
    const voices = window.speechSynthesis?.getVoices() ?? []
    const voice = voices.find(candidate => candidate.localService && candidate.lang === 'en-US') ??
      voices.find(candidate => candidate.localService && candidate.lang.startsWith('en'))
    if (!voice) {
      onUnavailable?.('Device narration unavailable. Read the text on this screen.')
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.rate = 0.9 * pace
    utterance.onend = () => { if (request === generation) onEnded?.() }
    utterance.onerror = () => {
      if (request === generation) onUnavailable?.('Narration unavailable. Read the text on this screen.')
    }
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
    player.onended = () => { if (request === generation) onEnded?.() }
    player.play().catch((error: unknown) => {
      if (request !== generation) return
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        onUnavailable?.('Tap Play to hear this line.')
      } else speak()
    })
  } else {
    speak()
  }
}

export function enableNarrationFromGesture() {
  if (player?.paused) void player.play().catch(() => {})
}

export function Listen({ id, text, label = 'Listen' }: { id: string; text: string; label?: string }) {
  const [status, setStatus] = useState('')
  useEffect(() => { setStatus('') }, [id])

  function play() {
    setStatus('')
    playNarration(id, text, setStatus)
  }

  return <><button className="listen" type="button" aria-label={label} title={label} onClick={play}>
      <span aria-hidden="true">▶</span>{label !== 'Listen' && <span>{label}</span>}</button>
    {status && <span className="listen-status" role="status">{status}</span>}</>
}
