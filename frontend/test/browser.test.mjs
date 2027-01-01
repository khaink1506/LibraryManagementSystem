// Home page refactor in a real headless browser (Edge/Chrome over the DevTools protocol), mocked API.
// No extra packages: node:test + the installed Vite. Run: node --test test/*.test.mjs
// Optional: BROWSER=<path to chromium>, SHOTS=<dir> to keep screenshots.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BROWSER = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p))
const work = mkdtempSync(join(tmpdir(), 'home-test-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- mock API ----------
const book = (id) => ({
  id,
  title: id === 2 ? 'Một cuốn sách có tên rất dài '.repeat(5) : id === 3 ? 'Khôngcókhoảngtrắng'.repeat(6) : `Sách số ${id}`,
  author: `Tác giả ${id}`,
  coverUrl: id === 4 ? '/api/covers/broken.png' : null,
  availableCopies: id % 3 === 0 ? 0 : 2,
  totalCopies: 3,
  loanCount: 100 - id,
})
const range = (from, n) => Array.from({ length: n }, (_, i) => book(from + i))
const GENRES = ['Văn học', 'Khoa học viễn tưởng và giả tưởng cho thiếu nhi', 'Lịch sử', 'Kinh tế', 'Tâm lý', 'Nghệ thuật', 'Thơ', 'Du lịch', 'Tin học'].map(
  (name, i) => ({ id: i + 1, name, bookCount: 90 - i, children: [] }),
)

let scenario
let requests = []
// { hang: true } calls stay open until the next page, or they use up the browser's 6 sockets per host
const hung = new Set()
const dropHung = () => {
  // answered, not cut: Chrome re-sends a GET whose socket is cut, into the next test's request log
  for (const res of hung) res.writeHead(503).end()
  hung.clear()
}
const DEFAULTS = { role: null, name: 'An', library: 30, popular: 6, genres: 9, loan: true, fail: [], slowMe: 0 }

function answer(path, query) {
  if (path === '/auth/refresh')
    return scenario.role ? { accessToken: 't', user: { id: 1, fullName: scenario.name, role: scenario.role, email: 'a@example.com' } } : 401
  if (scenario.fail.includes(path)) return 500
  if (path === '/books/popular') return range(1, Math.min(scenario.popular, scenario.library))
  if (path === '/books') {
    const size = Number(query.get('size') ?? 12)
    const content = range(1, Math.min(size, scenario.library))
    return { content, page: 0, size, totalElements: scenario.library, totalPages: 1 }
  }
  if (path === '/books/authors') return []
  if (path === '/books/year-range') return { min: 2000, max: 2026 }
  if (/^\/books\/\d+$/.test(path)) return book(Number(path.split('/')[2]))
  if (path === '/genres/tree') return GENRES.slice(0, scenario.genres)
  if (path === '/me/loans/limits') return { maxActive: 2, periodDays: 14, maxRenewals: 1 }
  if (path === '/me/loans') {
    const loan = { id: 1, bookId: 1, bookTitle: 'Sách số 1', status: 'ACTIVE', borrowedAt: '2026-12-25T03:00:00Z', dueDate: '2027-01-08' }
    return { content: scenario.loan ? [loan] : [] }
  }
  if (path === '/me/fines') return { unpaidTotalMinor: 0, fines: [] }
  return 404
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname.startsWith('/api/')) {
    requests.push(url.pathname.slice(4) + url.search)
    // scenario.api(path, method, body) overrides the mock; undefined falls through, { fail, code, message } is an API error
    if (scenario.api) {
      let body = ''
      req.on('data', (chunk) => (body += chunk))
      return req.on('end', () => {
        const own = scenario.api(url.pathname.slice(4), req.method, body, url.searchParams)
        if (own === undefined) return reply(answer(url.pathname.slice(4), url.searchParams))
        reply(own)
      })
    }
    return reply(answer(url.pathname.slice(4), url.searchParams))
  }
  // scenario.brokenChunk: that lazy page's script is gone, as after a new deploy
  if (scenario?.brokenChunk && url.pathname.startsWith(`/assets/${scenario.brokenChunk}-`)) {
    res.writeHead(404)
    return res.end()
  }
  serveFile()

  function reply(data) {
    if (data?.hang) return void hung.add(res) // never answers: the call stays pending
    const status = data?.fail ?? (typeof data === 'number' ? data : 200)
    const send = () => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(status === 200 ? { success: true, data } : { success: false, code: data?.code, message: data?.message ?? 'x', errors: data?.errors }))
    }
    // slowMe: delay for the reader panel calls only
    const delay = url.pathname.startsWith('/api/me/') ? scenario.slowMe : 0
    return delay ? setTimeout(send, delay) : send()
  }

  function serveFile() {
  let file = join(work, 'dist', url.pathname)
  if (!extname(file) || !existsSync(file)) file = join(work, 'dist', 'index.html')
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
  }
})

// ---------- browser ----------
let proc, ws, origin
let seq = 0
const pending = new Map()
const pageErrors = []
const cdp = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    // A dead browser must fail the test, not hang the suite.
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`cdp timeout ${method}`)) }, 15000)
    pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v) }, reject: (e) => { clearTimeout(timer); reject(e) } })
    ws.send(JSON.stringify({ id, method, params }))
  })

async function evaluate(expression) {
  const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  return result.value
}

async function waitFor(expression, what = expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression).catch(() => false)) return
    await sleep(50)
  }
  assert.fail(`timeout: ${what}`)
}

// The old page must be gone before its hung calls are ended: Page.navigate can return while it still runs.
async function leavePage() {
  await cdp('Page.navigate', { url: 'about:blank' })
  await waitFor(`location.href === 'about:blank'`)
  dropHung()
}

async function open(path = '/', { width = 1366, height = 768, touch = false, dark = false, ...data } = {}) {
  await leavePage()
  scenario = { ...DEFAULTS, ...data }
  requests = []
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch })
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: touch })
  await cdp('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  })
  await cdp('Page.navigate', { url: origin + path })
  // loaded = session restored, no skeleton left
  await waitFor(`!!document.querySelector('header [aria-label="Mở menu tài khoản"], header a[href="/register"]') && !document.querySelector('main .skeleton')`, `load ${path}`)
  await evaluate('document.fonts.ready.then(() => true)')
  await sleep(350)
}

async function shot(name) {
  if (!process.env.SHOTS) return
  mkdirSync(process.env.SHOTS, { recursive: true })
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(process.env.SHOTS, `${name}.png`), data, 'base64')
}

// visible header controls as rectangles
const headerBoxes = () =>
  evaluate(`[...document.querySelectorAll('header a, header button')]
    .filter(e => e.checkVisibility({ visibilityProperty: true }))
    .map(e => { const r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label') || e.textContent, left: r.left, right: r.right, height: r.height, width: r.width } })`)
const cards = (id) => `document.querySelectorAll('section[aria-labelledby="${id}"] ul > li')`
const columns = (id) => evaluate(`new Set([...${cards(id)}].map(e => e.offsetLeft)).size`)
const subtitle = () => evaluate(`document.querySelector('#popular-title')?.nextElementSibling.textContent ?? null`)
const headerSearchShown = () =>
  evaluate(`[...document.querySelectorAll('header [aria-label="Mở tìm kiếm nhanh"]')].some(e => e.checkVisibility({ visibilityProperty: true }))`)
const inViewport = (selector) =>
  `(() => { const r = document.querySelector('${selector}')?.getBoundingClientRect(); return !!r && r.top >= 60 && r.top < innerHeight })()`

before(async () => {
  assert.ok(BROWSER, 'no Chromium browser found; set BROWSER=<path>')
  await build({ root: ROOT, logLevel: 'error', build: { outDir: join(work, 'dist') } })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  origin = `http://127.0.0.1:${server.address().port}`
  const profile = join(work, 'profile')
  proc = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'])
  const portFile = join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(50)
  await sleep(200)
  const port = readFileSync(portFile, 'utf8').split('\n')[0]
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') pageErrors.push(message.params.exceptionDetails.exception?.description)
    const call = pending.get(message.id)
    if (!call) return
    pending.delete(message.id)
    if (message.error) call.reject(new Error(message.error.message))
    else call.resolve(message.result)
  }
  await cdp('Runtime.enable')
  await cdp('Page.enable')
})

after(async () => {
  if (ws?.readyState === 1) await cdp('Browser.close').catch(() => {})
  ws?.close()
  proc?.kill()
  server.close()
  server.closeAllConnections() // keep-alive sockets would otherwise keep node running
  await sleep(500)
  rmSync(work, { recursive: true, force: true, maxRetries: 5 })
})

// ---------- normal flow ----------
describe('luong dung', () => {
  test('header: menu order, guest buttons, no loans icon', async () => {
    await open('/')
    assert.equal(await evaluate(`document.querySelectorAll('header').length`), 1)
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('header nav a')].map(a => a.textContent)`), ['Trang chủ', 'Kho sách', 'Thể loại', 'Hướng dẫn mượn'])
    assert.equal(await evaluate(`!!document.querySelector('header a[href="/login"]') && !!document.querySelector('header a[href="/register"]')`), true)
    assert.equal(await evaluate(`!!document.querySelector('header a[href="/me/loans"]')`), false)
    await shot('guest-1366')
  })

  test('header: MEMBER gets loans icon, bell and account menu', async () => {
    await open('/', { role: 'MEMBER' })
    for (const sel of ['a[href="/me/loans"]', '[aria-label^="Thông báo"]', '[aria-label="Mở menu tài khoản"]'])
      assert.equal(await evaluate(`!!document.querySelector('header ${sel}')?.checkVisibility()`), true, sel)
    await shot('member-1366')
  })

  test('header search hidden over the hero, shown after scrolling, always shown elsewhere', async () => {
    for (const width of [1366, 1100, 360]) {
      await open('/', { width })
      assert.equal(await headerSearchShown(), false, `top, ${width}`)
      await evaluate('window.scrollTo(0, 700)')
      await sleep(500)
      assert.equal(await headerSearchShown(), true, `scrolled, ${width}`)
    }
    await open('/books')
    assert.equal(await headerSearchShown(), true)
  })

  test('1366x768 guest: hero 360-460px and first book row is visible without scrolling', async () => {
    await open('/')
    const hero = await evaluate(`document.querySelector('main section').getBoundingClientRect().height`)
    assert.ok(hero >= 360 && hero <= 460, `hero height ${hero}`)
    const top = await evaluate(`${cards('new-title')}[0].getBoundingClientRect().top`)
    assert.ok(top < 768, `first card top ${top}`)
  })

  // position is not enough: the card must also be painted (entrance animation may keep it at opacity 0)
  test('1366x768 guest: the first book card is actually painted on first load', async () => {
    await open('/')
    await sleep(1500)
    const opacity = await evaluate(`(() => { let o = 1; for (let e = ${cards('new-title')}[0]; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o })()`)
    assert.ok(opacity > 0.9, `first card opacity ${opacity} while its top is inside the screen`)
  })

  for (const [label, loan] of [['with an active loan', true], ['without loans', false]]) {
    test(`1366x768 MEMBER ${label}: first book row is visible without scrolling`, async () => {
      await open('/', { role: 'MEMBER', loan })
      await shot(`member-1366-loan-${loan}`)
      const title = await evaluate(`document.querySelector('#new-title').getBoundingClientRect().top`)
      const top = await evaluate(`${cards('new-title')}[0].getBoundingClientRect().top`)
      assert.ok(top < 768, `row heading at y=${Math.round(title)}, first card at y=${Math.round(top)}, screen height 768`)
    })
  }

  test('section order and shared max width', async () => {
    await open('/', { width: 1600 })
    assert.deepEqual(
      await evaluate(`[...document.querySelectorAll('main nav[aria-label="Lọc nhanh"], main section[aria-labelledby]')].map(e => e.getAttribute('aria-labelledby') || 'chips')`),
      ['chips', 'new-title', 'popular-title', 'genres-title', 'guide-title'],
    )
    const widths = await evaluate(`['header > div', 'main', 'footer > div'].map(s => document.querySelector(s).getBoundingClientRect().width)`)
    assert.deepEqual(widths, [1280, 1280, 1280])
  })

  for (const [width, cols] of [[360, 2], [700, 3], [1024, 6], [1366, 6]]) {
    test(`grids at ${width}px: ${cols} columns, 12 new + 6 popular cards, none cut off`, async () => {
      await open('/', { width })
      assert.equal(await evaluate(`${cards('new-title')}.length`), 12)
      assert.equal(await evaluate(`${cards('popular-title')}.length`), 6)
      assert.equal(await columns('new-title'), cols)
      assert.equal(await columns('popular-title'), cols)
      assert.equal(await evaluate(`[...${cards('new-title')}, ...${cards('popular-title')}].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth })`), true)
    })
  }

  test('popular: enough books from the last 30 days, no padding request', async () => {
    await open('/', { popular: 10 })
    assert.equal(await evaluate(`${cards('popular-title')}.length`), 6)
    assert.match(await subtitle(), /30 ngày/)
    assert.equal(requests.some((r) => r.includes('loanCount')), false)
  })

  test('quick chips: targets, and clicking one filters the catalog', async () => {
    await open('/')
    const hrefs = await evaluate(`[...document.querySelectorAll('nav[aria-label="Lọc nhanh"] a')].map(a => a.getAttribute('href'))`)
    assert.deepEqual(hrefs, ['/books', '/books?availability=AVAILABLE', '/books?sort=createdAt,desc', '/books?genreId=1', '/books?genreId=2', '/books?genreId=3', '/books?genreId=4'])
    requests = []
    await evaluate(`document.querySelector('a[href="/books?availability=AVAILABLE"]').click()`)
    await waitFor(`location.pathname === '/books'`)
    const sent = () => requests.some((r) => r.startsWith('/books?') && r.includes('availability=AVAILABLE'))
    for (let i = 0; i < 100 && !sent(); i++) await sleep(50)
    const state = await evaluate(`location.href + ' | ' + document.querySelector('main').textContent.slice(0, 200)`)
    assert.ok(sent(), `after click: ${state} | requests: [${requests.join(' ')}]`)
  })

  for (const [text, id] of [['Thể loại', 'the-loai'], ['Hướng dẫn mượn', 'huong-dan-muon']]) {
    test(`from /books, "${text}" opens home and scrolls to #${id}`, async () => {
      await open('/books')
      await evaluate(`[...document.querySelectorAll('header nav a')].find(a => a.textContent === '${text}').click()`)
      await waitFor(inViewport(`#${id}`), `#${id} in viewport`)
    })
  }

  test('drawer on phones has both section links', async () => {
    await open('/', { width: 360, touch: true })
    await evaluate(`document.querySelector('[aria-label="Mở menu"]').click()`)
    await waitFor(`!!document.querySelector('nav[aria-label="Menu"]')`)
    const hrefs = await evaluate(`[...document.querySelectorAll('nav[aria-label="Menu"] a')].map(a => a.getAttribute('href'))`)
    assert.ok(hrefs.includes('/#the-loai') && hrefs.includes('/#huong-dan-muon'), hrefs.join(' '))
    await evaluate(`document.querySelector('nav[aria-label="Menu"] a[href="/#huong-dan-muon"]').click()`)
    await waitFor(inViewport('#huong-dan-muon'))
  })

  test('header and the /books filter panel stay sticky', async () => {
    await open('/')
    await evaluate('window.scrollTo(0, 900)')
    await sleep(200)
    assert.equal(await evaluate(`document.querySelector('header').getBoundingClientRect().top`), 0)
    await open('/books', { height: 600, library: 60 })
    await evaluate('window.scrollTo(0, 500)')
    await sleep(200)
    assert.equal(Math.round(await evaluate(`document.querySelector('main .sticky').getBoundingClientRect().top`)), 96)
  })

  test('card overlay: hidden by default, shown on keyboard focus and hover, never on touch', async () => {
    const overlay = `${cards('new-title')}[0].querySelector('a[aria-label^="Xem chi tiết"]').parentElement`
    await open('/')
    assert.equal(await evaluate(`getComputedStyle(${overlay}).opacity`), '0')
    await evaluate(`${cards('new-title')}[0].querySelector('a[aria-label^="Xem chi tiết"]').focus()`)
    await waitFor(`getComputedStyle(${overlay}).opacity === '1'`, 'shown on focus')
    await evaluate(`document.activeElement.blur(); ${cards('new-title')}[0].scrollIntoView({ block: 'center', behavior: 'instant' })`)
    await sleep(200)
    const at = await evaluate(`(() => { const r = ${cards('new-title')}[0].querySelector('a').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 3 } })()`)
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at })
    await waitFor(`getComputedStyle(${overlay}).opacity === '1'`, 'shown on hover')
    // the overlay does not steal clicks on the cover
    assert.equal(await evaluate(`document.elementFromPoint(${at.x}, ${at.y}).closest('a')?.getAttribute('href')`), '/books/1')
    await shot('hover-1366')
    await open('/', { width: 360, touch: true })
    assert.equal(await evaluate(`getComputedStyle(${overlay}).display`), 'none')
  })

  for (const dark of [false, true]) {
    test(`genre tiles (${dark ? 'dark' : 'light'}): 8 tiles, names in text colour, max 2 lines`, async () => {
      await open('/', { dark })
      assert.equal(await evaluate(`${cards('genres-title')}.length`), 8)
      assert.equal(await evaluate(`[...document.querySelectorAll('#the-loai li .text-fg')].every(e => getComputedStyle(e).color === getComputedStyle(document.body).color && e.getBoundingClientRect().height <= 2 * parseFloat(getComputedStyle(e).lineHeight) + 1)`), true)
      await evaluate(`document.querySelector('#the-loai').scrollIntoView({ behavior: 'instant' })`)
      await sleep(500)
      await shot(`genres-${dark ? 'dark' : 'light'}`)
    })
  }
})

// ---------- edge cases ----------
describe('truong hop bien', () => {
  // overflow-x-clip hides overflow instead of showing a scrollbar, so measure every element
  const offscreen = `[...document.querySelectorAll('header *, main *')]
    .filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('.overflow-x-auto, .overflow-hidden, [aria-hidden="true"], .sr-only'))
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5) })
    .map(e => e.tagName + ' ' + (e.textContent || e.getAttribute('aria-label') || '').slice(0, 30))`

  for (const role of [null, 'MEMBER', 'LIBRARIAN', 'ADMIN']) {
    test(`360px ${role ?? 'guest'}: header fully visible, nothing clipped or overlapping`, async () => {
      await open('/', { width: 360, height: 740, touch: true, role, name: 'Nguyễn Thị Hoàng Phương Thảo '.repeat(3) })
      await evaluate('window.scrollTo(0, 700)') // header search now takes part too
      await sleep(500)
      const boxes = (await headerBoxes()).sort((a, b) => a.left - b.left)
      await shot(`header-360-${role ?? 'guest'}`)
      for (const box of boxes) assert.ok(box.left >= 0 && box.right <= 360, `${box.name}: ${box.left}..${box.right}`)
      boxes.slice(1).forEach((box, i) => assert.ok(box.left >= boxes[i].right - 0.5, `${box.name} overlaps ${boxes[i].name}`))
      // not squeezed: the register button stays on one line, icon buttons keep their width
      for (const box of boxes) assert.ok(box.height <= 44 && box.width >= 30, `${box.name}: ${box.width}x${box.height}`)
      assert.deepEqual(await evaluate(offscreen), [])
      assert.equal(await evaluate('document.documentElement.scrollWidth'), 360)
    })
  }

  test('360px: chip strip scrolls inside itself', async () => {
    await open('/', { width: 360, touch: true })
    const [scroll, client] = await evaluate(`(() => { const u = document.querySelector('nav[aria-label="Lọc nhanh"] ul'); return [u.scrollWidth, u.clientWidth] })()`)
    assert.ok(scroll > client && client <= 360, `${scroll}/${client}`)
    await shot('home-360')
  })

  for (const width of [768, 1024, 1279, 1280]) {
    test(`header at ${width}px with MEMBER and long name: fits, nothing overlaps`, async () => {
      await open('/books', { width, role: 'MEMBER', name: 'Nguyễn Thị Hoàng Phương Thảo' })
      const boxes = (await headerBoxes()).sort((a, b) => a.left - b.left)
      await shot(`header-${width}`)
      for (const box of boxes) assert.ok(box.right <= width && box.height <= 44, `${box.name}: right ${box.right}, h ${box.height}`)
      boxes.slice(1).forEach((box, i) => assert.ok(box.left >= boxes[i].right - 0.5, `${box.name} overlaps ${boxes[i].name}`))
    })
  }

  for (const popular of [0, 3, 5]) {
    test(`popular returns ${popular}: padded to 6 unique books, subtitle changes`, async () => {
      await open('/', { popular })
      const titles = await evaluate(`[...${cards('popular-title')}].map(li => li.querySelector('a[href^="/books/"]').getAttribute('href'))`)
      assert.equal(titles.length, 6)
      assert.equal(new Set(titles).size, 6)
      assert.equal(await subtitle(), 'Được bạn đọc mượn nhiều nhất.')
    })
  }

  test('library with 4 books: 4 cards each, no fake ones, subtitle not claiming padding', async () => {
    await open('/', { library: 4, popular: 4 })
    assert.equal(await evaluate(`${cards('new-title')}.length`), 4)
    assert.equal(await evaluate(`${cards('popular-title')}.length`), 4)
    assert.match(await subtitle(), /30 ngày/)
  })

  test('empty library and no genres: sections hidden, fixed chips and guide remain', async () => {
    await open('/', { library: 0, popular: 0, genres: 0 })
    assert.equal(await evaluate(`!!document.querySelector('#new-title, #popular-title, #the-loai')`), false)
    assert.equal(await evaluate(`document.querySelectorAll('nav[aria-label="Lọc nhanh"] a').length`), 3)
    assert.equal(await evaluate(`document.querySelectorAll('#huong-dan-muon li').length`), 3)
  })

  test('2 genres: 2 genre chips', async () => {
    await open('/', { genres: 2 })
    assert.equal(await evaluate(`document.querySelectorAll('nav[aria-label="Lọc nhanh"] a').length`), 5)
  })

  test('broken cover image falls back to the generated cover', async () => {
    await open('/')
    await evaluate(`${cards('new-title')}[3].scrollIntoView({ behavior: 'instant' })`)
    await waitFor(`!${cards('new-title')}[3].querySelector('img')`)
  })

  test('copy: no loan limits hard-coded and no online reservation wording', async () => {
    await open('/')
    const guide = await evaluate(`[...document.querySelectorAll('#huong-dan-muon h3, #huong-dan-muon p')].map(e => e.textContent).join(' ')`)
    assert.doesNotMatch(guide, /\d/)
    assert.doesNotMatch(await evaluate('document.body.textContent'), /đặt mượn|giữ chỗ|đặt trước|một cú nhấp/i)
  })

  test('copy, MEMBER without loans: no online reservation wording', async () => {
    await open('/', { role: 'MEMBER', loan: false })
    assert.doesNotMatch(await evaluate(`document.querySelector('main').textContent`), /đặt mượn|giữ chỗ|đặt trước/i)
  })
})

// ---------- errors and access ----------
describe('truong hop loi', () => {
  test('popular fails: section hidden, rest of the page fine', async () => {
    await open('/', { fail: ['/books/popular'] })
    assert.equal(await evaluate(`!!document.querySelector('#popular-title')`), false)
    assert.equal(await evaluate(`${cards('new-title')}.length`), 12)
  })

  test('every book API fails: hero, chips and guide still render', async () => {
    pageErrors.length = 0
    await open('/', { fail: ['/books', '/books/popular', '/genres/tree'] })
    assert.equal(await evaluate(`!!document.querySelector('h1') && !!document.querySelector('#huong-dan-muon')`), true)
    assert.equal(await evaluate(`!!document.querySelector('#new-title, #popular-title, #the-loai')`), false)
    assert.deepEqual(pageErrors, [])
  })

  test('padding request fails: popular hidden', async () => {
    await open('/', { popular: 2, fail: ['/books'] })
    assert.equal(await evaluate(`!!document.querySelector('#popular-title')`), false)
  })

  test('genres fail: /#huong-dan-muon still scrolls', async () => {
    await open('/#huong-dan-muon', { fail: ['/genres/tree'] })
    await waitFor(inViewport('#huong-dan-muon'))
  })

  test('guest opening /me/loans is sent to login; guest calls no /me API on home', async () => {
    await open('/')
    assert.deepEqual(requests.filter((r) => r.startsWith('/me')), [])
    await cdp('Page.navigate', { url: `${origin}/me/loans` })
    await waitFor(`location.pathname === '/login'`)
  })
})

// ---------- regressions for the four fixed defects, and the hash scroll with a slow reader panel ----------
describe('hoi quy sau lan sua', () => {
  const opacityOf = (el) => `(() => { let o = 1; for (let e = ${el}; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o })()`

  for (const [width, height] of [[1366, 768], [1024, 600], [360, 640]]) {
    test(`fix 1: at ${width}x${height} a new-books card inside the screen is painted without scrolling`, async () => {
      await open('/', { width, height })
      // scroll only as far as needed to bring the grid edge into the screen on small phones
      await evaluate(`(() => { const top = ${cards('new-title')}[0].getBoundingClientRect().top; if (top > innerHeight - 40) window.scrollTo(0, top - innerHeight + 40) })()`)
      await waitFor(`${opacityOf(`${cards('new-title')}[0]`)} > 0.9`, 'first card painted')
    })
  }

  test('fix 2+3: MEMBER sees the bento between the new books and the popular row', async () => {
    await open('/', { role: 'MEMBER' })
    assert.deepEqual(
      await evaluate(`[...document.querySelectorAll('main section[aria-labelledby]')].map(e => e.getAttribute('aria-labelledby'))`),
      ['new-title', 'bento-title', 'popular-title', 'genres-title', 'guide-title'],
    )
  })

  for (const path of ['/login', '/register']) {
    test(`fix 4: ${path} has no online reservation wording`, async () => {
      scenario = { ...DEFAULTS }
      await cdp('Page.navigate', { url: origin + path })
      await waitFor(`location.pathname === '${path}' && !!document.querySelector('form')`)
      assert.doesNotMatch(await evaluate('document.body.textContent'), /đặt mượn|giữ chỗ|đặt trước/i)
    })
  }

  // distance between where the page ended up and where the target should be (scroll-mt-24 = 96px, clamped to the page end)
  const miss = (id) => `(() => {
    const top = document.getElementById('${id}').getBoundingClientRect().top + scrollY
    return Math.round(scrollY - Math.min(top - 96, document.documentElement.scrollHeight - innerHeight)) + 0 // -0 is not serialisable
  })()`

  async function settled(id, label) {
    // #huong-dan-muon: the home page itself is rendered, not the previous route that has no skeleton either
    await waitFor(`!!document.querySelector('#huong-dan-muon') && !document.querySelector('main .skeleton')`, 'panel loaded')
    await sleep(2000)
    // then let a smooth scroll that is still running finish: same position for 1s
    for (let last = null, same = 0, i = 0; same < 4 && i < 40; i++) {
      const y = await evaluate('scrollY')
      same = y === last ? same + 1 : 0
      last = y
      await sleep(250)
    }
    const off = await evaluate(miss(id))
    assert.ok(Math.abs(off) <= 24, `${label}: #${id} missed by ${off}px`)
  }

  const CASES = [
    ['active loan', {}],
    ['no loans', { loan: false }],
    ['panel call fails', { fail: ['/me/loans'] }],
  ]
  for (const [width, height] of [[1366, 768], [360, 740]]) {
    for (const [label, data] of CASES) {
      for (const id of ['the-loai', 'huong-dan-muon']) {
        test(`slow reader panel, ${width}px, ${label}: direct /#${id} lands on target`, async () => {
          await open(`/#${id}`, { width, height, role: 'MEMBER', slowMe: 1500, ...data })
          await settled(id, label)
        })
      }
    }
    for (const id of ['the-loai', 'huong-dan-muon']) {
      test(`slow reader panel, ${width}px: from /books to /#${id} lands on target`, async () => {
        await open('/books', { width, height, role: 'MEMBER', slowMe: 1500 })
        if (width >= 1024) await evaluate(`document.querySelector('header nav a[href="/#${id}"]').click()`)
        else {
          await evaluate(`document.querySelector('[aria-label="Mở menu"]').click()`)
          await waitFor(`!!document.querySelector('nav[aria-label="Menu"]')`)
          await evaluate(`document.querySelector('nav[aria-label="Menu"] a[href="/#${id}"]').click()`)
        }
        await waitFor(`location.pathname === '/'`)
        await settled(id, 'in-app')
      })
    }
  }

  // no reader panel for staff, so the scroll must not wait for one
  for (const role of ['LIBRARIAN', 'ADMIN']) {
    test(`${role}: /#huong-dan-muon still scrolls without a reader panel`, async () => {
      await open('/#huong-dan-muon', { role })
      await settled('huong-dan-muon', role)
    })
  }

  // Safari has no scroll anchoring: nothing corrects the position when content above the target changes height
  for (const [width, height] of [[1366, 768], [360, 740]]) {
    for (const [label, data] of CASES) {
      test(`no scroll anchoring, ${width}px, ${label}: direct /#the-loai lands on target`, async () => {
        const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', {
          source: "document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>*{overflow-anchor:none!important}</style>'))",
        })
        try {
          await open('/#the-loai', { width, height, role: 'MEMBER', slowMe: 1500, ...data })
          await settled('the-loai', label)
        } finally {
          await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier })
        }
      })
    }
  }
})

// ---------- release blockers B1-B9 ----------
describe('hoi quy B1-B9', () => {
  const me = { id: 7, fullName: 'Người Dùng Thử', email: 'thu@example.test', createdAt: '2026-01-15T03:00:00Z', notifyDueReminders: true }
  const loan = { id: 11, userId: 7, bookId: 1, bookTitle: 'Sách thử', status: 'ACTIVE', overdue: true, dueDate: '2026-12-20', renewCount: 0 }
  const paged = (content) => ({ content, page: 0, size: 20, totalElements: content.length, totalPages: 1 })

  const has = (text) => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`)
  const see = (text) => waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`, `see "${text}"`)
  const find = (text, selector) =>
    `[...document.querySelectorAll('${selector}')].find(e => e.textContent.trim().includes(${JSON.stringify(text)}) && e.checkVisibility())`
  const click = async (text, selector = 'button, a') => {
    await waitFor(`!!${find(text, selector)}`, `click "${text}"`)
    await evaluate(`${find(text, selector)}.click()`)
  }
  const dialogGone = () => waitFor(`!document.querySelector('[role=dialog]')`, 'dialog closed')

  // unlike open(), does not expect the reader header: auth, staff and error screens have none
  async function visit(path, ready, { width = 1366, ...data } = {}) {
    await leavePage()
    scenario = { ...DEFAULTS, ...data }
    requests = []
    pageErrors.length = 0
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 500 })
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: width < 500 })
    await cdp('Page.navigate', { url: origin + path })
    await see(ready)
  }

  // the desk with one reader and one loan; posts records every return request body
  async function desk({ fineMinor = 50000, rows, returnError, rowsError } = {}) {
    const posts = []
    let returned = false
    await visit('/desk', 'Chưa chọn bạn đọc', {
      role: 'LIBRARIAN',
      api(path, method, body) {
        if (path === '/desk/members') return paged([me])
        if (path === '/desk/members/7') return { user: me, limits: { maxActive: 2, periodDays: 14, maxRenewals: 1 }, activeLoans: returned ? [] : [loan] }
        if (path === '/desk/loans') return rowsError ? { fail: 500 } : paged(rows ?? [{ loan, memberName: me.fullName, fineMinor, fineEstimated: fineMinor > 0 }])
        if (method === 'POST' && path === '/desk/loans/11/return') {
          posts.push(body)
          if (returnError) return returnError
          returned = true
          return { ...loan, status: 'RETURNED', returnCondition: JSON.parse(body).condition }
        }
      },
    })
    await evaluate(`document.querySelector('input[placeholder="Email hoặc tên bạn đọc"]').focus()`)
    await cdp('Input.insertText', { text: 'thu' })
    await evaluate(`document.querySelector('input[placeholder="Email hoặc tên bạn đọc"]').form.requestSubmit()`)
    await click('thu@example.test', 'button')
    await see('Sách thử')
    return posts
  }
  const openDialog = async () => {
    await click('Nhận trả', 'button')
    await see('Xác nhận trả')
  }

  // due date relative to the real today, in the local calendar the dialog uses (days < 0: already late)
  const dueIn = (days, fineMinor = 0) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const dueDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return [{ loan: { ...loan, overdue: days < 0, dueDate }, memberName: me.fullName, fineMinor, fineEstimated: fineMinor > 0 }]
  }
  const alertText = () => evaluate(`[...document.querySelectorAll('[role=dialog] [role=alert]')].map(e => e.textContent).join('|')`)
  for (const [label, days, fine, expected] of [
    ['late 5 days, nothing to charge (waived or grace)', -5, 0, /^Trễ 5 ngày, không ghi thêm phạt\.$/],
    ['late 1 day, nothing to charge', -1, 0, /^Trễ 1 ngày, không ghi thêm phạt\.$/],
    ['due today', 0, 0, /^Trả đúng hạn, không bị phạt\.$/],
    ['late 5 days with a fine', -5, 30000, /^Trễ 5 ngày — phạt 30\.000.* sẽ được ghi cho bạn đọc\.$/],
  ]) {
    test(`return dialog: ${label}`, async () => {
      const posts = await desk({ rows: dueIn(days, fine) })
      await openDialog()
      assert.match(await alertText(), expected)
      assert.deepEqual(posts, [])
    })
  }

  // grace period: the server still lists the loan in `estimated`, with amountMinor 0 (FineServiceImpl.myFines)
  const myFines = (...estimated) => ({ unpaidTotalMinor: 0, fines: [], estimated })
  const estimate = (amountMinor) => ({ loanId: loan.id, bookId: 1, bookTitle: loan.bookTitle, dueDate: loan.dueDate, overdueDays: 5, amountMinor })
  for (const [label, days, fines, expected] of [
    ['not overdue', 3, myFines(), /Hạn trả: \d{2}\/\d{2}\/\d{4}\. Trả đúng hạn để không bị tính phạt\./],
    ['late with an estimate', -5, myFines(estimate(30000)), /quá hạn 5 ngày\. Tiền phạt tạm tính đến hôm nay: 30\.000/],
    ['late, nothing to charge (waived)', -5, myFines(), /Sách đã quá hạn, hiện không ghi thêm phạt\./],
    ['late, within the grace period', -5, myFines(estimate(0)), /Sách đã quá hạn, hiện không ghi thêm phạt\./],
    ['late, fines still loading', -5, { hang: true }, /Sách đã quá hạn\. Hãy trả sớm tại quầy\./],
    ['late, fines failed to load', -5, { fail: 500 }, /Sách đã quá hạn\. Hãy trả sớm tại quầy\./],
  ]) {
    test(`reader return dialog: ${label}`, async () => {
      const api = (path) => {
        if (path === '/me/loans') return paged(dueIn(days).map((row) => row.loan))
        if (path === '/me/fines') return fines
      }
      await visit('/me/loans', 'Sách thử', { role: 'MEMBER', api })
      await click('Trả sách', 'button')
      await see('quầy thủ thư')
      await sleep(200) // let the fines response land
      assert.match(await evaluate(`document.querySelector('[role=dialog]').innerText`), expected)
    })
  }

  // /me/fines: only estimates above 0 are listed; the server total and the blocked warning stay as sent
  const item = (loanId, bookTitle, amountMinor) => ({ loanId, bookId: 1, bookTitle, dueDate: '2026-12-20', overdueDays: 5, amountMinor })
  for (const [label, estimated, shown] of [
    ['no estimate', [], []],
    ['one estimate above 0', [item(11, 'Sách A', 30000)], [/Sách A.*trễ 5 ngày, phạt tạm tính 30\.000/]],
    ['only 0 estimates (grace period)', [item(11, 'Sách A', 0), item(12, 'Sách B', 0)], []],
    ['0 mixed with positive', [item(11, 'Sách A', 0), item(12, 'Sách B', 1000), item(13, 'Sách C', 0)], [/Sách B.*phạt tạm tính 1\.000/]],
  ]) {
    for (const blocked of [false, true]) {
      test(`my fines: ${label}, blocked=${blocked}`, async () => {
        const data = { unpaidTotalMinor: 70000, unpaidCount: 2, paidThisMonthMinor: 0, blocked, blockThresholdMinor: 50000, fines: [], estimated }
        await visit('/me/fines', 'Tổng còn nợ', { role: 'MEMBER', api: (path) => (path === '/me/fines' ? data : undefined) })
        const lines = await evaluate(`[...document.querySelectorAll('main [role=alert] li')].map(e => e.textContent)`)
        assert.equal(lines.length, shown.length, lines.join(' | '))
        shown.forEach((pattern, i) => assert.match(lines[i], pattern))
        assert.equal(await has('Sách đang quá hạn, chưa trả'), shown.length > 0)
        assert.equal(await has('phạt tạm tính'), shown.length > 0)
        assert.equal(await evaluate(`document.querySelectorAll('main [role=alert]').length`), (shown.length > 0) + blocked)
        assert.equal(await has('nên tạm thời không thể mượn sách'), blocked)
        assert.equal(await has('70.000'), true)
        assert.deepEqual(pageErrors, [])
      })
    }
  }

  test('B1+B5: all three /me tabs render, with join date and the e-mail wording', async () => {
    const api = (path) => (path === '/me/stats' ? { booksRead: 3 } : undefined)
    for (const [tab, ready] of [['', 'Thành viên từ'], ['?tab=security', 'Thành viên từ'], ['?tab=notifications', 'Nhắc hạn trả']]) {
      await visit(`/me${tab}`, ready, { role: 'MEMBER', api })
      assert.equal(await has('Đã có lỗi xảy ra'), false, tab)
      assert.deepEqual(pageErrors, [], tab)
    }
    assert.equal(await has('Chuông báo và email nhắc'), true)
    assert.equal(await has('không gửi email'), false)
  })

  test('B3: nothing is sent until confirm; dialog has 3 conditions and the server fine', async () => {
    const posts = await desk()
    await openDialog()
    assert.ok(requests.includes('/desk/loans?tab=ACTIVE&userId=7&size=50'), requests.join(' '))
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('[role=dialog] input[type=radio]')].map(e => e.value)`), ['GOOD', 'DAMAGED', 'LOST'])
    assert.equal(await evaluate(`document.querySelector('[role=dialog] input:checked').value`), 'GOOD')
    assert.equal(await has('50.000'), true)
    assert.equal(await has('Trả đúng hạn'), false)
    assert.equal(await has('Sách về lại kệ.'), true)
    assert.equal(await has('đang chờ'), false)
    await click('Hủy', '[role=dialog] button')
    await dialogGone()
    await openDialog()
    for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await dialogGone()
    assert.deepEqual(posts, [])
  })

  for (const [value, label, message] of [['GOOD', 'Tốt', 'Đã nhận trả'], ['DAMAGED', 'Hư hỏng', 'Đã nhận trả'], ['LOST', 'Mất', 'trừ khỏi kho.']]) {
    test(`B3: confirm ${value} sends one request and refreshes the reader`, async () => {
      const posts = await desk()
      await openDialog()
      await click(label, '[role=dialog] label')
      await click('Xác nhận trả', 'button')
      await see('Không có sách nào.')
      await see(message)
      await dialogGone()
      assert.deepEqual(posts, [`{"condition":"${value}"}`])
      assert.equal(await has('0/2'), true)
    })
  }

  test('B3 edge: no fine says on time; double click reads the row once', async () => {
    await desk({ rows: dueIn(3) })
    // real mouse events: two el.click() in one script run would not let React disable the button in between
    const at = await evaluate(`(e => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })(${find('Nhận trả', 'button')})`)
    for (const clickCount of [1, 2])
      for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount })
    await see('Trả đúng hạn, không bị phạt.')
    assert.equal(requests.filter((r) => r.startsWith('/desk/loans?')).length, 1)
  })

  test('B3 error: loan already closed elsewhere: message, no dialog, panel re-read', async () => {
    const posts = await desk({ rows: [] })
    const reads = () => requests.filter((r) => r === '/desk/members/7').length
    const before = reads()
    await click('Nhận trả', 'button')
    await see('Lượt mượn này không còn đang mở.')
    for (let i = 0; i < 40 && reads() === before; i++) await sleep(50)
    assert.ok(reads() > before)
    assert.equal(await evaluate(`!!document.querySelector('[role=dialog]')`), false)
    assert.deepEqual(posts, [])
  })

  test('B3 error: row request fails: toast, no dialog, button usable again', async () => {
    const posts = await desk({ rowsError: true })
    await click('Nhận trả', 'button')
    await see('Không thể kết nối máy chủ')
    assert.equal(await evaluate(`!!document.querySelector('[role=dialog]')`), false)
    assert.equal(await evaluate(`${find('Nhận trả', 'button')}.disabled`), false)
    assert.deepEqual(posts, [])
  })

  test('B3 error: server refuses the return: dialog stays with the reason', async () => {
    await desk({ returnError: { fail: 409, code: 'LOAN_ALREADY_RETURNED', message: 'Lượt mượn đã được trả.' } })
    await openDialog()
    await click('Xác nhận trả', 'button')
    await see('Lượt mượn đã được trả.')
    assert.equal(await evaluate(`!!document.querySelector('[role=dialog]')`), true)
  })

  const longBooks = (title) => (path) =>
    path === '/admin/books' ? paged([{ id: 1, title, author: 'Tác giả', isbn: '9780000000000', totalCopies: 3, availableCopies: 2, genres: [] }]) : undefined
  for (const [label, title] of [['with spaces', 'Một cuốn sách có tên rất dài '.repeat(5)], ['one long word', 'Khôngcókhoảngtrắng'.repeat(8)]]) {
    test(`B4: /admin/books at 375px, long title ${label}: no sideways scroll`, async () => {
      await visit('/admin/books', title.slice(0, 18), { width: 375, role: 'ADMIN', api: longBooks(title) })
      await sleep(400)
      assert.equal(await evaluate('document.documentElement.scrollWidth'), 375)
      assert.equal(await evaluate(`(e => e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === 'ellipsis')([...document.querySelectorAll('button .truncate')].find(e => e.checkVisibility() && e.textContent.startsWith(${JSON.stringify(title.slice(0, 18))})))`), true)
    })
  }

  test('dashboard: ADMIN sees counts, money and lists; a failed source only blanks its tile', async () => {
    const total = (n) => ({ content: [], page: 0, size: 1, totalElements: n, totalPages: n })
    const loan = { id: 11, bookTitle: 'Sách thử', status: 'ACTIVE', overdue: true, borrowedAt: '2026-12-01T03:00:00Z', dueDate: '2026-12-15' }
    const api = (path, method, body, query) => {
      if (path === '/admin/books') return total(1234)
      if (path === '/admin/fines/summary') return { outstandingMinor: 45000, outstandingCount: 3, collectedThisMonthMinor: 120000, waivedMinor: 0, waivedCount: 0 }
      if (path !== '/desk/loans') return undefined
      if (query.get('tab') === 'ACTIVE') return total(8)
      if (query.get('tab') === 'OVERDUE') return total(2)
      return { ...total(1), content: [{ loan, memberName: 'Bạn Thử' }] }
    }
    await visit('/admin', 'Lượt mượn gần đây', { role: 'ADMIN', api, fail: ['/admin/users'] })
    for (const text of ['Bạn Thử', 'Quá hạn', 'Sách số 1', 'Sách số 5']) await see(text)
    await waitFor(`!document.querySelector('main .skeleton')`)
    const tiles = await evaluate(`[...document.querySelectorAll('main a.card')].map(a => [a.getAttribute('href'), a.querySelectorAll('p')[1].textContent.replace(/\\s/g, ' ')])`)
    assert.deepEqual(tiles, [
      ['/admin/books?status=ACTIVE', '1.234'],
      ['/admin/users?role=MEMBER', '—'],
      ['/desk/loans?tab=ACTIVE', '8'],
      ['/desk/loans?tab=OVERDUE', '2'],
      ['/admin/fines', '45.000 ₫'],
      ['/admin/fines?status=PAID', '120.000 ₫'],
    ])
    assert.equal(await has('Sách số 6'), false)
  })

  // ---------- dashboard /admin ----------
  const SOURCES = ['titles', 'members', 'active', 'overdue', 'fines', 'recent', 'popular']
  const sourceOf = (path, query) => {
    if (path === '/admin/books') return 'titles'
    if (path === '/admin/users') return 'members'
    if (path === '/admin/fines/summary') return 'fines'
    if (path === '/books/popular') return 'popular'
    if (path === '/desk/loans') return { ACTIVE: 'active', OVERDUE: 'overdue' }[query.get('tab')] ?? 'recent'
  }
  const counted = (n, content = []) => ({ content, page: 0, size: 1, totalElements: n, totalPages: n })
  const summary = { outstandingMinor: 45000, outstandingCount: 3, collectedThisMonthMinor: 120000, waivedMinor: 7000, waivedCount: 2 }
  const recentRow = (id, bookTitle, extra) => ({
    memberName: `Bạn đọc ${id}`,
    loan: { id, bookTitle, status: 'ACTIVE', overdue: false, borrowedAt: '2026-12-01T03:00:00Z', dueDate: '2030-01-01', ...extra },
  })
  const FULL = {
    titles: counted(1234),
    members: counted(56),
    active: counted(8),
    overdue: counted(2),
    fines: summary,
    recent: counted(1, [recentRow(1, 'Sách thử')]),
    popular: [{ id: 1, title: 'Sách số 1', author: 'Tác giả 1' }],
  }
  const VALUES = ['1.234', '56', '8', '2', '45.000 ₫', '120.000 ₫']
  // `pick(source)` overrides one source of the full data set
  const dashApi = (pick = () => undefined) => (path, method, body, query) => {
    const source = sourceOf(path, query)
    return source && (pick(source) ?? FULL[source])
  }
  const tileValues = () => evaluate(`[...document.querySelectorAll('main a.card')].map(a => a.querySelectorAll('p')[1].textContent.replace(/\\s/g, ' '))`)
  const listCards = () => evaluate(`[...document.querySelectorAll('main section.card')].map(s => s.innerText)`)
  const dashboard = async (pick, options = {}) => {
    await visit('/admin', 'Lượt mượn gần đây', { role: 'ADMIN', api: dashApi(pick), ...options })
    await waitFor(`!document.querySelector('main .skeleton')`)
  }
  const staffRequests = () => requests.filter((r) => /^\/(desk|admin)/.test(r))

  test('dashboard: exactly the 7 expected requests, with their filters', async () => {
    await dashboard()
    await sleep(300)
    assert.deepEqual(requests.filter((r) => !r.startsWith('/auth')).sort(), [
      '/admin/books?status=ACTIVE&size=1',
      '/admin/fines/summary',
      '/admin/users?role=MEMBER&size=1',
      '/books/popular',
      '/desk/loans?size=5',
      '/desk/loans?tab=ACTIVE&size=1',
      '/desk/loans?tab=OVERDUE&size=1',
    ])
    assert.deepEqual(await tileValues(), VALUES)
    assert.equal(await has('3 khoản chưa trả đủ'), true)
    assert.equal(await evaluate(`document.querySelector('main section.card a').getAttribute('href')`), '/desk/loans')
    assert.deepEqual(pageErrors, [])
  })

  test('dashboard loading: every tile and both lists show a skeleton, no fake numbers', async () => {
    await visit('/admin', 'Lượt mượn gần đây', { role: 'ADMIN', api: dashApi(() => ({ hang: true })) })
    assert.equal(await evaluate(`document.querySelectorAll('main a.card .skeleton').length`), 6)
    assert.equal(await evaluate(`document.querySelectorAll('main section.card .skeleton').length`), 2)
    assert.deepEqual(await tileValues(), ['', '', '', '', '', ''])
    assert.equal(await has('Chưa có lượt mượn nào.'), false)
    assert.equal(await has('khoản chưa trả đủ'), false)
    assert.equal(await evaluate(`document.querySelectorAll('main [role=alert]').length`), 0)
  })

  test('dashboard empty library: zeros, two empty states, overdue tile not red', async () => {
    const none = { titles: counted(0), members: counted(0), active: counted(0), overdue: counted(0), recent: counted(0), popular: [] }
    await dashboard((s) => (s === 'fines' ? { ...summary, outstandingMinor: 0, outstandingCount: 0, collectedThisMonthMinor: 0 } : none[s]))
    assert.deepEqual(await tileValues(), ['0', '0', '0', '0', '0 ₫', '0 ₫'])
    for (const text of ['Chưa có lượt mượn nào.', '30 ngày qua chưa có ai mượn sách.', '0 khoản chưa trả đủ']) assert.equal(await has(text), true, text)
    assert.equal(await evaluate(`document.querySelector('main a[href="/desk/loans?tab=OVERDUE"] span').className.includes('d92d20')`), false)
    assert.deepEqual(pageErrors, [])
  })

  test('dashboard: overdue above zero is red', async () => {
    await dashboard()
    assert.equal(await evaluate(`document.querySelector('main a[href="/desk/loans?tab=OVERDUE"] span').className.includes('d92d20')`), true)
  })

  test('dashboard limits: huge numbers, at most 5 popular books, 375px with long names has no sideways scroll', async () => {
    const long = 'Khôngcókhoảngtrắng'.repeat(10)
    const big = {
      titles: counted(1234567),
      fines: { ...summary, outstandingMinor: 9876543210, outstandingCount: 12345 },
      recent: counted(5, [1, 2, 3, 4, 5].map((i) => ({ ...recentRow(i, long), memberName: long }))),
      popular: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, title: `${long} ${i}`, author: long })),
    }
    await dashboard((s) => big[s], { width: 375 })
    await sleep(400)
    const values = await tileValues()
    assert.equal(values[0], '1.234.567')
    assert.equal(values[4], '9.876.543.210 ₫')
    assert.equal(await has('12.345 khoản chưa trả đủ'), true)
    assert.equal(await evaluate(`document.querySelectorAll('main section.card:last-child li').length`), 5)
    assert.equal(await evaluate('document.documentElement.scrollWidth'), 375)
  })

  test('dashboard chips: overdue is what the server says, returned loans keep their condition', async () => {
    const rows = [
      // past due date but the server (library time zone) does not call it overdue yet
      recentRow(1, 'Sách A', { dueDate: '2020-01-01', overdue: false }),
      recentRow(2, 'Sách B', { overdue: true }),
      recentRow(3, 'Sách C', { status: 'RETURNED', returnCondition: 'LOST' }),
      recentRow(4, 'Sách D', { status: 'RETURNED', returnCondition: 'GOOD' }),
    ]
    await dashboard((s) => (s === 'recent' ? counted(4, rows) : undefined))
    const chips = await evaluate(`[...document.querySelectorAll('main section.card:first-child li')].map(li => li.lastElementChild.textContent.trim())`)
    assert.deepEqual(chips, ['Đang mượn', 'Quá hạn', 'Đã trả · Mất', 'Đã trả'])
  })

  // which tiles turn into a dash and which list card shows the error, per failed source
  const BLANKS = { titles: [0], members: [1], active: [2], overdue: [3], fines: [4, 5], recent: [], popular: [] }
  for (const broken of SOURCES) {
    test(`dashboard error: only "${broken}" fails, the rest of the page is still there`, async () => {
      await dashboard((s) => (s === broken ? { fail: 500 } : undefined))
      assert.deepEqual(await tileValues(), VALUES.map((v, i) => (BLANKS[broken].includes(i) ? '—' : v)))
      const [recent, popular] = await listCards()
      assert.equal(recent.includes('Không thể kết nối máy chủ'), broken === 'recent', recent)
      assert.equal(recent.includes('Sách thử'), broken !== 'recent')
      assert.equal(popular.includes('Không thể kết nối máy chủ'), broken === 'popular', popular)
      assert.equal(popular.includes('Sách số 1'), broken !== 'popular')
      if (broken === 'fines') assert.equal(await has('khoản chưa trả đủ'), false)
      assert.deepEqual(pageErrors, [])
    })
  }

  test('dashboard error: everything fails with a server message, then "Thử lại" recovers a list', async () => {
    let down = true
    await dashboard(() => (down ? { fail: 503, code: 'DOWN', message: 'Máy chủ đang bảo trì.' } : undefined))
    assert.deepEqual(await tileValues(), ['—', '—', '—', '—', '—', '—'])
    assert.equal(await evaluate(`document.querySelectorAll('main [role=alert]').length`), 2)
    assert.equal(await has('Máy chủ đang bảo trì.'), true)
    down = false
    await click('Thử lại', 'main section.card button')
    await see('Sách thử')
    assert.equal(await evaluate(`document.querySelectorAll('main [role=alert]').length`), 1)
    assert.deepEqual(pageErrors, [])
  })

  for (const [href, sent] of [
    ['/admin/books?status=ACTIVE', /^\/admin\/books\?.*status=ACTIVE/],
    ['/admin/users?role=MEMBER', /^\/admin\/users\?.*role=MEMBER/],
    ['/desk/loans?tab=ACTIVE', /^\/desk\/loans\?tab=ACTIVE&page=0/],
    ['/desk/loans?tab=OVERDUE', /^\/desk\/loans\?tab=OVERDUE&page=0/],
    ['/admin/fines?status=PAID', /^\/admin\/fines\?status=PAID/],
  ]) {
    test(`dashboard: tile ${href} opens the filtered page`, async () => {
      await dashboard()
      requests = []
      await evaluate(`document.querySelector('main a.card[href="${href}"]').click()`)
      for (let i = 0; i < 100 && !requests.some((r) => sent.test(r)); i++) await sleep(50)
      assert.ok(requests.some((r) => sent.test(r)), requests.join(' '))
      assert.equal(await evaluate('location.pathname + location.search'), href)
    })
  }

  test('guest on /admin goes to login, no staff data requested', async () => {
    await visit('/admin', 'ở mọi nơi')
    await waitFor(`location.pathname === '/login'`)
    await sleep(300)
    assert.deepEqual(staffRequests(), [])
  })

  const sidebar = () => evaluate(`[...document.querySelectorAll('aside nav a')].map(a => [a.textContent, a.getAttribute('aria-current')])`)
  test('sidebar: "Tổng quan" comes first, active on /admin only', async () => {
    await dashboard()
    let links = await sidebar()
    assert.deepEqual(links[0], ['Tổng quan', 'page'])
    assert.equal(links.filter(([, current]) => current).length, 1)
    assert.equal(await evaluate(`document.querySelector('[aria-label="Breadcrumb"] [aria-current=page]').textContent`), 'Tổng quan')
    await visit('/admin/books', 'Sách', { role: 'ADMIN' })
    await waitFor(`!!document.querySelector('aside nav a[href="/admin/books"][aria-current=page]')`)
    links = await sidebar()
    assert.deepEqual(links[0], ['Tổng quan', null])
    assert.equal(await evaluate(`document.querySelector('[aria-label="Breadcrumb"] a').getAttribute('href')`), '/admin')
  })

  test('sidebar: LIBRARIAN has no "Tổng quan" and keeps /desk as home', async () => {
    await visit('/desk', 'Chưa chọn bạn đọc', { role: 'LIBRARIAN' })
    assert.equal((await sidebar()).some(([label]) => label === 'Tổng quan'), false)
    assert.equal(await evaluate(`document.querySelector('[aria-label="Breadcrumb"] a').getAttribute('href')`), '/desk')
  })

  test('fines page keeps its 3 summary tiles (plain, not links) after StatTile moved out', async () => {
    const api = (path) => (path === '/admin/fines/summary' ? summary : path === '/admin/fines' ? paged([]) : undefined)
    await visit('/admin/fines', 'Đang nợ', { role: 'ADMIN', api })
    const tiles = await evaluate(`[...document.querySelectorAll('main div.card')].filter(c => c.querySelector('p.text-2xl')).map(c => [c.tagName, ...[...c.querySelectorAll('p')].map(p => p.textContent.replace(/\\s/g, ' '))])`)
    assert.deepEqual(tiles, [
      ['DIV', 'Đang nợ', '45.000 ₫', '3 khoản chưa trả đủ'],
      ['DIV', 'Đã thu tháng này', '120.000 ₫', 'Online và tại quầy'],
      ['DIV', 'Đã miễn', '7.000 ₫', '2 khoản'],
    ])
    assert.equal(await evaluate(`document.querySelectorAll('main a.card').length`), 0)
  })

  test('B6: no invented testimonial on the four auth pages', async () => {
    for (const path of ['/login', '/register', '/forgot-password', '/reset-password']) {
      await visit(path, 'ở mọi nơi')
      for (const text of ['Minh Anh', 'Đặt sách', 'Bạn đọc từ']) assert.equal(await has(text), false, `${path} ${text}`)
    }
  })

  test('B7: footer keeps opening hours, no contact or social columns', async () => {
    await open('/')
    const [text, external, columns] = await evaluate(`(f => [f.textContent, f.querySelectorAll('a[href^="http"]').length, f.firstElementChild.children.length])(document.querySelector('footer'))`)
    assert.match(text, /Giờ mở cửa/)
    assert.doesNotMatch(text, /Liên hệ|Theo dõi|028 1234|lienhe@|Đường Sách/)
    assert.equal(external, 0)
    assert.equal(columns, 2)
  })

  for (const [role, path] of [['MEMBER', '/desk'], ['MEMBER', '/desk/loans'], ['MEMBER', '/admin'], ['MEMBER', '/admin/books'], ['MEMBER', '/admin/authors'], ['LIBRARIAN', '/admin'], ['LIBRARIAN', '/admin/books'], ['LIBRARIAN', '/admin/policy']]) {
    test(`B8: ${role} on ${path} gets a title and a way home, no staff data requested`, async () => {
      await visit(path, 'Không có quyền truy cập', { role })
      assert.deepEqual(requests.filter((r) => /^\/(desk|admin)/.test(r)), [])
      await click('Về trang chủ', 'a')
      await waitFor(`location.pathname === '/'`)
    })
  }

  // ---------- /admin/authors ----------
  const authors = [{ id: 1, name: 'Nam Cao', bookCount: 2 }, { id: 2, name: 'Tác giả trống', bookCount: 0 }]

  test('authors: LIBRARIAN gets the page and sidebar link; delete is disabled while books exist', async () => {
    const api = (path) => (path === '/admin/authors' ? paged(authors) : undefined)
    await visit('/admin/authors', 'Nam Cao', { role: 'LIBRARIAN', api })
    assert.equal(await evaluate(`document.querySelector('h1').textContent`), 'Tác giả')
    assert.equal(await evaluate(`!!document.querySelector('a[href="/admin/authors"][aria-current=page]')`), true)
    assert.equal(await evaluate(`document.querySelector('[aria-label="Xóa Nam Cao"]').disabled`), true)
    assert.equal(await evaluate(`document.querySelector('[aria-label="Xóa Tác giả trống"]').disabled`), false)
  })

  test('authors: a taken name keeps the dialog and the text; success closes it and reloads', async () => {
    const posts = []
    const api = (path, method, body) => {
      if (path !== '/admin/authors') return undefined
      if (method !== 'POST') return paged(authors)
      posts.push(body)
      return posts.length === 1 ? { fail: 409, code: 'AUTHOR_NAME_TAKEN', message: 'Tên tác giả đã tồn tại' } : { id: 3, name: 'Nam Cao' }
    }
    await visit('/admin/authors', 'Nam Cao', { role: 'LIBRARIAN', api })
    await click('Thêm tác giả', 'button')
    await waitFor(`!!document.querySelector('[role=dialog] input')`)
    await evaluate(`document.querySelector('[role=dialog] input').focus()`)
    await cdp('Input.insertText', { text: 'Nam Cao' })
    await click('Lưu', '[role=dialog] button')
    await see('Tên tác giả đã tồn tại')
    assert.equal(await evaluate(`document.querySelector('[role=dialog] input').value`), 'Nam Cao')
    const reads = () => requests.filter((r) => r === '/admin/authors').length
    const before = reads() // the two POSTs share the path, so one more comes from the second save
    await click('Lưu', '[role=dialog] button')
    await dialogGone()
    for (let i = 0; i < 40 && reads() < before + 2; i++) await sleep(50)
    assert.equal(reads(), before + 2)
    assert.deepEqual(posts, ['{"name":"Nam Cao"}', '{"name":"Nam Cao"}'])
  })

  // a small stateful author API: list with q/page/size, writes recorded; fail[method] makes that write fail
  function authorServer(names, { size = 20, fail = {} } = {}) {
    const server = { rows: names.map(([name, bookCount = 0], i) => ({ id: i + 1, name, bookCount })), writes: [], fail }
    server.api = (path, method, body, query) => {
      if (!path.startsWith('/admin/authors')) return undefined
      if (method === 'GET') {
        const found = server.rows.filter((r) => r.name.includes(query.get('q') ?? ''))
        // like Spring's Pageable: a page that is not a whole number, or is negative, means 0
        const raw = query.get('page') ?? ''
        const page = /^[+-]?\d+$/.test(raw) ? Math.max(0, Number(raw)) : 0
        return { content: found.slice(page * size, page * size + size), page, size, totalElements: found.length, totalPages: Math.ceil(found.length / size) }
      }
      server.writes.push([method, path, body])
      if (server.fail[method]) return server.fail[method]
      const id = Number(path.split('/')[3])
      if (method === 'DELETE') server.rows = server.rows.filter((r) => r.id !== id)
      if (method === 'PUT') server.rows = server.rows.map((r) => (r.id === id ? { ...r, ...JSON.parse(body) } : r))
      return {}
    }
    return server
  }
  const openAuthors = (server, { path = '/admin/authors', ready = 'Nam Cao', ...data } = {}) =>
    visit(path, ready, { role: 'LIBRARIAN', api: server.api, ...data })
  const press = async (label) => {
    const button = `document.querySelector('[aria-label="${label}"]')`
    await waitFor(`!!${button}`, label)
    await evaluate(`${button}.click()`)
  }
  const typeInto = async (selector, text) => {
    await waitFor(`!!document.querySelector('${selector}')`)
    await evaluate(`(i => { i.focus(); i.select() })(document.querySelector('${selector}'))`)
    if (text) await cdp('Input.insertText', { text })
    else for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
  }
  const DIALOG_INPUT = '[role=dialog] input'
  const SEARCH = 'input[placeholder="Tìm theo tên tác giả"]'
  const submitSearch = () => evaluate(`document.querySelector('${SEARCH}').form.requestSubmit()`)
  const tableNames = () => evaluate(`[...document.querySelectorAll('main tbody tr td:first-child')].map(e => e.textContent)`)
  const saveDisabled = () => evaluate(`${find('Lưu', '[role=dialog] button')}.disabled`)
  const listReads = () => requests.filter((r) => /^\/admin\/authors(\?|$)/.test(r))

  test('authors: ADMIN opens the page with the sidebar link', async () => {
    await openAuthors(authorServer([['Nam Cao', 2]]), { role: 'ADMIN' })
    assert.equal(await evaluate(`document.querySelector('h1').textContent`), 'Tác giả')
    assert.equal(await evaluate(`!!document.querySelector('a[href="/admin/authors"][aria-current=page]')`), true)
    assert.deepEqual(await tableNames(), ['Nam Cao'])
  })

  test('authors: guest is sent to login and no author data is requested', async () => {
    await visit('/admin/authors', 'ở mọi nơi', {})
    assert.equal(await evaluate('location.pathname'), '/login')
    assert.deepEqual(requests.filter((r) => r.startsWith('/admin')), [])
  })

  test('authors: rename is prefilled, warns about books, sends PUT and reloads', async () => {
    const server = authorServer([['Nam Cao', 2]])
    await openAuthors(server)
    await press('Sửa Nam Cao')
    await see('Tên trên 2 sách của tác giả này sẽ đổi theo.')
    assert.equal(await evaluate(`document.querySelector('${DIALOG_INPUT}').value`), 'Nam Cao')
    await typeInto(DIALOG_INPUT, 'Nam Cao (mới)')
    await evaluate(`document.querySelector('${DIALOG_INPUT}').form.requestSubmit()`) // what Enter does
    await dialogGone()
    await see('Đã cập nhật tác giả.')
    await see('Nam Cao (mới)')
    assert.deepEqual(server.writes, [['PUT', '/admin/authors/1', '{"name":"Nam Cao (mới)"}']])
  })

  test('authors boundary: blank name cannot be saved; input stops at 255 characters; cancel sends nothing', async () => {
    const server = authorServer([['Nam Cao', 0]])
    await openAuthors(server)
    await click('Thêm tác giả', 'button')
    await waitFor(`!!document.querySelector('${DIALOG_INPUT}')`)
    assert.equal(await saveDisabled(), true, 'empty')
    assert.equal(await has('sẽ đổi theo'), false)
    await typeInto(DIALOG_INPUT, '    ')
    assert.equal(await saveDisabled(), true, 'spaces only')
    await evaluate(`document.querySelector('${DIALOG_INPUT}').form.requestSubmit()`)
    await typeInto(DIALOG_INPUT, 'a'.repeat(300))
    assert.equal(await evaluate(`document.querySelector('${DIALOG_INPUT}').value.length`), 255)
    await click('Hủy', '[role=dialog] button')
    await dialogGone()
    assert.deepEqual(server.writes, [])
  })

  for (const [title, reply, message] of [
    ['a field error from the backend', { fail: 400, code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', errors: [{ field: 'name', message: 'Tên tác giả tối đa 255 ký tự' }] }, 'Tên tác giả tối đa 255 ký tự'],
    ['404 for an author removed elsewhere', { fail: 404, code: 'RESOURCE_NOT_FOUND', message: 'Không tìm thấy dữ liệu' }, 'Không tìm thấy dữ liệu'],
    ['500 without an error body code', { fail: 500 }, 'Không thể kết nối máy chủ'],
  ]) {
    test(`authors error: rename gets ${title}: shown in the dialog, text kept`, async () => {
      await openAuthors(authorServer([['Nam Cao', 0]], { fail: { PUT: reply } }))
      await press('Sửa Nam Cao')
      await typeInto(DIALOG_INPUT, 'Tên khác')
      await click('Lưu', '[role=dialog] button')
      await see(message)
      assert.equal(await evaluate(`document.querySelector('${DIALOG_INPUT}').value`), 'Tên khác')
      assert.equal(await saveDisabled(), false)
    })
  }

  test('authors: delete asks first, cancel sends nothing, confirm sends DELETE and reloads', async () => {
    const server = authorServer([['Nam Cao', 0], ['Tô Hoài', 0]])
    await openAuthors(server)
    await press('Xóa Tô Hoài')
    await see('Xóa tác giả Tô Hoài?')
    await click('Hủy', '[role=dialog] button')
    await dialogGone()
    assert.deepEqual(server.writes, [])
    await press('Xóa Tô Hoài')
    await click('Xóa', '[role=dialog] button')
    await dialogGone()
    await see('Đã xóa tác giả Tô Hoài.')
    await waitFor(`document.querySelectorAll('main tbody tr').length === 1`)
    assert.deepEqual(server.writes, [['DELETE', '/admin/authors/2', '']])
  })

  test('authors error: AUTHOR_IN_USE stays in the delete dialog and the row stays', async () => {
    const server = authorServer([['Nam Cao', 0]], { fail: { DELETE: { fail: 409, code: 'AUTHOR_IN_USE', message: 'Tác giả đang có sách, chưa thể xóa' } } })
    await openAuthors(server)
    await press('Xóa Nam Cao')
    await click('Xóa', '[role=dialog] button')
    await waitFor(`document.querySelector('[role=dialog] [role=alert]')?.textContent.includes('Tác giả đang có sách, chưa thể xóa')`)
    assert.deepEqual(await tableNames(), ['Nam Cao'])
    await click('Hủy', '[role=dialog] button')
    await dialogGone()
    assert.equal(await has('Đã xóa'), false)
  })

  test('authors: search and paging live in the URL; a new search returns to page 1', async () => {
    const server = authorServer([['Nam Cao'], ['Tô Hoài'], ['Nam Ông'], ['100%_thật'], ['Xuân Diệu']], { size: 2 })
    await openAuthors(server)
    await click('2', 'main .MuiPagination-root button')
    await see('Nam Ông')
    assert.equal(await evaluate('location.search'), '?page=1')
    assert.deepEqual(await tableNames(), ['Nam Ông', '100%_thật'])
    await typeInto(SEARCH, '  Nam  ')
    await submitSearch()
    await waitFor(`location.search === '?q=Nam'`)
    await waitFor(`document.querySelector('main tbody td').textContent === 'Nam Cao'`)
    assert.deepEqual(await tableNames(), ['Nam Cao', 'Nam Ông'])
    assert.equal(await evaluate(`!!document.querySelector('main .MuiPagination-root')`), false, 'one page: no pagination')
    await typeInto(SEARCH, '%_')
    await submitSearch()
    await see('100%_thật')
    assert.equal(new URL(listReads().at(-1), 'http://x').searchParams.get('q'), '%_')
    await typeInto(SEARCH, 'không có ai')
    await submitSearch()
    await see('Không tìm thấy tác giả.')
    await typeInto(SEARCH, '')
    await submitSearch()
    await see('Tô Hoài')
    assert.equal(await evaluate('location.search'), '')
  })

  test('authors: opening a URL with q and page fills the box and asks for that page', async () => {
    const server = authorServer([['Nam Cao'], ['Nam Ông'], ['Nam Xương']], { size: 2 })
    await openAuthors(server, { path: '/admin/authors?q=Nam&page=1', ready: 'Nam Xương' })
    assert.equal(await evaluate(`document.querySelector('${SEARCH}').value`), 'Nam')
    assert.equal(listReads()[0], '/admin/authors?q=Nam&page=1')
  })

  test('authors boundary: deleting the only row of a later page goes back one page', async () => {
    const server = authorServer([['Nam Cao'], ['Tô Hoài'], ['Xuân Diệu']], { size: 2 })
    await openAuthors(server, { path: '/admin/authors?page=1', ready: 'Xuân Diệu' })
    await press('Xóa Xuân Diệu')
    await click('Xóa', '[role=dialog] button')
    await dialogGone()
    await see('Nam Cao')
    assert.deepEqual(await tableNames(), ['Nam Cao', 'Tô Hoài'])
    assert.equal(await evaluate(`new URLSearchParams(location.search).get('page') ?? '0'`), '0')
    assert.equal(await has('Chưa có tác giả nào.'), false)
  })

  test('authors boundary: a rename that empties a later page of a search goes back one page', async () => {
    const server = authorServer([['Nam Cao'], ['Nam Ông'], ['Nam Xương']], { size: 2 })
    await openAuthors(server, { path: '/admin/authors?q=Nam&page=1', ready: 'Nam Xương' })
    await press('Sửa Nam Xương')
    await typeInto(DIALOG_INPUT, 'Tô Hoài')
    await click('Lưu', '[role=dialog] button')
    await see('Nam Ông')
    assert.deepEqual(await tableNames(), ['Nam Cao', 'Nam Ông'])
    assert.equal(await evaluate('location.search'), '?q=Nam&page=0')
  })

  test('authors boundary: deleting the last author of the only page shows the empty state', async () => {
    await openAuthors(authorServer([['Nam Cao']]))
    await press('Xóa Nam Cao')
    await click('Xóa', '[role=dialog] button')
    await see('Chưa có tác giả nào.')
  })

  // the list reads settle: nothing more is requested after a quiet period
  const settledReads = async () => {
    await sleep(600)
    return listReads()
  }

  test('authors boundary: a rename that still matches the search stays on the later page', async () => {
    const server = authorServer([['Nam Cao'], ['Nam Ông'], ['Nam Xương']], { size: 2 })
    await openAuthors(server, { path: '/admin/authors?q=Nam&page=1', ready: 'Nam Xương' })
    await press('Sửa Nam Xương')
    await typeInto(DIALOG_INPUT, 'Nam Xuân')
    await click('Lưu', '[role=dialog] button')
    await dialogGone()
    await see('Nam Xuân')
    assert.deepEqual(await settledReads(), ['/admin/authors?q=Nam&page=1', '/admin/authors?q=Nam&page=1'])
    assert.equal(await evaluate('location.search'), '?q=Nam&page=1')
    assert.deepEqual(await tableNames(), ['Nam Xuân'])
  })

  test('authors boundary: ?page past the end goes straight to the last page with data', async () => {
    const server = authorServer([['Nam Cao'], ['Tô Hoài'], ['Xuân Diệu']], { size: 2 })
    await openAuthors(server, { path: '/admin/authors?page=5', ready: 'Xuân Diệu' })
    assert.deepEqual(await settledReads(), [5, 1].map((p) => `/admin/authors?page=${p}`))
    assert.equal(await evaluate('location.search'), '?page=1')
  })

  for (const [title, path, message, expected] of [
    ['a search with no result', '/admin/authors?q=zzz&page=3', 'Không tìm thấy tác giả.', [3, 0].map((p) => `/admin/authors?q=zzz&page=${p}`)],
    ['no authors at all', '/admin/authors?page=3', 'Chưa có tác giả nào.', [3, 0].map((p) => `/admin/authors?page=${p}`)],
  ]) {
    test(`authors boundary: ?page past the end with ${title} stops at page 0`, async () => {
      await openAuthors(authorServer([]), { path, ready: message })
      await waitFor(`new URLSearchParams(location.search).get('page') === '0'`)
      assert.deepEqual(await settledReads(), expected)
      await see(message)
    })
  }

  test('authors boundary: a slow previous page is requested once, no second step back meanwhile', async () => {
    const server = authorServer([['Nam Cao'], ['Tô Hoài'], ['Nam Ông'], ['Hồ Anh'], ['Xuân Diệu']], { size: 2 })
    const api = (path, method, body, query) => (method === 'GET' && query.get('page') === '1' ? { hang: true } : server.api(path, method, body, query))
    await visit('/admin/authors?page=2', 'Xuân Diệu', { role: 'LIBRARIAN', api })
    await press('Xóa Xuân Diệu')
    await click('Xóa', '[role=dialog] button')
    await dialogGone()
    await waitFor(`location.search === '?page=1'`)
    assert.deepEqual(await settledReads(), ['/admin/authors?page=2', '/admin/authors?page=2', '/admin/authors?page=1'])
    assert.equal(await evaluate('location.search'), '?page=1')
    assert.equal(await has('Chưa có tác giả nào.'), false)
  })

  test('authors boundary: ?page=01 past the end is read as a number and steps back', async () => {
    const server = authorServer([['Nam Cao']])
    await openAuthors(server, { path: '/admin/authors?page=01' })
    assert.deepEqual(await settledReads(), ['/admin/authors?page=01', '/admin/authors?page=0'])
    assert.equal(await evaluate('location.search'), '?page=0')
  })

  for (const value of ['abc', '-1', '1.5']) {
    for (const [title, names, ready] of [['with authors', [['Nam Cao'], ['Tô Hoài'], ['Xuân Diệu']], 'Nam Cao'], ['without authors', [], 'Chưa có tác giả nào.']]) {
      test(`authors boundary: ?page=${value} ${title} is read once as page 0, no loop, no crash`, async () => {
        await openAuthors(authorServer(names, { size: 2 }), { path: `/admin/authors?page=${value}`, ready })
        assert.deepEqual(await settledReads(), [`/admin/authors?page=${value}`])
        assert.equal(await evaluate('location.search'), `?page=${value}`)
        assert.deepEqual(await tableNames(), names.slice(0, 2).map(([name]) => name))
        await see(ready)
        assert.deepEqual(pageErrors, [])
      })
    }
  }

  test('authors: loading skeleton while the list is pending', async () => {
    await visit('/admin/authors', 'Thêm tác giả', { role: 'LIBRARIAN', api: (path) => (path === '/admin/authors' ? { hang: true } : undefined) })
    await waitFor(`!!document.querySelector('main .skeleton')`)
    assert.equal(await has('Chưa có tác giả nào.'), false)
  })

  test('authors error: list fails, retry loads it', async () => {
    const server = authorServer([['Nam Cao']])
    let down = true
    const api = (...args) => (down && args[0] === '/admin/authors' ? { fail: 500, code: 'INTERNAL_ERROR', message: 'Máy chủ đang lỗi' } : server.api(...args))
    await visit('/admin/authors', 'Máy chủ đang lỗi', { role: 'LIBRARIAN', api })
    down = false
    await click('Thử lại', 'button')
    await see('Nam Cao')
    assert.equal(await has('Máy chủ đang lỗi'), false)
  })

  test('authors boundary: a 255 character name without spaces does not widen a phone screen', async () => {
    await openAuthors(authorServer([['Nam Cao'], ['x'.repeat(255)]]), { width: 360 })
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true)
  })

  // the text a reader sees must be the Vietnamese page, never React Router's or the exception itself
  async function assertErrorPage() {
    const text = await evaluate('document.body.innerText')
    assert.doesNotMatch(text, /Unexpected Application Error|TypeError|ReferenceError|is not a function|Cannot read|dynamically imported|\bat \S+:\d+/)
    assert.equal(await evaluate(`!!${find('Tải lại trang', 'button')} && !!document.querySelector('[role=alert] a[href="/"]')`), true)
  }

  test('B2: a page that throws keeps the header, and navigating away recovers', async () => {
    const api = (path) => (path === '/me/fines' ? { unpaidTotalMinor: 0 } : undefined)
    await visit('/me/fines', 'Đã có lỗi xảy ra', { role: 'MEMBER', api })
    await assertErrorPage()
    assert.equal(await evaluate(`!!document.querySelector('header')`), true)
    await evaluate(`document.querySelector('header nav a[href="/books"]').click()`)
    await waitFor(`location.pathname === '/books' && !document.body.innerText.includes('Đã có lỗi xảy ra')`)
  })

  for (const [role, path] of [['MEMBER', '/'], ['ADMIN', '/admin/books']]) {
    test(`B2: the layout itself throws on ${path}: Vietnamese error page`, async () => {
      // a number as the name crashes Avatar, which both layouts render
      await visit(path, 'Đã có lỗi xảy ra', { role, name: 5 })
      await assertErrorPage()
    })
  }

  for (const [chunk, role, path, layout] of [['ProfilePage', 'MEMBER', '/me', 'header'], ['AdminBooksPage', 'ADMIN', '/admin/books', 'aside']]) {
    test(`B2: lazy chunk of ${chunk} missing: error page inside the layout, reload recovers`, async () => {
      await visit(path, 'Đã có lỗi xảy ra', { role, brokenChunk: chunk })
      await assertErrorPage()
      assert.equal(await evaluate(`!!document.querySelector('${layout}')`), true)
      scenario.brokenChunk = null
      await click('Tải lại trang', 'button')
      await waitFor(`!!document.querySelector('h1') && !document.body.innerText.includes('Đã có lỗi xảy ra')`, 'recovered')
    })
  }

  // ---------- "KHK Library" branding ----------
  const brandIn = (scope) => evaluate(`[...document.querySelectorAll('${scope} a[href="/"]')]
    .filter(a => a.textContent.trim() === 'KHK Library' && a.checkVisibility())
    .map(a => { const r = a.getBoundingClientRect(); const s = a.querySelector('svg'); const i = s.getBoundingClientRect()
      return { left: r.left, right: r.right, height: r.height, paths: s.querySelectorAll('path').length, hidden: s.getAttribute('aria-hidden'), icon: [i.width, i.height] } })`)
  const assertBrand = async (scope) => {
    const found = await brandIn(scope)
    assert.equal(found.length, 1, `${scope}: ${found.length} brand links`)
    assert.deepEqual([found[0].paths, found[0].hidden, found[0].icon], [3, 'true', [18, 18]], scope)
    return found[0]
  }

  test('brand: tab title, navbar, footer and copyright say KHK Library', async () => {
    await open('/')
    assert.equal(await evaluate('document.title'), 'KHK Library')
    await assertBrand('header')
    await assertBrand('footer')
    assert.match(await evaluate(`document.querySelector('footer p').textContent`), /^© \d{4} KHK Library\./)
    await shot('brand-home-light')
    await evaluate(`document.querySelector('footer').scrollIntoView({ behavior: 'instant' })`)
    await shot('brand-footer')
  })

  test('brand: dark mode, name keeps the text colour and the tile keeps its gradient', async () => {
    await open('/', { dark: true })
    const [same, gradient, icon] = await evaluate(`(a => [getComputedStyle(a).color === getComputedStyle(document.body).color, getComputedStyle(a.firstElementChild).backgroundImage, getComputedStyle(a.querySelector('svg')).color])(document.querySelector('header a[href="/"]'))`)
    assert.equal(same, true)
    assert.match(gradient, /linear-gradient/)
    assert.equal(icon, 'rgb(255, 255, 255)')
    await shot('brand-home-dark')
  })

  test('brand: auth pages, desktop panel and mobile header', async () => {
    for (const [width, ready, scope] of [[1366, 'ở mọi nơi', 'aside'], [375, 'Đăng nhập', 'body']]) {
      await visit('/login', ready, { width })
      await assertBrand(scope)
      await shot(`brand-login-${width}`)
    }
  })

  test('brand: phone menu drawer', async () => {
    await open('/', { width: 360, touch: true })
    await evaluate(`document.querySelector('[aria-label="Mở menu"]').click()`)
    await waitFor(`!!document.querySelector('.MuiDrawer-paper a[href="/"]')`)
    await sleep(400)
    await assertBrand('.MuiDrawer-paper')
    await shot('brand-drawer-360')
  })

  test('brand: admin sidebar expanded and collapsed (name hidden)', async () => {
    const forget = () => evaluate(`localStorage.removeItem('admin-sidebar-collapsed')`)
    await visit('/admin/books', 'KHK Library', { role: 'ADMIN' })
    try {
      assert.equal(await evaluate(`(e => e.scrollWidth <= e.clientWidth)([...document.querySelectorAll('aside span')].find(s => s.textContent === 'KHK Library'))`), true, 'name truncated')
      await shot('brand-admin')
      await evaluate(`document.querySelector('aside button[aria-label="Thu gọn thanh bên"]').click()`)
      await sleep(400)
      assert.equal(await evaluate(`document.querySelector('aside').innerText.includes('KHK Library')`), false)
      await shot('brand-admin-collapsed')
    } finally {
      await forget()
    }
  })

  for (const role of [null, 'MEMBER', 'ADMIN']) {
    test(`brand edge ${role ?? 'guest'}: 320-1100px the longer name stays on one line, nothing overlaps it`, async () => {
      for (const width of [360, 768, 1024, 1100, 320]) {
        await open('/', { width, role, name: 'Nguyễn Thị Hoàng Phương Thảo '.repeat(3) })
        await evaluate('window.scrollTo(0, 700)')
        await sleep(500)
        const own = await assertBrand('header')
        assert.ok(own.height <= 37 && own.left >= 0 && own.right <= width, `${width}px: ${JSON.stringify(own)}`)
        if (width === 320 || width === 1024) await shot(`brand-header-${role ?? 'guest'}-${width}`)
        for (const box of (await headerBoxes()).filter((b) => b.name !== 'KHK Library')) {
          assert.ok(box.left >= own.right - 0.5 || box.right <= own.left + 0.5, `${width}px: ${box.name} overlaps the brand`)
          assert.ok(box.right <= width + 0.5, `${width}px: ${box.name} pushed off screen (right edge ${box.right})`)
        }
      }
    })
  }

  test('brand: favicon loads as an image, readable at 16px (gradient background, white mark)', async () => {
    await open('/')
    const res = await evaluate(`(async () => {
      const img = new Image(); img.src = '/favicon.svg'; await img.decode()
      const draw = (size) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.drawImage(img, 0, 0, size, size); return { c, d: x.getImageData(0, 0, size, size).data } }
      const { c, d } = draw(16)
      let white = 0
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200 && d[i + 3] > 200) white++
      return { white, edge: [...d.slice((8 * 16 + 1) * 4, (8 * 16 + 1) * 4 + 4)], png: [c.toDataURL(), draw(128).c.toDataURL()] }
    })()`)
    assert.ok(res.white >= 10, `white pixels at 16px: ${res.white}`)
    assert.equal(res.edge[3], 255)
    assert.ok(res.edge[2] > 200 && res.edge[0] < 180, `background ${res.edge}`)
    if (process.env.SHOTS) res.png.forEach((url, i) => writeFileSync(join(process.env.SHOTS, `favicon-${i ? 128 : 16}.png`), url.split(',')[1], 'base64'))
  })

  test('brand error: still shown when the catalog calls fail (home and login)', async () => {
    await open('/', { fail: ['/books', '/books/popular', '/genres/tree'] })
    await assertBrand('header')
    await visit('/login', 'ở mọi nơi', { fail: ['/books'] })
    await assertBrand('aside')
  })

  test('brand error: a page that throws keeps the branded header', async () => {
    const api = (path) => (path === '/me/fines' ? { unpaidTotalMinor: 0 } : undefined)
    await visit('/me/fines', 'Đã có lỗi xảy ra', { role: 'MEMBER', api })
    await assertBrand('header')
  })

  // ---------- narrow phones: header tightened below 390px ----------
  const nameSize = (scope) => evaluate(`[...document.querySelectorAll('${scope} a[href="/"] span')].filter(e => e.textContent === 'KHK Library' && e.checkVisibility()).map(e => getComputedStyle(e).fontSize)`)

  for (const role of [null, 'MEMBER', 'LIBRARIAN', 'ADMIN']) {
    test(`narrow ${role ?? 'guest'}: 320-430px "Mở menu" and every header control keep their size and stay on screen`, async () => {
      for (const width of [320, 344, 360, 375, 389, 390, 412, 430]) {
        await open('/', { width, role, touch: true })
        await evaluate('window.scrollTo(0, 700)')
        await sleep(500)
        const boxes = await headerBoxes()
        const menu = boxes.find((b) => b.name === 'Mở menu')
        console.log(`menu ${role ?? 'guest'} ${width}px: ${menu.width}`)
        assert.ok(menu.width >= 30 && menu.height >= 39.5, `${width}px: menu ${menu.width}x${menu.height}`)
        boxes.forEach((box, i) => {
          assert.ok(box.left >= -0.5 && box.right <= width + 0.5, `${width}px: ${box.name} off screen ${box.left}..${box.right}`)
          assert.ok(box.width >= 30, `${width}px: ${box.name} squeezed to ${box.width}`)
          for (const other of boxes.slice(i + 1))
            assert.ok(box.right <= other.left + 0.5 || other.right <= box.left + 0.5, `${width}px: ${box.name} overlaps ${other.name}`)
        })
        assert.deepEqual(await nameSize('header'), [width < 390 ? '15px' : '17px'], `${width}px`)
        if (width === 320 || width === 389) await shot(`narrow-${role ?? 'guest'}-${width}`)
      }
    })
  }

  test('narrow: shared Brand in phone menu and auth pages (footer hidden) fits at 320-389px', async () => {
    const fits = async (scope, width) => {
      assert.deepEqual(await nameSize(scope), ['15px'], `${scope} ${width}px`)
      const own = await assertBrand(scope)
      assert.ok(own.left >= 0 && own.right <= width && own.height <= 37, `${scope} ${width}px: ${JSON.stringify(own)}`)
      return own
    }
    for (const width of [320, 389]) {
      await open('/', { width, touch: true })
      assert.equal(await evaluate(`document.querySelector('footer').checkVisibility()`), false, 'footer is desktop/tablet only')
      await evaluate(`document.querySelector('[aria-label="Mở menu"]').click()`)
      await waitFor(`!!document.querySelector('.MuiDrawer-paper a[href="/"]')`)
      await sleep(400)
      const own = await fits('.MuiDrawer-paper', width)
      const close = await evaluate(`document.querySelector('[aria-label="Đóng menu"]').getBoundingClientRect().toJSON()`)
      assert.ok(close.width >= 39.5 && close.left >= own.right, `${width}px: close button ${close.left} ${close.width}`)
      await shot(`narrow-drawer-${width}`)
      for (const path of ['/login', '/register', '/forgot-password']) {
        await visit(path, 'KHK Library', { width })
        await fits('header', width)
      }
      await shot(`narrow-auth-${width}`)
    }
  })
})
