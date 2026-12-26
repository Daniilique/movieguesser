import { useState } from 'react'
import { Dle, Movie, byId, compare, dailyMoviedle, dayNumber, load, longTitle, randomMovie, titleHint, update } from './game'
import { GuessInput } from './GuessInput'

const words = { hit: 'match', near: 'close', miss: 'no match' }

export function Moviedle({ day }: { day: string | null }) {
  const [film, setFilm] = useState<Movie>(() => day ? dailyMoviedle(day) : randomMovie())
  const [state, setState] = useState<Dle>(() => (day && load()[day]?.dle) || { guesses: [] })
  const [copied, setCopied] = useState('')
  const save = (s: Dle) => { setState(s); if (day) update(day, d => { d.dle = s }) }
  const guesses = state.guesses.map(id => byId.get(id)).filter(m => m !== undefined), n = guesses.length
  const won = state.guesses.includes(film.id), over = won || !!state.gaveUp
  const share = () => {
    const grid = guesses.map(g => compare(g, film).map(c => ({ hit: '🟩', near: '🟨', miss: '⬛' })[c.state]).join('')).join('\n')
    navigator.clipboard.writeText(`Moviedle${day ? ` #${dayNumber(day)}` : ''} ${won ? n : 'X'}\n${grid}`).then(() => setCopied('Copied'), () => setCopied('Copy failed'))
  }
  return (
    <section className="play dle">
      <div className="bar"><h1>Moviedle</h1><p>{n} {n === 1 ? 'guess' : 'guesses'}</p></div>
      {!over && <p className="intro">Guess any film. Each guess shows what it shares with the answer. Arrows point towards the right year and length.</p>}
      <div className="deck">
      {over ? (
        <div className="reveal"><div role="status">
          <p className={won ? 'verdict won' : 'verdict lost'}>{won ? `Found in ${n} ${n === 1 ? 'guess' : 'guesses'}` : 'The film was'}</p>
          <h2>{longTitle(film)}</h2>
          <p>{film.directors.join(', ')}. With {film.cast.slice(0, 3).join(', ')}.</p></div>
          <div className="actions">
            {day ? <a className="primary" href="#/unlimited/moviedle">Play another</a>
              : <button className="primary" onClick={() => { setFilm(randomMovie()); setState({ guesses: [] }); setCopied('') }}>Play another</button>}
            <button className="quiet" onClick={share}>{copied || 'Copy result'}</button>
          </div>
        </div>
      ) : (
        <>
          <GuessInput onGuess={m => save({ ...state, guesses: [...state.guesses, m.id] })} exclude={state.guesses} />
          <div className="hints">
            <Hint label="Quote or genre" at={5} n={n}>{film.quote ? `“${film.quote}”` : film.genres.join(', ')}</Hint>
            <Hint label="Title letters" at={8} n={n}><span className="letters">{titleHint(film.title)}</span></Hint>
            {n >= 3 && <button className="quiet" onClick={() => save({ ...state, gaveUp: true })}>Give up</button>}
          </div>
        </>
      )}
      </div>
      <ol className="guesses">
        {[...guesses].reverse().map(g => (
          <li key={g.id}>
            <h3>{g.title}</h3>
            <dl>
              {compare(g, film).map(c => (
                <div key={c.label} className={c.state}>
                  <dt>{c.label}</dt>
                  <dd>{c.text}{c.arrow && <span aria-hidden="true"> {c.arrow === 'up' ? '↑' : '↓'}</span>}<span className="sr"> {words[c.state]}{c.arrow && (c.arrow === 'up' ? ', answer is higher' : ', answer is lower')}</span></dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Hint({ label, at, n, children }: { label: string; at: number; n: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  if (open) return <p>{children}</p>
  return <button className="clue" disabled={n < at} onClick={() => setOpen(true)}>{label}{n < at && ` in ${at - n}`}</button>
}
