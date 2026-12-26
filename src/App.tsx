import { useEffect, useState } from 'react'
import { DAY_MAX, FIRST_DAY, MODES, ROUNDS, Save, addDays, dayKey, dayNumber, dayScore, gameScore, isPlayable, load, stats } from './game'
import { Play } from './Play'
import { Moviedle } from './Moviedle'

const fmt = (n: number) => n.toLocaleString('en-US')
const longDate = (key: string) => new Date(key + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' })

function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

export function App() {
  const [page, a, b] = useRoute()
  const today = dayKey()
  const mode = MODES.find(m => m.id === a)?.id
  let view = <Home day={today} />
  if (page === 'day' && isPlayable(a ?? '')) view = <Home day={a} />
  else if (page === 'archive') view = <Archive />
  else if (page === 'play' && (mode || a === 'moviedle')) {
    const day = isPlayable(b ?? '') ? b : today
    view = mode ? <Play key={mode + day} mode={mode} day={day} /> : <Moviedle key={day} day={day} />
  } else if (page === 'unlimited') view = mode ? <Play key={'u' + mode} mode={mode} day={null} /> : <Moviedle key="u" day={null} />
  return (
    <>
      <header className="top">
        <a className="logo" href="#/">Movie<span>Guessr</span></a>
        <nav><a href="#/">Today</a><a href="#/archive">Past days</a></nav>
      </header>
      <main>{view}</main>
      <footer>
        Facts from Wikidata, portraits from Wikimedia Commons, frames from YouTube trailers, music previews from Apple Music.
        Films and images belong to their owners.
      </footer>
    </>
  )
}

function Home({ day }: { day: string }) {
  const save = load(), rec = save[day], today = dayKey(), s = stats(save)
  const suffix = day === today ? '' : `/${day}`
  const dle = rec?.dle
  return (
    <div className="home">
      <section className="marquee" aria-labelledby="now">
        <div className="fascia">
          <h1 id="now">{day === today ? 'Now showing' : 'Second run'}</h1>
          <p>No. {dayNumber(day)}<br />{longDate(day)}</p>
        </div>
        <ul className="board">
          {MODES.map(m => {
            const g = rec?.games[m.id], n = g?.rounds.length ?? 0
            return (
              <li key={m.id}>
                <a href={`#/play/${m.id}${suffix}`}>
                  <b>{m.name}</b>
                  <span className="blurb">{m.blurb}</span>
                  <span className="state">{n === ROUNDS ? <strong>{fmt(gameScore(g))}</strong> : n > 0 || g?.clues ? `Round ${n + 1} of ${ROUNDS}` : 'Play'}</span>
                </a>
              </li>
            )
          })}
          <li>
            <a href={`#/play/moviedle${suffix}`}>
              <b>Moviedle</b>
              <span className="blurb">Track down the film of the day by comparing guesses</span>
              <span className="state">{dle?.gaveUp ? 'Gave up' : dle?.guesses.length ? `${dle.guesses.length} ${dle.guesses.length === 1 ? 'guess' : 'guesses'}` : 'Play'}</span>
            </a>
          </li>
        </ul>
        <p className="total">{day === today ? 'Today' : 'This day'} <strong>{fmt(dayScore(rec))}</strong> / {fmt(DAY_MAX)}</p>
      </section>
      <aside>
        <h2>Your run</h2>
        <dl className="stats">
          <div><dt>Current streak</dt><dd>{s.current} {s.current === 1 ? 'day' : 'days'}</dd></div>
          <div><dt>Best streak</dt><dd>{s.best} {s.best === 1 ? 'day' : 'days'}</dd></div>
          <div><dt>Days played</dt><dd>{s.played}</dd></div>
          <div><dt>Best day</dt><dd>{fmt(s.top)}</dd></div>
        </dl>
        <h2>Keep playing</h2>
        <p>Three random films at a time, no limit. These don't count towards your score.</p>
        <p className="chips">
          {MODES.map(m => <a key={m.id} href={`#/unlimited/${m.id}`}>{m.name}</a>)}
          <a href="#/unlimited/moviedle">Moviedle</a>
        </p>
      </aside>
    </div>
  )
}

function Archive() {
  const save: Save = load(), days: string[] = []
  for (let d = addDays(dayKey(), -1); d >= FIRST_DAY; d = addDays(d, -1)) days.push(d)
  return (
    <section className="archive">
      <h1>Past days</h1>
      {days.length === 0 && <p>Today is the first day. Come back tomorrow.</p>}
      <ul>
        {days.map(d => {
          const done = MODES.filter(m => save[d]?.games[m.id]?.rounds.length === ROUNDS).length
          return <li key={d}><a href={`#/day/${d}`}><b>{dayNumber(d)}</b><span>{longDate(d)}</span><span>{done ? `${fmt(dayScore(save[d]))}, ${done} of 4 played` : 'Not played'}</span></a></li>
        })}
      </ul>
    </section>
  )
}
