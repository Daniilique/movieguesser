import { beforeEach, describe, expect, it } from 'vitest'
import * as g from './game'

const mem: Record<string, string> = {}
beforeEach(() => {
  for (const k in mem) delete mem[k]
  ;(globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v } }
})

describe('data', () => {
  it('has unique films with everything the games need', () => {
    expect(new Set(g.movies.map(m => m.id)).size).toBe(g.movies.length)
    expect(new Set(g.movies.map(m => g.fold(m.title))).size).toBe(g.movies.length)
    for (const m of g.movies) {
      expect(m.genres.length, m.title).toBeGreaterThan(0)
      expect(m.directors.length, m.title).toBeGreaterThan(0)
      expect(m.runtime, m.title).toBeGreaterThan(70)
      expect(m.runtime, m.title).toBeLessThan(260)
      if (m.frames) expect(new Set(m.frames).size, m.title).toBe(3)
      if (m.portraits) expect(m.portraits.length, m.title).toBe(4)
    }
  })
  it('never prints the title inside its own quote', () => {
    for (const m of g.movies) if (m.quote && g.fold(m.title).length > 3) expect(g.fold(m.quote)).not.toContain(g.fold(m.title))
  })
})
describe('daily picks', () => {
  it('are stable and distinct within a day, for years ahead', () => {
    for (const { id } of g.MODES) for (let i = 0; i < 900; i++) {
      const r = g.dailyRounds(id, g.addDays(g.FIRST_DAY, i))
      expect(new Set(r.map(m => m.id)).size).toBe(3)
      expect(r.map(m => m.level)).toEqual(['easy', 'medium', 'hard'])
    }
    expect(g.dailyRounds('quote', '2026-12-26')).toEqual(g.dailyRounds('quote', '2026-12-26'))
    expect(g.dailyRounds('quote', '2026-12-26')).not.toEqual(g.dailyRounds('quote', '2026-12-27'))
  })
  it('never use a film twice on one day, across all games', () => {
    for (let i = 0; i < 900; i++) {
      const key = g.addDays(g.FIRST_DAY, i)
      const ids = [...g.MODES.flatMap(m => g.dailyRounds(m.id, key)), g.dailyMoviedle(key)].map(m => m.id)
      expect(new Set(ids).size, key).toBe(13)
    }
  })
  it('do not repeat a film until the deck is used up', () => {
    const seen = Array.from({ length: 15 }, (_, i) => g.dailyRounds('soundtrack', g.addDays('2027-01-01', i))).flat().map(m => m.id)
    expect(new Set(seen).size).toBe(45)
  })
  it('only uses films from the day they were added', () => {
    const added = g.movies.map(m => m.added).filter(d => d !== undefined).sort()[0]
    for (let d = g.FIRST_DAY; d < added; d = g.addDays(d, 1))
      for (const m of [...g.MODES.flatMap(x => g.dailyRounds(x.id, d)), g.dailyMoviedle(d)]) expect(m.added).toBeUndefined()
  })
  it('rejects bad or future dates', () => {
    expect(g.isPlayable('2026-12-26', '2026-12-26')).toBe(true)
    for (const d of ['2026-12-27', '2026-11-30', 'nope']) expect(g.isPlayable(d, '2026-12-26')).toBe(false)
    expect(g.isPlayable('2027-02-30', '2027-03-05')).toBe(false)
  })
})
describe('answers', () => {
  it('ignores accents, case and punctuation', () => {
    expect(g.exact('leon the professional')?.title).toBe('Léon: The Professional')
    expect(g.exact('WALL E')?.title).toBe('WALL-E')
    expect(g.search('godf')[0].title).toBe('The Godfather')
    expect(g.search('it')[0].title).toBe('It')
    expect(g.exact('')).toBeUndefined()
  })
  it('masks titles', () => {
    expect(g.titleHint('The Matrix')).toBe('T__ M_____')
    expect(g.titleHint('E.T. the Extra-Terrestrial')).not.toMatch(/xtra/)
  })
})
describe('moviedle', () => {
  const f = (t: string) => g.exact(t)!
  it('compares fields', () => {
    expect(g.compare(f('Inception'), f('Inception')).every(c => c.state === 'hit')).toBe(true)
    const c = Object.fromEntries(g.compare(f('The Prestige'), f('Inception')).map(c => [c.label, c]))
    expect(c.Director.state).toBe('hit')
    expect(c.Year).toMatchObject({ state: 'near', arrow: 'up' })
  })
})
describe('guessing', () => {
  const film = g.exact('Inception')!, miss = ['Heat', 'Alien', 'Shrek', 'Jaws'].map(t => g.exact(t)!)
  it('opens a clue on each miss and ends the round on the fourth', () => {
    let game: g.Game = { rounds: [], clues: 0 }
    for (let i = 0; i < 3; i++) {
      game = g.takeGuess(game, film, miss[i])
      expect(game).toMatchObject({ clues: i + 1, rounds: [] })
    }
    game = g.takeGuess(game, film, miss[3])
    expect(game).toMatchObject({ clues: 0, wrong: [], rounds: [{ score: 0, clues: 3, wrong: miss.map(m => m.id) }] })
  })
  it('gives up on a null guess', () => {
    expect(g.takeGuess({ rounds: [], clues: 3, wrong: [miss[0].id] }, film, null)).toMatchObject({ clues: 0, rounds: [{ guess: null, score: 0, wrong: [miss[0].id] }] })
  })
  it('scores a right guess by clues open', () => {
    const points = g.POINTS[film.level]
    expect(g.takeGuess({ rounds: [], clues: 0 }, film, film).rounds[0].score).toBe(points[0])
    expect(g.takeGuess(g.takeGuess({ rounds: [], clues: 0 }, film, miss[0]), film, film).rounds[0].score).toBe(points[1])
  })
})
describe('progress', () => {
  it('counts streaks from days played on time', () => {
    const d = { games: {}, onDay: true }
    expect(g.stats({ '2026-12-20': d, '2026-12-21': d, '2026-12-22': d, '2026-12-25': d, '2026-12-23': { games: {} } }, '2026-12-26')).toMatchObject({ current: 1, best: 3, played: 4 })
    expect(g.stats({ '2026-12-20': d }, '2026-12-26').current).toBe(0)
  })
  it('survives corrupt storage', () => { mem['movieguessr:v2'] = '{oops'; expect(g.load()).toEqual({}) })
  it('adds up to 100,000', () => expect(g.DAY_MAX).toBe(100000))
})
