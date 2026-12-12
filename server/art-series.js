// Shared by the instant composer, local revisions and illustrated slide covers.
// Each plate is built from editable shapes. No embedded bitmap or font dependency.
export const ART_SERIES = ['botani', 'orbit', 'bauhaus']
export const ART_NAMES = { botani: 'Botani', orbit: 'Orbit', bauhaus: 'Bauhaus' }
export const ART_PALETTES = {
  botani: { bg: '#F7EFDB', ink: '#123E32', accent: '#DD412F', alt: '#7D9B53', light: '#F6B82C' },
  orbit: { bg: '#14132F', ink: '#FFF6DE', accent: '#FF7154', alt: '#9087FF', light: '#FFD487' },
  bauhaus: { bg: '#FAF5E9', ink: '#161A23', accent: '#EC422B', alt: '#1945B4', light: '#FAC32B' }
}

export function subjectArt(brief) {
  if (/\b(botani|botanical|hutan|tanaman|bunga|flora|kebun|taman|garden|floral|panen|organic)\b/i.test(brief)) return 'botani'
  if (/\b(orbit|planet|galaksi|angkasa|kosmos|cosmic|space|astronomi|satelit|lunar|semesta)\b/i.test(brief)) return 'orbit'
  if (/\b(bauhaus|geometri|arsitektur|architecture|modular|geometric|tipografi)\b/i.test(brief)) return 'bauhaus'
  return null
}

export function artPlate(add, rect, kind, colors, seed = 0, imageSrc = null) {
  const { bg, ink, accent, alt, light } = colors
  // Transform from a 1000 × 1000 design grid, keeping object bounds compact.
  const box = (x, y, w, h) => ({
    x: Math.round(rect.x + x * rect.w / 1000), y: Math.round(rect.y + y * rect.h / 1000),
    w: Math.round(w * rect.w / 1000), h: Math.round(h * rect.h / 1000)
  })
  const shape = (name, d, fill, stroke, size = 4) => add(name, 'path', {
    ...rect, vb: [1000, 1000], d, fill,
    ...(stroke ? { garis: { warna: stroke, tebal: Math.max(1, size * rect.w / 1000) } } : {})
  })
  const circle = (name, x, y, r, fill) => add(name, 'elips', { ...box(x - r, y - r, 2 * r, 2 * r), fill })
  const photo = (x, y, w, h) => add('Foto', 'gambar', { ...box(x, y, w, h), src: imageSrc, fit: 'cover' })

  if (kind === 'botani') {
    // Woodcut stems, folded leaves, two layers of individually curved petals.
    if (imageSrc) {
      photo(0, 12, 720, 976)
      shape('Ranting', 'M750 990Q970 510 824 164M837 660Q965 618 977 462M841 812Q713 722 692 624', null, ink, 9)
      shape('Daun', 'M872 498Q676 414 689 260Q891 298 872 498ZM847 643Q854 433 981 416Q978 613 847 643Z', alt)
      flower(823,177,160,9,accent)
      flower(711,671,104,7,light)
      return
    }
    shape('Batang', 'M491 976Q329 638 372 284M491 976C520 688 812 643 741 362M489 976Q247 870 114 609M488 965Q676 928 893 764', null, ink, 10)
    const leaves = [
      [407,785,86,327,200], [384,672,618,337,-144], [343,887,29,693,117],
      [597,771,940,454,180], [669,887,967,723,102], [511,913,526,566,-115]
    ]
    const veins = []
    for (const [x,y,tx,ty,bulge] of leaves) {
      const mx = (x + tx) / 2, my = (y + ty) / 2
      const len = Math.hypot(tx - x, ty - y)
      const dx = bulge * (ty - y) / len, dy = bulge * (x - tx) / len
      const p = amount => Math.round(mx + dx * amount) + ' ' + Math.round(my + dy * amount)
      shape('Daun', ['M', x,y,'Q',p(1),tx,ty,'Q',p(-.66),x,y,'Z'].join(' '), bulge > 0 ? ink : alt)
      veins.push(['M',x,y,'Q',p(.22),tx,ty].join(' '))
    }
    shape('Tulang daun', veins.join(' '), null, bg, 3)
    function flower(cx, cy, r, petals, color) {
      const pt = (angle, radius) => [Math.round(cx + Math.cos(angle) * radius), Math.round(cy + Math.sin(angle) * radius)].join(' ')
      const d = [], veins = []
      for (let i = 0; i < petals; i++) {
        const a = 2 * Math.PI * i / petals + seed % 5, step = Math.PI / petals
        const length = r * (.95 + .05 * Math.cos(i * 2.3))
        d.push('M', pt(a-step,.12*r), 'C', pt(a-1.45*step, length), pt(a-.75*step, length*1.12), pt(a,length*.91),
          'C', pt(a+.8*step,length*1.16), pt(a+1.5*step,length), pt(a+step,.12*r),'Z')
        veins.push('M', pt(a, .23*r),'L',pt(a,.63*r))
      }
      shape('Mahkota bunga',d.join(' '), color)
      shape('Serat kelopak',veins.join(' '), null, ink, 3)
      circle('Putik',cx,cy,r*.25,ink)
      circle('Serbuk sari',cx,cy,r*.12,light)
    }
    flower(355,252,235,8 + seed % 4,accent)
    flower(746,388,165,7,light)
    flower(128,610,100,6,accent)
    return
  }

  if (kind === 'orbit') {
    const stars = []
    for (let i = 0; i < 38; i++) {
      const x = 30 + ((seed + i * 151) % 925), y = 26 + ((i * i * 199 + seed * 31) % 937)
      const r = i % 8 === 0 ? 19 : 5
      stars.push('M', x,y-r,'q',0,r,r,r,'q',-r,0,-r,r,'q',0,-r,-r,-r,'q',r,0,r,-r,'Z')
    }
    shape('Rasi bintang',stars.join(' '), ink)
    const ring = (front, distance) => {
      const pts = []
      for (let i = 0; i <= 90; i++) {
        const a = i * Math.PI / 90 * (front ? 1 : -1)
        const x = Math.cos(a)*distance, y = Math.sin(a)*distance*.275
        pts.push((i ? 'L' : 'M') + Math.round(500 + .89*x + .456*y) + ' ' + Math.round(500 - .456*x + .89*y))
      }
      return pts.join(' ')
    }
    for (const front of [false, true]) {
      if (front) {
        if (imageSrc) photo(218,218,564,564)
        else {
          circle('Planet',500,500,327,accent)
          const stripes = []
          for (let i = 0; i < 34; i++) {
            const dy = i * 12 - 87, dx = Math.sqrt(327**2 - dy**2)
            const band = Math.sqrt(327**2 - (dy + 2 + i*.25)**2)
            stripes.push('M', Math.round(500-dx),500+dy,'H',Math.round(500+dx),'L', Math.round(500+band),Math.round(502+dy+i*.25),'H',Math.round(500-band),'Z')
          }
          shape('Bayangan planet',stripes.join(' '), bg)
        }
      }
      shape('Cincin luar', ring(front,536),null,alt,8)
      shape('Jalur orbit', ring(front,504),null,bg,31)
      shape('Cincin dalam', ring(front,504),null,ink,15)
    }
    circle('Satelit',202,761,43,light)
    circle('Bulan',803,140,68,alt)
    return
  }

  // Asymmetric modernist block print with a variable repeat count.
  const block = (name,x,y,w,h,fill) => add(name,'kotak',{ ...box(x,y,w,h), fill })
  if (imageSrc) photo(0,0,638,639)
  else {
    block('Bidang biru',0,0,638,638,alt)
    circle('Cakram',319,319,319,light)
    shape('Potongan', 'M0 319H638Q638 638 319 638Q0 638 0 319Z',accent)
    block('Sumbu',305,0,28,638,ink)
  }
  const n = 5 + seed % 4
  for (let i = 0; i < n; i++) block('Ritme ' + (i+1),672,i*640/n,328,320/n,ink)
  block('Bidang merah',672,671,328,329,accent)
  circle('Lubang',836,836,102,bg)
  shape('Busur','M0 1000V671H638Q638 1000 309 1000ZM0 671Q0 1000 329 1000L0 1000Z',ink)
  shape('Segitiga','M0 1000L319 671V1000Z',light)
}
