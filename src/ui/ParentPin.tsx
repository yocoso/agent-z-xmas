import { useState } from 'react'
import './parent-pin.css'

/** The parent code asked for after holding the parent button. A child lock only: it is visible in the app's code. */
export const PARENT_PIN = '6206'

/** Code entry before Parent controls: four digits on a keypad; a wrong code clears and says so. */
export function ParentPin({ onUnlock, onCancel }: { onUnlock: () => void; onCancel: () => void }) {
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const press = (digit: string) => {
    const next = (code + digit).slice(0, PARENT_PIN.length)
    setWrong(false)
    if (next.length < PARENT_PIN.length) { setCode(next); return }
    if (next === PARENT_PIN) { onUnlock(); return }
    setCode('')
    setWrong(true)
  }
  return <main className="ch-shell ch-parent ch-pin" aria-labelledby="ch-pin-title">
    <h2 id="ch-pin-title">Parent code</h2>
    <p className="ch-pin-dots" data-testid="pin-dots" aria-label={`${code.length} of ${PARENT_PIN.length} digits entered`}>
      {Array.from({ length: PARENT_PIN.length }, (_, i) => <span key={i} className={i < code.length ? 'on' : undefined} />)}
    </p>
    <p className="ch-pin-msg" role="status">{wrong ? 'Wrong code. Try again.' : 'Enter the 4-digit code.'}</p>
    <div className="ch-pin-pad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d =>
        <button key={d} data-testid={`pin-${d}`} onClick={() => press(d)}>{d}</button>)}
      <button className="ch-pin-side" disabled={!code} onClick={() => setCode(code.slice(0, -1))} aria-label="Delete">⌫</button>
      <button data-testid="pin-0" onClick={() => press('0')}>0</button>
      <button className="ch-pin-side" data-testid="pin-cancel" onClick={onCancel}>Cancel</button>
    </div>
  </main>
}
