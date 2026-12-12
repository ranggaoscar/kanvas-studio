// Bangun app lokal: app/main.js (+ UI dari desktop/plugin.js) → app/dist/kanvas.js
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bangunIkon } from './ikon.js'

const akar = join(dirname(fileURLToPath(import.meta.url)), '..')
mkdirSync(join(akar, 'app/dist'), { recursive: true })
// salin mesin komponen (server/komponen.js) ke plugin.js, supaya kanvas & agent memakai logika yang sama
export function sisipKomponen(akar) { for (const [tanda, sumber] of [['komponen', 'server/komponen.js'], ['pena', 'server/pena.js'], ['agen', 'server/agen-visual.js'], ['tokens', 'server/tokens.js']]) sisipModul(akar, tanda, sumber) }
function sisipModul(akar, tanda, sumber) {
  const p = join(akar, 'desktop/plugin.js'), plugin = readFileSync(p, 'utf8')
  const isi = readFileSync(join(akar, sumber), 'utf8').replace(/^export /gm, '').trim()
  const awal = plugin.indexOf(`/* <${tanda}>`), akhir = plugin.indexOf(`/* </${tanda}> */`)
  if (awal < 0 || akhir < 0) throw new Error(`penanda <${tanda}> tidak ada di plugin.js`)
  const kepala = plugin.slice(awal, plugin.indexOf('*/', awal) + 2)
  const baru = plugin.slice(0, awal) + kepala + '\n' + isi + '\n' + plugin.slice(akhir)
  if (baru !== plugin) writeFileSync(p, baru)
}
sisipKomponen(akar)
sisipModul(akar, 'brief-check', 'server/brief-check.js')
sisipModul(akar, 'chart-label', 'server/chart-label.js')
sisipModul(akar, 'photo-frame', 'server/photo-frame.js')
// Hash hasil bundel sebelum menyisipkan ID agar build yang sama tidak memicu muat ulang.
const marker = '__KANVAS_BUILD_HASH__'
const { outputFiles } = await build({
  write: false,
  entryPoints: [join(akar, 'app/main.js')],
  outfile: join(akar, 'app/dist/kanvas.js'),
  bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'none',
  alias: { '@hermes/plugin-sdk': join(akar, 'app/host.js') },
  define: { 'process.env.NODE_ENV': '"production"', __BUILD__: JSON.stringify(marker) }
})
// ikon tab = logo
const plugin = readFileSync(join(akar, 'desktop/plugin.js'), 'utf8')
const logo = plugin.match(/const LOGO_SVG = `([^`]+)`/)[1].replace('width="100%" height="100%"', 'width="64" height="64"')
writeFileSync(join(akar, 'app/dist/logo.svg'), logo)
// template bawaan (templates/*.kanvas.json, dibuat scripts/template.js) → satu berkas untuk galeri
const tpl = readdirSync(join(akar, 'templates')).filter(f => f.endsWith('.kanvas.json')).sort().map(f => JSON.parse(readFileSync(join(akar, 'templates', f), 'utf8')))
writeFileSync(join(akar, 'app/dist/template.json'), JSON.stringify(tpl))
const icons = bangunIkon(akar)
const bundle = outputFiles[0].text
if (!bundle.includes(marker)) throw new Error('Penanda ID build tidak ditemukan')
const hash = createHash('sha256').update(bundle)
hash.update(JSON.parse(readFileSync(join(akar, 'package.json'), 'utf8')).version)
for (const path of ['index.html', 'render.html', 'dist/logo.svg', 'dist/template.json', 'dist/ikon.json']) {
  hash.update('\0').update(readFileSync(join(akar, 'app', path), 'utf8').replace(/\r\n/g, '\n'))
}
const id = hash.digest('hex').slice(0, 16)
writeFileSync(join(akar, 'app/dist/kanvas.js'), bundle.replaceAll(marker, id))
writeFileSync(join(akar, 'app/dist/build.txt'), id)
console.log(`app/dist/kanvas.js siap · ${icons} ikon · ${tpl.length} template · ${id}`)
