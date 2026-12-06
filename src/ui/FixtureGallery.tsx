import { useState } from 'react'
import fixtures from '../../content/ch01/fixtures/views.json'
import type { ViewModel } from '../contracts/view'
import { ChapterView } from './ChapterView'

export default function FixtureGallery() {
  const [index, setIndex] = useState(0)
  const fixture = fixtures[index]
  return <>
    <nav className="ch-fixtures" aria-label="View fixtures">
      <button disabled={!index} onClick={() => setIndex(index - 1)}>Previous</button>
      <label>Fixture <select value={index} onChange={e => setIndex(Number(e.target.value))}>
        {fixtures.map(({ name }, i) => <option key={name} value={i}>{i + 1}. {name}</option>)}
      </select></label>
      <button disabled={index === fixtures.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
    </nav>
    <ChapterView key={fixture.name} view={fixture.view as ViewModel} dispatch={() => {}} preview />
  </>
}
