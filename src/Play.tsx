import { useEffect, useRef, useState } from 'react'
import { GAME_MAX, Game, MODES, Mode, Movie, POINTS, ROUNDS, byId, dailyRounds, fold, gameScore, load, longTitle, randomRounds, shareText, takeGuess, titleHint, update } from './game'
import { GuessInput } from './GuessInput'
import { Reels } from './Reels'
import { Static } from './Static'

const fmt = (n: number) => n.toLocaleString('en-US')
const CLUES: Record<Mode, string[]> = {
  screenshot: ['Second frame', 'Third frame', 'Title letters'],
  cast: ['Two more actors', 'Their names', 'Title letters'],
  soundtrack: ['Year and genre', 'Artist and director', 'Title letters'],
  quote: ['Year and genre', 'Two of the cast', 'Title letters'],
}

const titles = (ids: string[]) => ids.map(id => byId.get(id)?.title).filter(Boolean).join(', ')

export function Play({ mode, day }: { mode: Mode; day: string | null }) {
  const info = MODES.find(m => m.id === mode)!
  const [films, setFilms] = useState<Movie[]>(() => day ? dailyRounds(mode, day) : randomRounds(mode))
  const [game, setGame] = useState<Game>(() => (day && load()[day]?.games[mode]) || { rounds: [], clues: 0 })
  const [reviewing, setReviewing] = useState(false)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (reviewing) next.current?.focus() }, [reviewing])

  const save = (g: Game) => { setGame(g); if (day) update(day, d => { d.games[mode] = g }) }
  const n = reviewing ? game.rounds.length - 1 : game.rounds.length
  const guess = (m: Movie | null) => {
    const after = takeGuess(game, films[n], m)
    save(after)
    setReviewing(after.rounds.length > game.rounds.length)
  }
  const again = () => { setFilms(randomRounds(mode)); setGame({ rounds: [], clues: 0 }) }

  if (n >= ROUNDS) return <Result mode={mode} day={day} game={game} onAgain={again} />
  const film = reviewing ? byId.get(game.rounds[n].id)! : films[n], done = reviewing ? game.rounds[n] : null
  const clues = done ? 3 : game.clues, wrong = game.wrong ?? []
  return (
    <section className={`play ${mode}`}>
      <div className="bar">
        <h1>{info.name}</h1>
        <p><strong>{fmt(gameScore(game))}</strong> of {fmt(GAME_MAX)}</p>
      </div>
      <Stage key={film.id} mode={mode} film={film} clues={clues} />
      <div className="deck">
        <div className="status">
          <div className="level" role="img" aria-label={`Film ${n + 1} of ${ROUNDS}, ${film.level}`}>
            <Reels done={game.rounds.length} total={ROUNDS} /><span>Film {n + 1} of {ROUNDS}, {film.level}</span>
          </div>
          {!done && <Worth points={POINTS[film.level]} clues={clues} />}
        </div>
        {done ? (
          <div className="reveal">
            <div role="status">
              <p className={done.score ? 'verdict won' : 'verdict lost'}>{done.score ? `Correct, +${fmt(done.score)}` : done.guess ? `Not ${byId.get(done.guess)?.title}` : 'You gave up'}</p>
              <h2>{longTitle(film)}</h2>
              <p>{film.directors.join(', ')}. {film.genres.join(', ')}.</p>
              {mode === 'soundtrack' && film.track && <p>{film.track.name}, {film.track.artist}. <a href={film.track.link} target="_blank" rel="noreferrer">Listen on Apple Music</a></p>}
            </div>
            <button ref={next} className="primary" onClick={() => setReviewing(false)}>{n + 1 === ROUNDS ? 'See result' : 'Next film'}</button>
          </div>
        ) : (
          <>
            {clues === 3 && <p className="letters" aria-label={`Title letters: ${titleHint(film.title)}`}>{titleHint(film.title)}</p>}
            <GuessInput key={film.id} onGuess={guess} onEmpty={clues === 3 ? () => guess(null) : undefined} exclude={wrong} />
            <div className="clues">
              {clues < 3 && <button className="clue" onClick={() => save({ ...game, clues: clues + 1 })}>Open a clue: <b>{CLUES[mode][clues]}</b></button>}
              <p>{clues < 3 ? 'A wrong guess opens it too.' : 'Last guess. Leave the box empty to give up.'}</p>
              <p className="missed" role="status">{wrong.length > 0 && <>Not {titles(wrong)}</>}</p>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/** What this film is still worth: one step down for every clue opened. */
function Worth({ points, clues }: { points: number[]; clues: number }) {
  return (
    <div className="worth" role="img" aria-label={`Worth ${fmt(points[clues])} now${clues < 3 ? `, ${fmt(points[clues + 1])} after a clue or a wrong guess` : ''}`}>
      Worth {points.map((p, i) => <span key={i} className={i < clues ? 'gone' : i === clues ? 'now' : ''}>{fmt(p)}</span>)}
    </div>
  )
}

function Stage({ mode, film, clues }: { mode: Mode; film: Movie; clues: number }) {
  if (mode === 'screenshot') return <Frames film={film} clues={clues} />
  if (mode === 'soundtrack') return (
    <div className="stage sound">
      <Player url={film.track!.url} />
      {clues >= 1 && <p>{film.year}, {film.genres.join(', ')}</p>}
      {clues >= 2 && <p>{!fold(film.track!.artist).includes(fold(film.title)) && `Music by ${film.track!.artist}. `}Film directed by {film.directors.join(', ')}</p>}
    </div>
  )
  if (mode === 'quote') return (
    <div className="stage line">
      <Static />
      <blockquote><span>{film.quote}</span></blockquote>
      {clues >= 1 && <p><span>{film.year}, {film.genres.join(', ')}</span></p>}
      {clues >= 2 && <p><span>With {(film.portraits?.slice(-2).map(p => p.name) ?? film.cast.slice(0, 2)).join(' and ')}</span></p>}
    </div>
  )
  return (
    <ul className="stage faces">
      {film.portraits!.map((p, i) => (
        <li key={p.name}>
          {i < 2 || clues >= 1 ? <Face src={p.img} alt={clues >= 2 ? p.name : `Actor ${i + 1}`} /> : <div className="blank"><Static w={120} h={150} /></div>}
          {clues >= 2 && <span>{p.name}</span>}
        </li>
      ))}
    </ul>
  )
}

function Face({ src, alt }: { src: string; alt: string }) {
  const [bad, setBad] = useState(false)
  return bad ? <div className="blank small">Photo didn't load</div> : <img src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setBad(true)} />
}

function Frames({ film, clues }: { film: Movie; clues: number }) {
  const last = Math.min(clues, 2), [at, setAt] = useState(last), [bad, setBad] = useState<number[]>([])
  useEffect(() => setAt(last), [last])
  useEffect(() => { film.frames!.forEach(src => { new Image().src = src }) }, [film])
  return (
    <div className="stage frames">
      <div className="screen" style={{ aspectRatio: film.ratio }}>
        {bad.includes(at) ? <p>This frame didn't load. Open a clue for another one.</p>
          : <img key={at} src={film.frames![at]} alt={`Frame ${at + 1} from the film`} onError={() => setBad(b => [...b, at])} />}
      </div>
      {last > 0 && <div className="tabs">{film.frames!.slice(0, last + 1).map((_, i) => <button key={i} aria-pressed={i === at} onClick={() => setAt(i)}>Frame {i + 1}</button>)}</div>}
    </div>
  )
}

function Player({ url }: { url: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [on, setOn] = useState(false), [pos, setPos] = useState(0), [bad, setBad] = useState(false)
  const [vol, setVol] = useState(() => { try { return Number(localStorage.getItem('movieguessr:vol') ?? 0.6) } catch { return 0.6 } })
  useEffect(() => {
    if (audio.current) audio.current.volume = vol
    try { localStorage.setItem('movieguessr:vol', String(vol)) } catch { /* not remembered */ }
  }, [vol])
  const toggle = () => { const a = audio.current!; if (a.paused) a.play().catch(e => { if (e.name !== 'AbortError') setBad(true) }); else a.pause() }
  return (
    <div className="player">
      <audio ref={audio} src={url} preload="auto" onPlay={() => setOn(true)} onPause={() => setOn(false)} onError={() => setBad(true)}
        onTimeUpdate={e => setPos(e.currentTarget.currentTime / (e.currentTarget.duration || 30))} />
      <Reels done={pos} total={1} spin={on} />
      <button className="primary" onClick={toggle}>{on ? 'Pause' : 'Play the music'}</button>
      <label>Volume <input type="range" min="0" max="1" step="0.05" value={vol} onChange={e => setVol(+e.target.value)} /></label>
      {bad && <p>The preview didn't load. You can still open clues and guess.</p>}
    </div>
  )
}

function Result({ mode, day, game, onAgain }: { mode: Mode; day: string | null; game: Game; onAgain: () => void }) {
  const info = MODES.find(m => m.id === mode)!, i = MODES.indexOf(info), nextMode = MODES[i + 1]
  const [copied, setCopied] = useState('')
  const suffix = day && location.hash.split('/')[3] ? `/${day}` : ''
  const share = () => navigator.clipboard.writeText(shareText(info.name, day, game.rounds)).then(() => setCopied('Copied'), () => setCopied('Copy failed'))
  return (
    <section className="result">
      <p className="big">{fmt(gameScore(game))}<small> of {fmt(GAME_MAX)}</small></p>
      <div className="cassette">
        <div className="sticker">
      <h1>{info.name}</h1>
      <ol>
        {game.rounds.map(r => {
          const m = byId.get(r.id)
          return m && (
            <li key={r.id}>
              <span><b>{longTitle(m)}</b>{!r.score && <small>{r.guess ? `You said ${titles(r.wrong ?? [r.guess])}` : r.wrong?.length ? `You said ${titles(r.wrong)}, then gave up` : 'You gave up'}</small>}
                {mode === 'cast' && <small>Photos: {m.portraits!.map((p, k) => <span key={k}>{k > 0 && ', '}<a target="_blank" rel="noreferrer" href={p.page}>{p.name}</a></span>)}</small>}
              </span>
              <strong className={r.score ? 'won' : 'lost'}>{fmt(r.score)}</strong>
            </li>
          )
        })}
      </ol>
        </div>
        <Reels done={1} total={1} />
      </div>
      <div className="actions">
        {day ? (nextMode ? <a className="primary" href={`#/play/${nextMode.id}${suffix}`}>Next: {nextMode.name}</a> : <a className="primary" href={`#/play/moviedle${suffix}`}>Next: Moviedle</a>)
          : <button className="primary" onClick={onAgain}>Three more</button>}
        <button className="quiet" onClick={share}>{copied || 'Copy result'}</button>
        <a className="quiet" href={suffix ? `#/day/${day}` : '#/'}>All games</a>
      </div>
    </section>
  )
}
