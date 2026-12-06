import { useEffect, useRef, useState } from 'react'

export function HoldButton({ onHold }: { onHold: () => void }) {
  const timer = useRef<number | undefined>()
  const origin = useRef<{ x: number; y: number }>()
  const [holding, setHolding] = useState(false)
  function cancel() {
    window.clearTimeout(timer.current)
    timer.current = undefined
    origin.current = undefined
    setHolding(false)
  }
  function start() {
    if (timer.current !== undefined) return
    setHolding(true)
    timer.current = window.setTimeout(() => {
      cancel()
      onHold()
    }, 750)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return <button type="button" className={`hold-parent ${holding ? 'holding' : ''}`}
    aria-label="Parent settings, hold to open" title="Hold to open parent settings"
    onContextMenu={event => event.preventDefault()}
    onPointerDown={event => {
      if (event.button !== 0) return
      origin.current = { x: event.clientX, y: event.clientY }
      event.currentTarget.setPointerCapture(event.pointerId)
      start()
    }}
    onPointerMove={event => {
      if (origin.current && Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 14) cancel()
    }}
    onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
    onKeyDown={event => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault()
        start()
      }
    }}
    onKeyUp={event => {
      if (event.key === ' ' || event.key === 'Enter') cancel()
    }}>
    <span aria-hidden="true">⚙</span>
  </button>
}
