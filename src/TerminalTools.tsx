const digits = '1234567890'.split('')

export function TerminalTools({ draft, marks, edit, mark }: {
  draft: string
  marks: string[]
  edit: (next: string) => void
  mark: (id: string) => void
}) {
  return <>
    <label className="field">Four-digit PIN<input inputMode="numeric" maxLength={4} value={draft}
      onChange={event => edit(event.target.value.replace(/\D/g, ''))} autoComplete="off" /></label>
    <div className="keypad row" role="group" aria-label="PIN keypad">
      {digits.map(digit => <button type="button" key={digit} disabled={draft.length >= 4}
        aria-label={`Enter ${digit}`} onClick={() => edit(draft + digit)}>{digit}</button>)}
      <button type="button" disabled={!draft} onClick={() => edit(draft.slice(0, -1))}>Delete digit</button>
    </div>
    <details className="workbench">
      <summary>Deduction notes</summary>
      <p>Cross out digits you have ruled out. Mark candidates for any position.</p>
      <div className="row" role="group" aria-label="Eliminated digits">
        {digits.map(digit => <button type="button" key={digit} className="elimination"
          aria-label={`Eliminate ${digit}`} aria-pressed={marks.includes('digit:' + digit)}
          onClick={() => mark('digit:' + digit)}>{digit}</button>)}
      </div>
      {[1, 2, 3, 4].map(position => <fieldset key={position}>
        <legend>Position {position}</legend>
        <div className="row">
          {digits.map(digit => {
            const id = `position:${position}:${digit}`
            return <button type="button" key={digit} aria-label={`Position ${position}, possible digit ${digit}`}
              aria-pressed={marks.includes(id)} onClick={() => mark(id)}>{digit}</button>
          })}
        </div>
      </fieldset>)}
    </details>
  </>
}
