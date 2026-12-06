import { useEffect, useState } from 'react'

const recordings = import.meta.glob<string>('./recordings/*.wav', { eager: true, query: '?url', import: 'default' })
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
  player = undefined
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
  const recording = recordings['./recordings/' + id + '.wav']
  if (recording) {
    player = new Audio(recording)
    player.playbackRate = pace
    player.onended = () => { if (request === generation) onEnded?.() }
    player.play().catch(speak)
  } else {
    speak()
  }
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
