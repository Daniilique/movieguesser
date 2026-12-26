import data from './data/movies.json'

export type Movie = {
  id: string; title: string; year: number; level: Level; added?: string; genres: string[]; directors: string[]; countries: string[]
  studios: string[]; runtime: number; cast: string[]
  portraits?: { name: string; img: string; page: string }[]
  frames?: string[]; ratio?: number; quote?: string
  track?: { name: string; artist: string; url: string; link: string }
}
export type Level = 'easy' | 'medium' | 'hard'
export type Mode = 'screenshot' | 'cast' | 'soundtrack' | 'quote'

export const movies = data as Movie[]
export const byId = new Map(movies.map(m => [m.id, m]))
export const MODES: { id: Mode; name: string; blurb: string }[] = [
  { id: 'screenshot', name: 'Screenshot', blurb: 'Name the film from a single frame' },
  { id: 'cast', name: 'Cast', blurb: 'Name the film from its actors' },
  { id: 'soundtrack', name: 'Soundtrack', blurb: 'Name the film from 30 seconds of music' },
  { id: 'quote', name: 'Quote', blurb: 'Name the film from one line' },
]
/** One round per level, in this order. */
export const LEVELS: Level[] = ['easy', 'medium', 'hard']
export const ROUNDS = LEVELS.length
/** Points for a correct answer, by number of clues opened. */
export const POINTS: Record<Level, number[]> = {
  easy: [5000, 3500, 2000, 1000],
  medium: [8000, 5600, 3200, 1600],
  hard: [12000, 8400, 4800, 2400],
}
export const GAME_MAX = LEVELS.reduce((s, l) => s + POINTS[l][0], 0)
export const DAY_MAX = GAME_MAX * MODES.length

const pools: Record<Mode, Movie[]> = {
  screenshot: movies.filter(m => m.frames),
  cast: movies.filter(m => m.portraits),
  soundtrack: movies.filter(m => m.track),
  quote: movies.filter(m => m.quote),
}

// ---- dates: plain local calendar days as YYYY-MM-DD ----
export const FIRST_DAY = '2026-12-01'
const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const dayNumber = (key: string) => Math.round((Date.parse(key) - Date.parse(FIRST_DAY)) / 864e5) + 1
export const addDays = (key: string, n: number) => new Date(Date.parse(key) + n * 864e5).toISOString().slice(0, 10)
export const isPlayable = (key: string, today = dayKey()) => /^\d{4}-\d\d-\d\d$/.test(key) && key >= FIRST_DAY && key <= today && addDays(key, 0) === key

// ---- deterministic picks, so everyone gets the same films on the same day ----
function rng(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffle<T>(list: T[], random: () => number) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const tier = (mode: Mode, level: Level) => pools[mode].filter(m => m.level === level)
const seasons = [...new Set([FIRST_DAY, ...movies.flatMap(m => m.added ?? [])])].sort()
/** Deals the pool like a shuffled deck: no film repeats until the deck runs out, then it is reshuffled. */
function deal(pool: Movie[], perDay: number, name: string, key: string, start: string) {
  const days = Math.floor(pool.length / perDay), n = dayNumber(key) - dayNumber(start)
  const deck = shuffle(pool, rng(`${name}:${start === FIRST_DAY ? '' : `${start}:`}${Math.floor(n / days)}`))
  const at = (n % days) * perDay
  return deck.slice(at, at + perDay)
}
/** Smallest pools first: a film already used today is swapped in the later game, so no game spoils another. */
function programme(key: string) {
  // Films added later start a fresh deck on their date, so earlier days keep the films they had.
  const start = seasons.findLast(d => d <= key) ?? FIRST_DAY
  const live = (pool: Movie[]) => pool.filter(m => (m.added ?? FIRST_DAY) <= start)
  const used = new Set<string>()
  const pick = (pool: Movie[], perDay: number, name: string) => {
    const spare = shuffle(pool, rng(`${name}:swap:${key}`)), dealt = deal(pool, perDay, name, key, start)
    return dealt.map(m => {
      const film = used.has(m.id) ? spare.find(x => !used.has(x.id) && !dealt.includes(x))! : m
      used.add(film.id)
      return film
    })
  }
  const order: Mode[] = ['soundtrack', 'screenshot', 'quote', 'cast']
  const games = Object.fromEntries(order.map(m => [m, LEVELS.flatMap(l => pick(live(tier(m, l)), 1, `${m}:${l}`))])) as Record<Mode, Movie[]>
  return { ...games, moviedle: pick(live(movies), 1, 'moviedle')[0] }
}
export const dailyRounds = (mode: Mode, key: string) => programme(key)[mode]
export const randomRounds = (mode: Mode) => LEVELS.map(l => shuffle(tier(mode, l), Math.random)[0])
export const dailyMoviedle = (key: string) => programme(key).moviedle
export const randomMovie = () => movies[Math.floor(Math.random() * movies.length)]

// ---- answers ----
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim()
const indexed = movies.map(m => ({ m, key: fold(m.title), bare: fold(m.title).replace(/^(the|a) /, '') }))
export function search(text: string, exclude: string[] = []) {
  const q = fold(text)
  if (!q) return []
  const rank = (x: (typeof indexed)[number]) => x.key === q ? 0 : x.key.startsWith(q) || x.bare.startsWith(q) ? 1 : ` ${x.key}`.includes(` ${q}`) ? 2 : x.key.includes(q) ? 3 : 9
  return indexed.map(x => ({ m: x.m, r: rank(x) })).filter(x => x.r < 9 && !exclude.includes(x.m.id))
    .sort((a, b) => a.r - b.r || a.m.title.localeCompare(b.m.title)).slice(0, 7).map(x => x.m)
}
export const exact = (text: string) => { const q = fold(text); return q ? indexed.find(x => x.key === q)?.m : undefined }
/** "The Matrix" -> "T__ M_____" */
export const titleHint = (t: string) => t.split(' ').map(w => { let seen = false; return w.replace(/[\p{L}\p{N}]/gu, c => seen ? '_' : ((seen = true), c)) }).join(' ')

// ---- Moviedle ----
export type Cell = { label: string; text: string; state: 'hit' | 'near' | 'miss'; arrow?: 'up' | 'down' }
export function compare(guess: Movie, answer: Movie): Cell[] {
  const set = (label: string, g: string[], a: string[], show = 3): Cell => {
    const shared = g.filter(x => a.includes(x))
    const same = shared.length === g.length && g.length === a.length
    const list = [...shared, ...g.filter(x => !shared.includes(x))].slice(0, Math.max(show, shared.length))
    return { label, text: list.join(', ') || 'Unknown', state: same && g.length ? 'hit' : shared.length ? 'near' : 'miss' }
  }
  const num = (label: string, g: number, a: number, close: number, text = String(g)): Cell => ({
    label, text, state: g === a ? 'hit' : Math.abs(g - a) <= close ? 'near' : 'miss', arrow: g === a ? undefined : a > g ? 'up' : 'down',
  })
  const cast = set('Cast', guess.cast, answer.cast)
  if (cast.state === 'near') cast.text = guess.cast.filter(x => answer.cast.includes(x)).join(', ')
  return [
    num('Year', guess.year, answer.year, 5),
    set('Genre', guess.genres, answer.genres),
    set('Director', guess.directors, answer.directors),
    cast,
    set('Studio', guess.studios, answer.studios, 2),
    set('Country', guess.countries, answer.countries, 2),
    num('Length', guess.runtime, answer.runtime, 10, `${guess.runtime} min`),
  ]
}

// ---- progress, kept in this browser ----
export type Round = { id: string; guess: string | null; clues: number; score: number; wrong?: string[] }
/** `clues` and `wrong` describe the round in progress. */
export type Game = { rounds: Round[]; clues: number; wrong?: string[] }
export type Dle = { guesses: string[]; gaveUp?: boolean }
export type Day = { games: Partial<Record<Mode, Game>>; dle?: Dle; onDay?: boolean }
export type Save = Record<string, Day>
const KEY = 'movieguessr:v2'
export function load(): Save { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} } }
export function update(key: string, change: (d: Day) => void) {
  const save = load(), day = (save[key] ??= { games: {} })
  change(day)
  if (key === dayKey()) day.onDay = true
  try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* private mode: the game still works, it just isn't remembered */ }
}
/** A wrong guess opens the next clue; with every clue open it ends the round. A null guess gives up. */
export function takeGuess(game: Game, film: Movie, guess: Movie | null): Game {
  const right = guess?.id === film.id, points = POINTS[film.level], wrong = [...(game.wrong ?? []), ...(right || !guess ? [] : [guess.id])]
  if (guess && !right && game.clues < points.length - 1) return { ...game, clues: game.clues + 1, wrong }
  return { rounds: [...game.rounds, { id: film.id, guess: guess?.id ?? null, clues: game.clues, score: right ? points[game.clues] : 0, wrong }], clues: 0, wrong: [] }
}
export const gameScore = (g?: Game) => g?.rounds.reduce((s, r) => s + r.score, 0) ?? 0
export const dayScore = (d?: Day) => d ? MODES.reduce((s, m) => s + gameScore(d.games[m.id]), 0) : 0
export function stats(save: Save, today = dayKey()) {
  // Only days played on the day itself count towards a streak; replays don't.
  const days = Object.keys(save).filter(k => save[k].onDay).sort()
  let best = 0, run = 0, prev = ''
  for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d }
  const current = prev === today || (prev && addDays(prev, 1) === today) ? run : 0
  return { current, best, played: days.length, top: Math.max(0, ...Object.values(save).map(dayScore)) }
}
export const shareText = (name: string, key: string | null, rounds: Round[]) =>
  `MovieGuessr ${name}${key ? ` #${dayNumber(key)}` : ''}\n${rounds.map(r => r.score === 0 ? '🟥' : r.clues === 0 ? '🟩' : r.clues === 1 ? '🟨' : '🟧').join('')} ${rounds.reduce((s, r) => s + r.score, 0).toLocaleString('en-US')} / ${GAME_MAX.toLocaleString('en-US')}`
export const longTitle = (m: Movie) => `${m.title} (${m.year})`
