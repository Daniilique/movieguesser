import { FormEvent, useId, useRef, useState } from 'react'
import { Movie, exact, search } from './game'

/** Film title combobox. With onEmpty, submitting an empty box calls it instead of asking for a title. */
export function GuessInput({ onGuess, onEmpty, exclude }: { onGuess: (m: Movie) => void; onEmpty?: () => void; exclude?: string[] }) {
  const [text, setText] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [error, setError] = useState('')
  const id = useId(), input = useRef<HTMLInputElement>(null)
  const options = open ? search(text, exclude) : []
  const choose = (m: Movie) => { setText(m.title); setOpen(false); setAt(-1); setError(''); input.current?.focus() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (open && at >= 0 && options[at]) return choose(options[at])
    if (!text.trim() && onEmpty) return onEmpty()
    const m = exact(text) ?? (options.length === 1 ? options[0] : undefined)
    if (!m) return setError(text.trim() ? 'Pick a film from the list.' : 'Type a film title first.')
    if (exclude?.includes(m.id)) return setError('You already guessed that one.')
    setText(''); setOpen(false); setError('')
    onGuess(m)
  }
  return (
    <form className="guess" onSubmit={submit}>
      <div className="combo">
        <input ref={input} value={text} autoFocus autoComplete="off" spellCheck={false} placeholder="Type a film title" aria-label="Film title"
          role="combobox" aria-expanded={options.length > 0} aria-controls={id} aria-autocomplete="list" aria-describedby={id + 'e'}
          aria-activedescendant={at >= 0 && options[at] ? `${id}-${at}` : undefined}
          onChange={e => { setText(e.target.value); setOpen(true); setAt(-1); setError('') }}
          onBlur={() => setOpen(false)}
          onKeyDown={e => {
            // Holding Enter must not run on into an empty submit
            if (e.key === 'Enter' && e.repeat) return e.preventDefault()
            if (e.key === 'Escape') setOpen(false)
            if (!options.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
            e.preventDefault()
            setAt((at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + options.length) % options.length)
          }} />
        {options.length > 0 && (
          <ul id={id} role="listbox">
            {options.map((m, i) => (
              <li key={m.id} id={`${id}-${i}`} role="option" aria-selected={i === at} onMouseDown={e => { e.preventDefault(); choose(m) }}>{m.title}</li>
            ))}
          </ul>
        )}
      </div>
      <button className="primary">Guess</button>
      <p id={id + 'e'} className="error" role="alert">{onEmpty && !text.trim() ? '' : error}</p>
    </form>
  )
}
