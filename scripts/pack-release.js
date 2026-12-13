// Run via npm run release:check. Exercise the exact archive that will be distributed.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
assert.equal(name, 'kanvas-studio')
// npm 12 forwards the parent's allowScripts setting, which is invalid for a different project.
const npmEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_config_allow_scripts$/i.test(k)))
const npm = (...args) => execFileSync(process.execPath,
  [process.env.npm_execpath, ...args, '--offline', '--ignore-scripts'], { encoding: 'utf8', env: npmEnv })
const dest = resolve('_uji/release')
mkdirSync(dest, { recursive: true })
const result = JSON.parse(npm('pack', '--json', '--pack-destination', dest))
// npm returns either an array or an object keyed by package name.
const pkg = Array.isArray(result) ? result[0] : result[name]
assert.equal(pkg.filename, name + '-' + version + '.tgz')
const archive = join(dest, pkg.filename)
assert.equal('sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64'), pkg.integrity)
const allowed = [
  /^(LICENSE|README\.md|package\.json|plugin\.json|mcp\.json|install\.(sh|ps1))$/,
  /^(bin\/kanvas|desktop\/plugin|server\/[\w-]+)\.js$/,
  /^app\/(index\.html|render\.html|dist\/(build\.txt|ikon\.json|kanvas\.js|logo\.svg|template\.json))$/,
  /^(docs\/[\w-]+\.md|templates\/[\w-]+\.kanvas\.json)$/,
  /^skills\/kanvas-studio\/(SKILL\.md|kanvas_cek\.py|references\/[\w-]+\.md)$/
]
const files = new Set(pkg.files.map(f => f.path))
for (const path of files) assert.ok(allowed.some(rule => rule.test(path)), 'Unexpected npm file: ' + path)
for (const path of ['app/index.html', 'app/render.html', 'app/dist/kanvas.js', 'app/dist/ikon.json',
  'app/dist/logo.svg', 'app/dist/template.json', 'desktop/plugin.js', 'plugin.json', 'mcp.json',
  'skills/kanvas-studio/SKILL.md', 'server/reference.js', 'server/product.js', 'server/revision.js',
  'server/brief-check.js', 'server/deck-art.js', 'server/deck-layout.js', 'server/chart-label.js', 'server/brief-revision.js',
  'server/photo-composition.js', 'server/photo-frame.js', 'server/deck-direction.js',
  'server/deck-proof.js', 'server/project-art.js', 'server/slide-art.js']) {
  assert.ok(files.has(path), 'Missing npm file: ' + path)
}
const SMOKE = `
  import assert from 'node:assert/strict'
  import { buildCampaignKit } from 'kanvas-studio/server/campaign-kit.js'
  import { buildPresentationDoc, coverVariant, projectDirection, proposeRepairs } from 'kanvas-studio/server/presentation.js'
  import { exportDocToPptx } from 'kanvas-studio/server/pptx.js'
  import { readZip } from 'kanvas-studio/server/zip.js'
  const doc = buildCampaignKit({ prompt: 'Kanvas\\nKelas desain\\nCTA: Daftar' })
  assert.equal(doc.artboards.length, 10)
  const zip = readZip(exportDocToPptx(doc))
  const deck = buildPresentationDoc({ judul: 'Audit', slides: [
    { type:'cover', heading:'Audit', imageSrc:'gambar/sample.png', imageAspect:1.5 },
    { type:'narrative', heading:'Jadwal', bullets:[{title:'Lokasi',detail:'Bandung'}] },
    { type:'quote', heading:'Prioritas cabang', quote:'Simpang Lima' }
  ] }).doc
  assert.equal(deck.meta.coverReview.candidates.length, 3)
  assert.ok(coverVariant(deck.artboards[0],deck.meta.coverReview,'panorama'))
  const illustrated = buildPresentationDoc({judul:'Festival Sela',
    deckStyle:{direction:projectDirection('Festival musik dengan gelombang')},
    slides:[{type:'agenda',heading:'Kegiatan pilihan',bullets:['Dengarkan gitar','Tukar bibit']}]
  }).doc
  assert.ok(illustrated.artboards[0].elemen.some(e=>e.nama==='Badan gitar'))
  assert.equal(proposeRepairs(illustrated.artboards,[]),null)
  const copy = deck.artboards.flatMap(ab => ab.elemen.map(e=>e.teks)).join(' ')
  for(const value of ['Bandung','Prioritas cabang','Simpang Lima'])assert.ok(copy.includes(value))
  assert.ok(!copy.includes('[object Object]'))
  assert.equal([...zip.keys()].filter(p => /^ppt\\/slides\\/slide\\d+\\.xml$/.test(p)).length, 3)
`
const consumer = mkdtempSync(join(tmpdir(), 'kanvas-consumer-'))
try {
  writeFileSync(join(consumer, 'package.json'), '{"private":true}')
  npm('install', '--prefix', consumer, '--no-audit', '--no-fund', '--no-save', archive)
  const root = join(consumer, 'node_modules', name)
  const opts = { cwd: consumer, encoding: 'utf8', timeout: 30000,
    env: { ...process.env, KANVAS_HOME: join(consumer, 'home'), KANVAS_NO_OPEN: '1' } }
  const response = execFileSync(process.execPath, [join(root, 'bin/kanvas.js'), 'mcp'], {
    ...opts, input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }) + '\n'
  })
  assert.equal(JSON.parse(response).result.serverInfo.version, version)
  execFileSync(process.execPath, ['--input-type=module', '-e', SMOKE], opts)
  const build = readFileSync(join(root, 'app/dist/build.txt'), 'utf8').trim()
  assert.match(build, /^[0-9a-f]{16}$/)
  assert.ok(readFileSync(join(root, 'app/dist/kanvas.js'), 'utf8').includes(build))
  console.log(pkg.filename, files.size, 'files,', pkg.size, 'bytes, build', build)
  console.log('Verified MCP, 10 campaign pages and 3 PowerPoint slides\n' + pkg.integrity)
} finally {
  rmSync(consumer, { recursive: true, force: true })
}
