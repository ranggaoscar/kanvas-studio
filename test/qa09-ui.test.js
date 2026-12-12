import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { cariBrowser, envMinimal } from '../server/render.js'
import {buildPresentationDoc} from '../server/presentation.js'

test('Photo contrast, real line overlaps, concept paging and copying the entire selected proposal', { skip: !cariBrowser(), timeout: 60000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kanvas-qa09-'))
  try {
    await build({
      entryPoints: [fileURLToPath(new URL('./fixtures/qa09.js', import.meta.url))],
      outfile: join(dir, 'editor.js'), bundle: true, format: 'iife',
      alias: { '@hermes/plugin-sdk': fileURLToPath(new URL('../app/host.js', import.meta.url)) },
      define: { 'process.env.NODE_ENV': '"production"' }
    })
    const html = join(dir, 'editor.html')
    const {doc}=buildPresentationDoc({judul:'Ruang Reka',slides:[
      {type:'cover',heading:'Ruang Reka',body:'Satu ruang, tiga arah.',imageAspect:1.5,imageSrc:'gambar/contoh.png'},
      {type:'closing',heading:'Jadwalkan pertemuan'}
    ]})
    writeFileSync(html, '<!doctype html><meta charset="utf-8"><style>html,body,#app{margin:0;width:1280px;height:800px}</style><div id="app"></div><pre id="result">pending</pre><script>window.coverSeed='+JSON.stringify(doc)+'</script><script src="editor.js"></script>')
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
