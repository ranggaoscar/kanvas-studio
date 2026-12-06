import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { cariBrowser, envMinimal } from '../server/render.js'

test('plugin.js embeds verbatim synced server/tokens.js module (Hermes single-file invariant)', () => {
  const pluginSrc = readFileSync(fileURLToPath(new URL('../desktop/plugin.js', import.meta.url)), 'utf8')
  const tokenSrc = readFileSync(fileURLToPath(new URL('../server/tokens.js', import.meta.url)), 'utf8')
  const expected = tokenSrc.replace(/^export /gm, '').trim().replace(/\r\n/g, '\n')
  const match = pluginSrc.match(/\/\* <tokens>[\s\S]*?\*\/\r?\n([\s\S]*?)\r?\n\/\* <\/tokens> \*\//)
  assert.ok(match, 'desktop/plugin.js is missing /* <tokens> */ synced block')
  assert.equal(match[1].trim().replace(/\r\n/g, '\n'), expected)
})

test('Infinite Canvas v1 UI: Marquee selection, Shift+A Auto-Layout, Live Tokens Panel, Native Chart SVG & PostMessage Bridge', { skip: !cariBrowser(), timeout: 60000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kanvas-ui-v1-'))
  try {
    await build({
      entryPoints: [fileURLToPath(new URL('./fixtures/phase7-canvas-ui.js', import.meta.url))],
      outfile: join(dir, 'editor.js'), bundle: true, format: 'iife',
      alias: { '@hermes/plugin-sdk': fileURLToPath(new URL('../app/host.js', import.meta.url)) },
      define: { 'process.env.NODE_ENV': '"production"' }
    })
    const html = join(dir, 'editor.html')
    writeFileSync(html, '<!doctype html><meta charset="utf-8"><style>html,body,#app{margin:0;width:1280px;height:800px}</style><div id="app"></div><pre id="result">pending</pre><script src="editor.js"></script>')
    const out = execFileSync(cariBrowser(), [
      '--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,800', '--virtual-time-budget=12000',
      '--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND', '--user-data-dir=' + join(dir, 'profile'),
      '--dump-dom', pathToFileURL(html).href
    ], { encoding: 'utf8', windowsHide: true, env: envMinimal(), timeout: 50000, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })
    const res = out.match(/<pre id="result">([\s\S]*?)<\/pre>/)?.[1]
    assert.equal(res, 'PASS')
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
})
