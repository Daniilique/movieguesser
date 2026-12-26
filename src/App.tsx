import { useEffect, useState } from 'react'
import { DAY_MAX, FIRST_DAY, MODES, ROUNDS, Save, addDays, dailyMoviedle, dayKey, dayNumber, dayScore, gameScore, isPlayable, load, stats } from './game'
import { Play } from './Play'
import { Moviedle } from './Moviedle'
import { Reels } from './Reels'
import { SCENES, Scene } from './Scene'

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
  // A game's page is painted in its tape's colours
  const theme = page === 'play' || page === 'unlimited' ? (SCENES.includes(a) ? a : '') : ''
  let view = <Home day={today} />
  if (page === 'day' && isPlayable(a ?? '')) view = <Home day={a} />
  else if (page === 'archive') view = <Archive />
  else if (page === 'play' && (mode || a === 'moviedle')) {
    const day = isPlayable(b ?? '') ? b : today
    view = mode ? <Play key={mode + day} mode={mode} day={day} /> : <Moviedle key={day} day={day} />
  } else if (page === 'unlimited') view = mode ? <Play key={'u' + mode} mode={mode} day={null} /> : <Moviedle key="u" day={null} />
  return (
    <div className={`page ${theme}`}>
      <header className="top">
        <a className="logo" href="#/">MovieGuessr</a>
        <nav><a href="#/">Today</a><a href="#/archive">Past days</a></nav>
      </header>
      <main>{view}</main>
      {/* On the shelf the tapes carry the scenes; elsewhere they stand on the ground at the bottom */}
      {page && page !== 'day' && <div className="wall">{(theme ? [theme] : SCENES).map(s => <Scene key={s} id={s} />)}</div>}
      <footer>
        <p>Facts from Wikidata, portraits from Wikimedia Commons, frames from YouTube trailers, music previews from Apple Music.
        Films and images belong to their owners.</p>
      </footer>
    </div>
  )
}

function Home({ day }: { day: string }) {
  const save = load(), rec = save[day], today = dayKey(), s = stats(save)
  const suffix = day === today ? '' : `/${day}`
  const dle = rec?.dle, dleDone = dle?.gaveUp || (dle && dle.guesses.includes(dailyMoviedle(day).id))
  // The next tape to play stands proud of the others
  const next = MODES.find(m => rec?.games[m.id]?.rounds.length !== ROUNDS)?.id ?? (dleDone ? '' : 'moviedle')
  return (
    <div className="home">
      <div className="today">
        <h1>{day === today ? 'Today’s tapes' : `Tapes from ${longDate(day)}`}</h1>
        <p>{day === today ? 'Five movie games, new films every day.' : 'Replays score, but don’t count towards your streak.'}</p>
        <p className="total"><strong>{fmt(dayScore(rec))}</strong> of {fmt(DAY_MAX)} points</p>
      </div>
      <ul className="board">
        {MODES.map(m => {
          const g = rec?.games[m.id], n = g?.rounds.length ?? 0
          return (
            <Tape key={m.id} id={m.id} next={next === m.id} name={m.name} blurb={m.blurb} href={`#/play/${m.id}${suffix}`} done={n} total={ROUNDS}
              state={n === ROUNDS ? `${fmt(gameScore(g))} points` : n > 0 || g?.clues ? `Film ${n + 1} of ${ROUNDS}` : 'Play'} />
          )
        })}
        <Tape id="moviedle" next={next === 'moviedle'} name="Moviedle" blurb="Find the film of the day by comparing guesses" href={`#/play/moviedle${suffix}`}
          done={dleDone ? 1 : 0} total={1}
          state={dle?.gaveUp ? 'Gave up' : dle?.guesses.length ? `${dle.guesses.length} ${dle.guesses.length === 1 ? 'guess' : 'guesses'}` : 'Play'} />
      </ul>
      <div className="below">
        <section>
          <h2>Keep playing</h2>
          <p>Random films, as many as you like. These don’t change your score.</p>
          <p className="chips">
            {MODES.map(m => <a key={m.id} className={m.id} href={`#/unlimited/${m.id}`}>{m.name}</a>)}
            <a className="moviedle" href="#/unlimited/moviedle">Moviedle</a>
          </p>
        </section>
        <section>
          <h2>Your streak</h2>
          {s.played === 0 ? <p>Finish a game today to start one.</p> : <dl className="stats">
            <div><dt>Now</dt><dd>{s.current} {s.current === 1 ? 'day' : 'days'}</dd></div>
            <div><dt>Longest</dt><dd>{s.best} {s.best === 1 ? 'day' : 'days'}</dd></div>
            <div><dt>Days played</dt><dd>{s.played}</dd></div>
            <div><dt>Best day</dt><dd>{fmt(s.top)}</dd></div>
          </dl>}
        </section>
      </div>
    </div>
  )
}

function Tape({ id, name, blurb, href, state, done, total, next }: { id: string; next: boolean; name: string; blurb: string; href: string; state: string; done: number; total: number }) {
  return (
    <li className={`tape ${id}${next ? ' next' : ''}`}>
      <a href={href}>
        <b>{name}</b>
        <span className="blurb">{blurb}</span>
        <Scene id={id} />
        <Reels done={done} total={total} />
        <span className="state">{state}</span>
      </a>
    </li>
  )
}

function Archive() {
  const save: Save = load(), days: string[] = []
  for (let d = addDays(dayKey(), -1); d >= FIRST_DAY; d = addDays(d, -1)) days.push(d)
  return (
    <section className="archive">
      <h1>Past days</h1>
      {days.length > 0 && <p>Pick a tape to replay that day. Its bands fill in as you finish the four scored games.</p>}
      {days.length === 0 && <p>Today is the first day. Come back tomorrow.</p>}
      <ul>
        {days.map(d => {
          const finished = MODES.filter(m => save[d]?.games[m.id]?.rounds.length === ROUNDS), done = finished.length
          return (
            <li key={d}>
              <a href={`#/day/${d}`} aria-label={`Day ${dayNumber(d)}, ${longDate(d)}. ${done ? `${fmt(dayScore(save[d]))} points, ${done} of 4 games finished` : 'Not played'}`}>
                <b>{dayNumber(d)}</b>
                <span className="when">{longDate(d)}{done > 0 && <strong>{fmt(dayScore(save[d]))}</strong>}</span>
                <span className="bands">{MODES.map(m => <i key={m.id} className={finished.includes(m) ? `${m.id} on` : m.id} />)}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
