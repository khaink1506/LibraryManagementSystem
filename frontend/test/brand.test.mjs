// "KHK Library" branding and LogoMark. Server-rendered with the installed Vite. Run: node --test test/*.test.mjs
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
let vite, LogoMark, Brand, MemoryRouter

before(async () => {
  vite = await createServer({ root: ROOT, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
  LogoMark = (await vite.ssrLoadModule('/src/components/layout/LogoMark.jsx')).default
  Brand = (await vite.ssrLoadModule('/src/components/layout/Brand.jsx')).default
  MemoryRouter = (await import('react-router')).MemoryRouter
})
after(() => vite.close())

const brand = (props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Brand, props)))
const paths = (svg) => [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1])

test('Brand: name next to a decorative logo, name is the accessible label', () => {
  const html = brand()
  assert.match(html, />KHK Library<\/span>/)
  assert.match(html, /<svg[^>]*aria-hidden="true"/)
  assert.doesNotMatch(html, /aria-label/)
})

test('Brand compact (icon only) still has an accessible name', () => {
  const html = brand({ compact: true })
  assert.doesNotMatch(html, />KHK Library</)
  assert.match(html, /aria-label="KHK Library"/)
})

test('LogoMark: default 18px, custom size and class, drawn in currentColor', () => {
  const plain = renderToStaticMarkup(createElement(LogoMark))
  assert.match(plain, /width="18" height="18"/)
  assert.match(plain, /stroke="currentColor"/)
  const big = renderToStaticMarkup(createElement(LogoMark, { size: 40, className: 'x' }))
  assert.match(big, /width="40" height="40"/)
  assert.match(big, /class="x"/)
})

test('favicon is the same mark as LogoMark, self-contained, no leftover Vite logo', () => {
  const favicon = read('public/favicon.svg')
  assert.deepEqual(paths(favicon), paths(renderToStaticMarkup(createElement(LogoMark))))
  assert.doesNotMatch(favicon, /<filter|<mask|#863bff|href=/)
  assert.match(favicon, /#6366f1[\s\S]*#8b5cf6/)
  assert.match(read('index.html'), /<link rel="icon"[^>]*href="\/favicon\.svg"/)
})

test('no old brand name or Vite-era title left in the frontend sources', () => {
  const files = readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => `src/${f}`)
  for (const file of [...files, 'index.html']) assert.doesNotMatch(read(file), />\s*Thư viện\s*[<.]|© \{YEAR\} Thư viện/, file)
  assert.match(read('index.html'), /<title>KHK Library<\/title>/)
})
