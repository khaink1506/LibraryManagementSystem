// The "paste a link" box of CoverDropzone. Server-rendered with the installed Vite. Run: node --test test/*.test.mjs
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let vite
let CoverDropzone

before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  })
  CoverDropzone = (await vite.ssrLoadModule('/src/features/admin/components/CoverDropzone.jsx')).default
})
after(() => vite.close())

const linkBoxValue = (value) => {
  const html = renderToStaticMarkup(createElement(CoverDropzone, { value, title: 'T', onChange() {} }))
  const input = html.match(/<input[^>]*placeholder="https:\/\/\.\.\."[^>]*>/)
  assert.ok(input, 'link box not found')
  return input[0].match(/ value="([^"]*)"/)?.[1] ?? ''
}

test('internal cover paths are not shown in the link box', () => {
  assert.equal(linkBoxValue('/seed-covers/9780743273565.jpg'), '')
  assert.equal(linkBoxValue('/api/covers/0123456789abcdef0123456789abcdef.png'), '')
  assert.equal(linkBoxValue(''), '')
})

test('pasted links and half-typed text stay in the link box', () => {
  assert.equal(linkBoxValue('https://example.com/seed-covers/a.jpg'), 'https://example.com/seed-covers/a.jpg')
  assert.equal(linkBoxValue('/seed'), '/seed')
})
