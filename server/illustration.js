// Editable print illustrations for the poster composer. The same brief always
// produces the same geometry, so exporting or reopening never changes the art.
export function printTheme(brief) {
  let seed = 0
  for (const ch of brief.toLowerCase()) seed = (Math.imul(seed, 31) + ch.codePointAt(0)) >>> 0
  const coffee = /\b(kopi|coffee|cafe|kafe|espresso|latte|barista)\b/i.test(brief)
  const music = /\b(music|musik|konser|jazz|disco|diska|gigs?|rave|dj|concert|suara)\b/i.test(brief)
  const colors = coffee ? ['#321B17', '#FFAE65', '#FFF1CE']
    : music ? ['#191338', '#D5FD53', '#FB8DE0']
      : [['#112E28', '#F8BD46', '#FFEFD0'], ['#201748', '#FF865E', '#F6C6E1'],
        ['#16286A', '#FF7148', '#FFEEDA'], ['#351232', '#FFB1CC', '#FFF0CA']][seed % 4]
  return { seed, coffee, music, colors }
}

const polar = (a, r) => [Math.round(500 + Math.cos(a) * r), Math.round(500 + Math.sin(a) * r)].join(' ')

export function printMark(add, rect, theme, ink, paper) {
  const { seed, music, coffee } = theme
  const path = (name, d, fill = ink) => add(name, 'path', { ...rect, vb: [1000, 1000], d, fill })
  if (coffee) {
    path('Cangkir', 'M45 368H763V409C1042 310 1035 756 700 719Q614 873 411 873Q48 862 45 368Z')
    path('Pegangan', 'M763 486C924 422 936 623 731 638Z', paper)
    path('Uap', [0, 1, 2].map(i => {
      const x = 240 + 162 * i
      return 'M' + x + ' 324 c-217 -147 112 -201 0 -299 c250 126 -53 201 0 299Z'
    }).join(' '))
    path('Pantulan', 'M104 434Q115 774 398 794Q208 743 210 434Z', paper)
    path('Tatakan', 'M12 875H870Q837 965 441 965Q47 965 12 875Z')
    return
  }
  const count = music ? 42 : 9 + seed % 7
  const step = 2 * Math.PI / count
  const petals = []
  for (let i = 0; i < count; i++) {
    const a = i * step + seed % 6
    const r = music ? 390 + 98 * Math.cos(5 * a) : 492
    petals.push(['M', polar(a, 80), 'Q', polar(a - .55 * step, r), polar(a + .66 * step, r),
      'Q', polar(a + 1.4 * step, r * .7), polar(a + step, 80), 'Z'].join(' '))
  }
  path(music ? 'Gelombang suara' : 'Kelopak', petals.join(' '))
  add('Poros', 'elips', { ...rect, x: rect.x + rect.w * .39, y: rect.y + rect.h * .39, w: rect.w * .22, h: rect.h * .22, fill: ink })
  path('Bintang', 'M500 404Q506 494 596 500Q506 506 500 596Q494 506 404 500Q494 494 500 404Z', paper)
}

export function landscape(add, w, h, theme, [night, sun, sky]) {
  const seed = theme.seed
  const rect = { x: 0, y: 0, w, h }
  const path = (nama, d, fill, opacity = 1) => add(nama, 'path', { ...rect, vb: [1000, 700], d, fill, opacity })
  add('Langit', 'kotak', { ...rect, fill: sky })
  const cx = .31 + (seed % 39) / 100, size = Math.min(w * .51, h * .73)
  add('Matahari', 'elips', { x: cx * w - size / 2, y: h * .105, w: size, h: size, fill: sun })
  if (theme.music) {
    // An imagined skyline. Generate complete silhouettes and window arrays
    // instead of hundreds of individual layers.
    let state = seed
    const rand = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296)
    for (let row = 0; row < 3; row++) {
      const blocks = [], windows = []
      for (let x = 0; x < 1000;) {
        const end = Math.min(1000, x + 32 + Math.floor(rand() * (44 + row * 24)))
        const top = Math.round(395 + row * 100 - rand() * 238)
        blocks.push('M' + x + ' 700V' + top + 'H' + end + 'V700Z')
        if (rand() < .3 && end - x > 24) blocks.push('M' + (x + 14) + ' ' + top + 'v-64h4v64Z')
        if (row === 2) {
          for (let i = x + 10; i < end - 13; i += 17) {
            for (let y = top + 14; y < 650; y += 22) {
              if (rand() > .64) windows.push('M' + i + ' ' + y + 'h8v12h-8Z')
            }
          }
        }
        x = end
      }
      path('Kota ' + (row + 1), blocks.join(' '), night, [.36, .62, 1][row])
      if (windows.length) path('Lampu kota', windows.join(' '), sun)
    }
    return
  }
  // Successive contours recede into the sky. Keep every ridge a separate path.
  for (let layer = 0; layer < 4; layer++) {
    const points = []
    for (let x = 0; x <= 1000; x += 5) {
      const angle = x * .006 + seed % 13 + layer * 2.2
      const ridge = (89 - 15 * layer) * Math.cos(angle) + 23 * Math.sin(angle * 2.7) + 6 * Math.sin(angle * 11) + 3 * Math.sin(angle * 27)
      points.push(x + ' ' + Math.round(310 + layer * 94 + ridge))
    }
    path('Bukit ' + (layer + 1), 'M' + points.join(' L') + ' V700 H0Z', night, [.34, .52, .72, 1][layer])
  }
  const birds = []
  for (let i = 0; i < 5; i++) {
    const x = (cx > .5 ? 110 : 650) + i * 50, y = 140 - i * 12 + Math.round(Math.sin(i * 3.5) * 36)
    birds.push('M' + x + ' ' + y + 'q22 -2 30 9q8 -17 32 -19q-22 8 -31 30q-10 -15 -31 -20Z')
  }
  path('Burung', birds.join(' '), night)
}

export function soundWaves(seed) {
  const paths = []
  for (let line = 0; line < 29; line++) {
    const t = line / 28, points = []
    for (let x = 0; x <= 1000; x += 5) {
      const u = x / 1000, wave = Math.sin(u * Math.PI * (4 + seed % 4) + t * 4)
      const amplitude = Math.sin(u * Math.PI) ** 2
      points.push(x + ' ' + Math.round(250 + 82 * (t - .5) + 195 * wave * amplitude))
    }
    paths.push('M' + points.join(' L'))
  }
  return paths.join(' ')
}
