// Builds src/data/movies.json from scripts/movies.txt using keyless public sources:
// Wikidata (facts, cast), Wikimedia Commons (portraits), KinoCheck (trailers), iTunes (previews).
// Responses are cached in .cache/, so re-running after editing movies.txt is quick.
import fs from 'node:fs'
import crypto from 'node:crypto'

fs.mkdirSync('.cache', { recursive: true })
fs.mkdirSync('src/data', { recursive: true })
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function get(url, wait = 300) {
  const file = '.cache/' + crypto.createHash('sha1').update(url).digest('hex') + '.json'
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file))
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'movie-quiz-data-builder/1.0', Accept: 'application/json' }, signal: AbortSignal.timeout(65000) })
      if (r.status === 404) return null
      if (r.ok) {
        const j = await r.json()
        fs.writeFileSync(file, JSON.stringify(j))
        await sleep(wait)
        return j
      }
      console.warn(r.status, url.slice(0, 90))
    } catch (e) { console.warn(e.message, url.slice(0, 90)) }
    await sleep(5000 * (i + 1))
  }
  console.warn('GAVE UP', url.slice(0, 120))
  return null
}
const sparql = async q => ((await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), 1000))?.results.bindings ?? [])
  .map(b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])))
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
const lit = s => JSON.stringify(s) + '@en'
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const uniq = a => [...new Set(a)]
const studio = s => /^Warner Bros/.test(s) && !/Animation/.test(s) ? 'Warner Bros.' : /^Universal (Pictures|Studios)/.test(s) ? 'Universal' : s.replace(/ Corporation$/, '').replace(/^Walt Disney (Pictures|Studios Motion Pictures)$/, 'Walt Disney')
const country = s => s === "People's Republic of China" ? 'China' : s
// Wikidata has a few runtimes in seconds
const minutes = n => n > 600 ? n / 60 : n

let added // '@ date' lines: films below join the daily draw on that day
const movies = fs.readFileSync('scripts/movies.txt', 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).flatMap(l => {
  if (l.startsWith('@')) { added = l.slice(1).trim(); return [] }
  const [title, year, quote, song] = l.split('|')
  return { title, year: +year, quote: quote || undefined, song, added }
})

// 1. Match titles to Wikidata films
for (const c of chunk(movies, 20)) {
  const rows = await sparql(`SELECT DISTINCT ?l ?f ?imdb ?links (YEAR(?d) AS ?y) WHERE {
    VALUES ?l { ${c.flatMap(m => [lit(m.title), JSON.stringify(m.title) + '@mul']).join(' ')} }
    { ?f rdfs:label ?l } UNION { ?f skos:altLabel ?l }
    ?f wdt:P345 ?imdb; wdt:P577 ?d; wdt:P57 []; wikibase:sitelinks ?links. FILTER(STRSTARTS(?imdb,"tt")) }`)
  for (const m of c) {
    const hit = rows.filter(r => r.l === m.title && Math.abs(r.y - m.year) <= 1).sort((a, b) => b.links - a.links)[0]
    if (hit) { m.qid = hit.f.split('/').pop(); m.imdb = hit.imdb } else console.warn('NO MATCH', m.title)
  }
}
const found = movies.filter(m => m.qid)

// 2. Facts
const facts = {}
for (const c of chunk(found, 40)) {
  const rows = await sparql(`SELECT ?f ?p ?v ?vl WHERE {
    VALUES ?f { ${c.map(m => 'wd:' + m.qid).join(' ')} }
    VALUES ?p { wdt:P57 wdt:P495 wdt:P272 wdt:P2047 wdt:P1651 wdt:P86 }
    ?f ?p ?v. OPTIONAL { ?v rdfs:label ?vl FILTER(LANG(?vl) IN ("en","mul")) } }`)
  for (const r of rows) {
    const f = (facts[r.f.split('/').pop()] ??= {}), p = r.p.split('/').pop()
    ;(f[p] ??= []).push(r.vl ?? r.v)
  }
}

// 3. Cast, in the order listed on the film's item, with portraits
const ents = {}
for (const c of chunk(found, 25)) {
  const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${c.map(m => m.qid).join('|')}`, 800)
  Object.assign(ents, j?.entities)
}
const val = s => s.mainsnak?.datavalue?.value
for (const m of found) {
  const cl = ents[m.qid]?.claims ?? {}
  m.castQ = uniq([...(cl.P161 ?? []), ...(cl.P725 ?? [])].map(s => val(s)?.id).filter(Boolean)).slice(0, 14)
  m.animated = !cl.P161 || (cl.P31 ?? []).some(s => ['Q202866', 'Q29168811', 'Q20650540'].includes(val(s)?.id))
}
const people = {}
for (const c of chunk(uniq(found.flatMap(m => m.castQ)), 150)) {
  const rows = await sparql(`SELECT ?a ?l ?links (SAMPLE(?i) AS ?img) WHERE {
    VALUES ?a { ${c.map(q => 'wd:' + q).join(' ')} } ?a wikibase:sitelinks ?links.
    OPTIONAL { ?a rdfs:label ?l FILTER(LANG(?l)="en") } OPTIONAL { ?a rdfs:label ?lm FILTER(LANG(?lm)="mul") } OPTIONAL { ?a wdt:P18 ?i }
  } GROUP BY ?a ?l ?links`)
  for (const r of rows) people[r.a.split('/').pop()] = { name: r.l, links: +r.links, img: r.img }
}

// Direct thumbnail URLs: Commons rate-limits its Special:FilePath redirects
const fileName = u => decodeURIComponent(u.split('/').pop()).replace(/_/g, ' ')
const thumbs = {}
for (const c of chunk(uniq(Object.values(people).filter(p => p.img).map(p => fileName(p.img))), 50)) {
  const j = await get('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=330&titles=' + encodeURIComponent(c.map(f => 'File:' + f).join('|')), 1500)
  const from = Object.fromEntries((j?.query.normalized ?? []).map(n => [n.to, n.from]))
  for (const p of Object.values(j?.query.pages ?? {})) {
    const i = p.imageinfo?.[0]
    if (i) thumbs[(from[p.title] ?? p.title).replace('File:', '')] = { thumb: i.thumburl.split('?')[0], page: i.descriptionurl }
  }
}

// 4. Trailers and genres, 5. song previews
const levels = {}
for (const l of fs.readFileSync('scripts/levels.txt', 'utf8').split('\n').filter(l => l && !l.startsWith('#'))) {
  const i = l.indexOf(': ')
  for (const t of l.slice(i + 2).split('; ')) {
    if (!movies.some(m => m.title === t.trim())) console.warn('levels.txt: unknown film', t)
    levels[t.trim()] = l.slice(0, i)
  }
}
const genres = {}
for (const l of fs.readFileSync('scripts/genres.txt', 'utf8').split('\n').filter(Boolean)) {
  const i = l.indexOf(': ')
  for (const t of l.slice(i + 2).split('; ')) genres[t.trim()] = l.slice(0, i).split(', ')
}
const picks = fs.existsSync('scripts/frames.json') ? JSON.parse(fs.readFileSync('scripts/frames.json')) : {}
const out = [], candidates = {}
const kcUrl = m => `https://api.kinocheck.com/movies?imdb_id=${m.imdb}&language=en`
// KinoCheck copes with a few parallel requests; iTunes allows about 20 a minute, so songs stay sequential.
const queue = [...found]
await Promise.all(Array.from({ length: 5 }, async () => { for (let m; (m = queue.shift());) await get(kcUrl(m)) }))
for (const m of found) {
  const f = facts[m.qid] ?? {}
  const kc = await get(kcUrl(m))
  candidates[m.imdb] = { title: m.title, videos: uniq([kc?.trailer?.youtube_video_id, ...(kc?.videos ?? []).map(v => v.youtube_video_id), ...(f.P1651 ?? [])].filter(Boolean)).slice(0, 3) }
  const cast = m.castQ.map(q => people[q]).filter(p => p?.name)
  const portraits = cast.slice(0, 8).filter(p => p.img && thumbs[fileName(p.img)]).sort((a, b) => a.links - b.links).slice(-4)
    .map(p => ({ name: p.name, img: thumbs[fileName(p.img)]?.thumb, page: thumbs[fileName(p.img)]?.page }))
  let track
  if (m.song && !process.argv.includes('--no-songs')) {
    const [artist, ...rest] = m.song.split(' - '), name = rest.join(' - ')
    const j = await get(`https://itunes.apple.com/search?entity=song&limit=25&country=US&term=${encodeURIComponent(artist + ' ' + name)}`, 3200)
    const res = (j?.results ?? []).filter(r => r.previewUrl)
    const words = norm(name), a = norm(artist).slice(0, 8)
    const hit = res.find(r => norm(r.trackName).includes(words) && norm(r.artistName).includes(a)) 
    if (hit) track = { name: hit.trackName, artist: hit.artistName, url: hit.previewUrl, link: hit.trackViewUrl }
    console.log('song', m.title, '=>', hit ? `${hit.trackName} / ${hit.artistName} / ${hit.collectionName}` : 'NONE')
  }
  out.push({
    id: m.imdb, title: m.title, year: m.year, level: levels[m.title] ?? 'medium', added: m.added,
    genres: genres[m.title] ?? [],
    directors: uniq(f.P57 ?? []), countries: uniq((f.P495 ?? []).map(country)), studios: uniq((f.P272 ?? []).map(studio)),
    runtime: Math.round(minutes(+[...(f.P2047 ?? [])].sort((a, b) => a - b)[0])) || null,
    cast: cast.slice(0, 8).map(p => p.name),
    portraits: !m.animated && portraits.length === 4 ? portraits : undefined,
    frames: picks[m.imdb]?.urls, ratio: picks[m.imdb]?.ratio, quote: m.quote, track,
  })
}
fs.writeFileSync('.cache/candidates.json', JSON.stringify(candidates, null, 1))
fs.writeFileSync('src/data/movies.json', JSON.stringify(out, null, 1))
const n = k => out.filter(m => m[k]?.length ?? m[k]).length
console.log({ listed: movies.length, matched: out.length, frames: n('frames'), portraits: n('portraits'), quotes: n('quote'), tracks: n('track'), noGenres: out.filter(m => !m.genres.length).map(m => m.title), noVideo: Object.values(candidates).filter(c => !c.videos.length).map(c => c.title), incomplete: out.filter(m => !m.directors.length || !m.countries.length || !m.runtime || m.cast.length < 3).map(m => m.title) })
