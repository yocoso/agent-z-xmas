import { useEffect, useRef, useState } from 'react'
import { playNarration, stopAudio } from './audio'

interface Recognition {
  processLocally: boolean
  lang: string
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}
interface LocalSpeech {
  new (): Recognition
  available(options: { langs: string[]; processLocally: true }): Promise<string>
}
type ReplyMode = 'tap' | 'voice' | 'listening' | 'fallback'

export function CallAnswer({ onAnswer }: { onAnswer: () => void }) {
  const [mode, setMode] = useState<ReplyMode>('tap')
  const speech = useRef<LocalSpeech>()
  const cleanup = useRef<() => void>()
  const optedOut = useRef(false)

  useEffect(() => {
    let active = true
    const api = window as Window & { SpeechRecognition?: LocalSpeech; webkitSpeechRecognition?: LocalSpeech }
    const constructor = api.SpeechRecognition ?? api.webkitSpeechRecognition
    if (constructor && 'processLocally' in constructor.prototype && typeof constructor.available === 'function') {
      void constructor.available({ langs: ['en-US'], processLocally: true }).then(status => {
        if (active && !optedOut.current && status === 'available') {
          speech.current = constructor
          setMode('voice')
        }
      }).catch(() => {})
    }
    const call = () => playNarration('incoming-call', 'Agent Z, this is Headquarters. Do you copy?')
    const synthesizer = window.speechSynthesis
    const retryWhenVoicesLoad = () => { if (active && !optedOut.current) call() }
    if (synthesizer && synthesizer.getVoices().length === 0) {
      synthesizer.addEventListener('voiceschanged', retryWhenVoicesLoad, { once: true })
    }
    call()
    function onHidden() {
      if (!document.hidden || !cleanup.current) return
      cleanup.current()
      setMode('fallback')
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      active = false
      synthesizer?.removeEventListener('voiceschanged', retryWhenVoicesLoad)
      document.removeEventListener('visibilitychange', onHidden)
      cleanup.current?.()
    }
  }, [])

  function reply() {
    optedOut.current = true
    const constructor = speech.current
    if (mode !== 'voice' || !constructor) {
      cleanup.current?.()
      onAnswer()
      return
    }

    stopAudio()
    try {
      const recognition = new constructor()
      recognition.processLocally = true
      if (!recognition.processLocally) {
        setMode('fallback')
        return
      }
      recognition.lang = 'en-US'
      const timeout = window.setTimeout(fallback, 9000)
      function stop() {
        window.clearTimeout(timeout)
        cleanup.current = undefined
        recognition.onresult = recognition.onerror = recognition.onend = null
        recognition.abort()
      }
      function fallback() {
        stop()
        setMode('fallback')
      }
      cleanup.current = stop
      recognition.onresult = event => {
        const heard = Array.from(event.results).some(result => Array.from(result).some(({ transcript }) =>
          /^(?:yes|yeah|yep|affirmative|copy(?: that)?|i copy|(?:agent z|agent zee|agent zed) (?:here|receiving)|(?:i am|i'm) here|i can hear you|loud and clear)[.!?, ]*$/i.test(transcript.trim())))
        if (heard) {
          stop()
          onAnswer()
        } else {
          fallback()
        }
      }
      recognition.onerror = recognition.onend = fallback
      setMode('listening')
      recognition.start()
    } catch {
      cleanup.current?.()
      setMode('fallback')
    }
  }

  return <>
    <button type="button" className="call-answer" onClick={reply}>
      <span className="call-microphone" aria-hidden="true" />
      {mode === 'voice' ? 'Answer HQ' : 'Agent Z, receiving'}
    </button>
    {mode === 'voice' && <small className="call-reply-status">Tap the mic, then say “Yes” or “I copy.”</small>}
    {mode === 'listening' && <small className="call-reply-status" role="status">Listening… Say “Yes” or tap again to answer.</small>}
    {mode === 'fallback' && <small className="call-reply-status" role="status">Tap to answer HQ.</small>}
  </>
}
