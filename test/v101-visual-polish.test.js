import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPresentationDoc } from '../server/presentation.js'
import { restyleDeckTheme, TOKEN_PRESETS } from '../server/tokens.js'
import { fastQa } from '../server/fast-qa.js'
import { cariBrowser, render } from '../server/render.js'

const MOCK_SCREENSHOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAD0lEQVR42mP4z8BQDwAEgAF/QualIQAAAABJRU5ErkJggg=='

test('v1.0.1 Engine: structured comparison & spotlight cards eliminate bottom deadspace, frame product mockups, and honor custom accent + WCAG AA + 1-click Vibe Switch', { skip: !cariBrowser(), timeout: 90000 }, async () => {
  const { doc } = buildPresentationDoc({
    judul: 'Acme SaaS UX & Conversion Audit',
    tema: 'corporate-slate',
    accent: '#2563EB',
    slides: [
      {
        type: 'cover',
        eyebrow: 'PRODUCT UX AUDIT',
        heading: 'Closing the 42% Above-the-Fold Conversion Leak',
        body: 'Evidence-backed redesign roadmap grounded directly in the live Acme SaaS homepage.',
        imageSrc: MOCK_SCREENSHOT,
        imageFrame: 'browser',
        imageAspect: 1.6
      },
      {
        type: 'comparison',
        eyebrow: 'HOMEPAGE DIAGNOSTIC',
        heading: 'Fixing Three Friction Points Unlocks Immediate Signups',
        leftTitle: 'Current Homepage Audit',
        leftItems: [
          { status: 'CRITICAL', title: 'Low Hero CTA Contrast', detail: 'Secondary outline button competes directly with primary signup CTA.' },
          { status: 'WARNING', title: 'Crowded Top Navigation', detail: 'Nine header links dilute focus before users reach pricing proof.' },
          { status: 'WARNING', title: 'Unanchored Social Proof', detail: 'Customer logos sit below the fold without quantitative outcomes.' }
        ],
        rightTitle: 'Recommended Redesign',
        rightItems: [
          { status: 'PASS', title: 'Single High-Contrast CTA', detail: 'Brand-blue solid button paired with 14-day free trial microcopy.' },
          { status: 'PASS', title: 'Focused 4-Link Header', detail: 'Product, Pricing, Docs, and Start Free keep orientation instant.' },
          { status: 'PASS', title: 'Above-the-Fold Proof Bar', detail: 'Verified enterprise logos + 99.98% uptime metric visible on load.' }
        ]
      },
      {
        type: 'spotlight',
        eyebrow: 'HERO METRIC IMPACT',
        heading: 'Clarifying First-Screen Hierarchy Lifts Trial Starts',
        stat: '+42%',
        statLabel: 'Projected Trial Conversion Lift',
        statDetail: 'Benchmarked across 18 B2B SaaS onboarding teardowns.',
        body: 'Three surgical layout fixes remove hesitation in the first five seconds.',
        bullets: [
          { status: 'CRITICAL', title: 'Eliminate Competing Hero CTAs', detail: 'Direct 100% of visual gravity to a single primary signup action.' },
          { status: 'WARNING', title: 'Surface Interactive Product Proof', detail: 'Show the real workspace UI beside the value proposition, not abstract art.' },
          { status: 'PASS', title: 'Simplify Pricing Entry', detail: 'Add transparent starting tier cue directly beneath the hero button.' }
        ]
      },
      {
        type: 'split',
        eyebrow: 'LIVE PRODUCT WALKTHROUGH',
        heading: 'Real Product Interface Anchors Buyer Confidence',
        body: 'Embedding the actual SaaS workspace inside a crisp browser frame proves maturity instantly.',
        bullets: [
          { status: 'PASS', title: 'Authentic Workspace UI', detail: 'Buyers recognize real navigation, filters, and analytics immediately.' },
          { status: 'WARNING', title: 'Tighten Table Density', detail: 'Increase row breathing room to speed scanning on 13-inch laptops.' }
        ],
        imageSrc: MOCK_SCREENSHOT,
        imageFrame: 'browser',
        imageAspect: 1.6
      },
      {
        type: 'showcase',
        eyebrow: 'MOBILE COMPANION',
        heading: 'Responsive Device Framing for On-the-Go Approvals',
        body: 'Portrait screenshots render cleanly inside a sleek device bezel with zero distortion.',
        bullets: ['One-tap approval notifications', 'Consistent brand accent tokens'],
        imageSrc: MOCK_SCREENSHOT,
        imageFrame: 'device',
        imageAspect: 0.5
      },
      {
        type: 'closing',
        eyebrow: 'NEXT SPRINT',
        heading: 'Ship Hero Fixes This Week',
        body: 'Deploy the contrast, nav, and live mockup upgrades behind a 50/50 A/B test.'
      }
    ]
  })

  // 1. Custom extracted brand accent applied to $color.accent token & charts
  assert.equal(doc.artboards.length, 6)
  assert.equal(doc.tokens.colors.accent, '#2563EB')
  assert.equal(doc.tokens.colors.accentInk, '#FFFFFF')
  assert.equal(doc.artboards[1].vizTheme.accent, '#2563EB')

  // 2. Framed browser/device mockups present on Cover (a1), Split (a4), Showcase (a5)
  assert.ok(doc.artboards[0].elemen.some(e => e.nama === 'Product browser mockup' && e.tipe === 'grup'))
  assert.ok(doc.artboards[0].elemen.some(e => e.tipe === 'gambar' && e.src === MOCK_SCREENSHOT))
  assert.ok(doc.artboards[3].elemen.some(e => e.nama === 'Product browser mockup' && e.tipe === 'grup'))
  assert.ok(doc.artboards[4].elemen.some(e => e.nama === 'Product device mockup' && e.tipe === 'grup'))

  // 3. Comparison & Spotlight cards have NO dead hollow bottom gap (>72% inner height filled!)
  for (const [abIdx, cardId] of [[1, 's2_cmp_l'], [1, 's2_cmp_r'], [2, 's3_sp_r']]) {
    const ab = doc.artboards[abIdx]
    const card = ab.elemen.find(e => e.id === cardId)
    assert.ok(card, `missing card ${cardId}`)
    const descendants = ab.elemen.filter(e => {
      for (let p = e; p?.induk;) {
        if (p.induk === cardId) return true
        p = ab.elemen.find(x => x.id === p.induk)
      }
      return false
    }).filter(e => e.tipe === 'teks')
    assert.ok(descendants.length >= 4, `${cardId} should have structured title + detail + badge text nodes`)
    const maxBottom = Math.max(...descendants.map(t => t.y + (t.h || t.ukuran * (t.lh || 1.2))))
    const bottomGap = (card.y + card.h) - maxBottom
    // Padding is 36px; bottom gap should be right around padding (~36-90px), NEVER ~350-400px hollow void!
    assert.ok(bottomGap <= 110, `${cardId} bottom whitespace too large: ${bottomGap}px (card h=${card.h})`)
  }

  // 4. Fast QA clean
  const fq = fastQa(doc)
  assert.equal(fq.masalah.length, 0, 'Fast QA issues: ' + JSON.stringify(fq.masalah))

  // 5. Real headless browser Visual QA >= 95 with zero layout/contrast issues
  const dir = mkdtempSync(join(tmpdir(), 'kanvas-v101-qa-'))
  process.env.KANVAS_HOME = dir
  const { mulaiStudio } = await import('../server/studio.js')
  const studio = await mulaiStudio({ port: 0, diam: true })
  try {
    writeFileSync(join(dir, 'v101-audit.kanvas.json'), JSON.stringify(doc, null, 1))
    const qa = await render(studio, { file: 'v101-audit.kanvas.json', mode: 'qa_only' })
    assert.equal(qa.ok, true, qa.error)
    assert.deepEqual(qa.masalah, [], 'Browser QA blockers: ' + JSON.stringify(qa.masalah))
    assert.ok(qa.skor >= 95, `Expected Browser QA >= 95, got ${qa.skor}: ${JSON.stringify(qa.saran)}`)

    // 6. 1-click Vibe Switcher still overrides extracted blue accent cleanly
    restyleDeckTheme(doc, 'midnight-amber')
    assert.equal(doc.tema, 'midnight-amber')
    assert.equal(doc.tokens.colors.accent, TOKEN_PRESETS['midnight-amber'].colors.accent)
    writeFileSync(join(dir, 'v101-vibe.kanvas.json'), JSON.stringify(doc, null, 1))
    const qaVibe = await render(studio, { file: 'v101-vibe.kanvas.json', mode: 'qa_only' })
    assert.equal(qaVibe.ok, true, qaVibe.error)
    assert.deepEqual(qaVibe.masalah, [], 'Post-vibe Browser QA blockers: ' + JSON.stringify(qaVibe.masalah))
    assert.ok(qaVibe.skor >= 90, `Expected post-vibe Browser QA >= 90, got ${qaVibe.skor}`)
  } finally {
    studio.server.closeAllConnections?.()
    await new Promise(r => studio.server.close(r))
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
})
