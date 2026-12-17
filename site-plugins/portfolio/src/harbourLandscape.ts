import { harbourLight, mix, smooth } from "./harbourLight"

function randomSource() {
  let state = 24805
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
function surface(w: number, h: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return canvas.getContext("2d")!
}

// View across False Creek. Geometry uses its own seeded sequences so changing the
// lighting never reallocates towers, windows, sailboats or individual trees.
export function landscape(w: number, h: number, now: number, title: DOMRect) {
  const {
    sky: stops,
    season,
    winter,
    summer,
    spring,
    autumn,
    daylight,
    night,
    shade,
    leaves,
    snow,
    elevation,
    amber,
    sunX,
    moonX,
    moonHeight,
  } = harbourLight(now)
  const [, , haze, horizon] = stops
  const ink = shade("#080f26", "#17354c", "#211b38"),
    city = shade(
      season("#1e3551", "#30284d", "#112950", "#321e33"),
      season("#52658a", "#736593", "#28748c", "#96584a"),
      "#514263",
    )
  const rock = shade("#374875", "#7394ae", "#98627a"),
    light = shade("#ffd383", "#fff8df", "#ffcf86")
  const sun = shade("#fff3cb", "#fffce0", "#ffe690")
  const glass = shade(
    season("#405584", "#624781", "#21567b", "#7c4545"),
    season("#bddeff", "#e3cfe5", "#94eced", "#ffc674"),
    "#d58d78",
  )
  const water = shade(
    season("#193c5c", "#402658", "#083960", "#461f35"),
    season("#52769e", "#7567ae", "#008ca4", "#9e5340"),
    season("#594d80", "#a45183", "#575697", "#a34337"),
  )
  const frost = shade("#a9c7ef", "#ffffff", "#ffefd9")
  const roofSnow = smooth((winter - 0.42) / 0.46)
  const sea = Math.round(h * 0.808)
  const sky = surface(w, h),
    land = surface(w, h),
    trees = surface(w, h),
    reflection = surface(w, h - sea)
  const gradient = sky.createLinearGradient(0, 0, 0, h * 0.62)
  stops.forEach((c, i) => gradient.addColorStop([0, 0.58, 0.85, 1][i], c))
  sky.fillStyle = gradient
  sky.fillRect(0, 0, w, sea)
  const sx = Math.round(w * sunX)
  function disc(x: number, y: number, r: number, c: string, alpha: number) {
    // Let the glow remain while the disc fades as it approaches the lettering.
    const distance = Math.hypot(
      Math.max(title.left - x, 0, x - title.right),
      Math.max(title.top - y, 0, y - title.bottom),
    )
    const visibility = smooth((distance - r) / (2 * r))
    alpha *= 0.2 + 0.8 * visibility
    sky.globalAlpha = alpha
    const glow = sky.createRadialGradient(x, y, 0, x, y, r * 5)
    glow.addColorStop(0, c + "ac")
    glow.addColorStop(1, c + "00")
    sky.fillStyle = glow
    sky.fillRect(0, 0, w, sea)
    sky.globalAlpha = alpha * visibility
    sky.fillStyle = c
    for (let j = -r; j <= r; j++) {
      const dx = Math.round(Math.sqrt(r * r - j * j))
      sky.fillRect(x - dx, y + j, dx * 2, 1)
    }
    sky.globalAlpha = 1
  }
  const radius = Math.round(Math.min(w * 0.04, h * 0.044))
  disc(sx, Math.round(h * (0.565 - elevation * 0.0076)), radius, sun, smooth((elevation + 5) / 6))
  disc(
    Math.round(w * moonX),
    Math.round(h * (0.52 - 0.57 * moonHeight)),
    Math.ceil(radius * 0.7),
    "#fff5d7",
    night,
  )
  // Preserve legibility when the sun or moon passes behind the introduction.
  const veil = sky.createLinearGradient(0, 0, 0, h * 0.49)
  const wash = mix(
    mix(stops[0], "#091331", amber * 0.83),
    season("#c6dcee", "#ffe8ff", "#aceaff", "#ffe5b2"),
    smooth((daylight - 0.49) / 0.26),
  )
  veil.addColorStop(0, wash + "aa")
  veil.addColorStop(0.73, wash + "70")
  veil.addColorStop(1, wash + "00")
  sky.fillStyle = veil
  sky.fillRect(0, 0, w, sea)

  const rand = randomSource(),
    int = (n: number) => Math.floor(rand() * n)
  const stars = Array.from({ length: Math.floor(w * 0.36) }, () => [
    int(w),
    int(h * 0.49),
    rand() * 6,
  ])
  function box(x: number, y: number, a: number, b: number, color: string) {
    land.fillStyle = color
    land.fillRect(Math.floor(x), Math.floor(y), Math.round(a), Math.round(b))
  }
  function line(x: number, y: number, u: number, v: number, c: string) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))))
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, 1, 1, c)
  }
  // Rounded North Shore silhouette with the two small summits of the Lions.
  function ridge(points: number[], base: string, ridgeColor: string, high: boolean) {
    let jitter = 0
    for (let x = 0; x < w; x++) {
      const p = (x / w) * (points.length - 1),
        i = Math.floor(p),
        slope = points[i + 1] - points[i]
      jitter = jitter * 0.78 + rand() * 1.5 - 0.75
      const y = Math.round((h * (points[i] + slope * (p - i))) / 100 + jitter)
      box(x, y, 1, sea - y, base)
      const cap = Math.max(0, h * (0.442 + snow * 0.155) - y)
      if (high && cap > 0) box(x, y, 1, cap * (0.58 + 0.12 * Math.sin(x * 0.19)), frost)
      const length = (0.48 + 0.23 * Math.sin(x * 0.12) + 0.18 * rand()) * (sea - y)
      for (let j = 0; j < length; j += 2) {
        const offset = x - j * (0.39 + 0.16 * Math.sin(x * 0.18))
        const bright = rand() > 0.48 - slope * 0.07
        const ice = high && j < cap * (0.4 + 0.55 * rand()) && (bright || j < cap * 0.32)
        box(offset, y + j, 1 + int(2), 2, ice ? frost : bright ? ridgeColor : base)
      }
    }
  }
  ridge(
    [
      55, 53, 52, 50, 51, 53, 51, 50, 51, 49, 52, 53, 54, 55, 53, 49, 48, 47, 48, 48, 50, 52, 51,
      50, 48, 49, 48, 50, 52,
    ],
    shade("#344677", season("#607fac", "#9477a4", "#357e92", "#a25751"), "#9b6882"),
    shade("#4e6191", season("#a1bfd9", "#ceadc1", "#62abb0", "#db8b58"), "#d28a88"),
    true,
  )
  ridge(
    [59, 58, 56, 55, 54, 56, 57, 59, 61, 60, 57, 54, 52, 54, 56, 57, 55, 53, 54],
    shade("#202f58", "#476888", "#5a4968"),
    shade("#2c4066", "#587a94", "#795673"),
    false,
  )
  for (let i = 0; i < w * 2; i++) {
    const x = int(w),
      y = h * (0.584 + 0.036 * Math.cos(x * 0.032) + rand() * 0.065)
    box(x, y, 1, 1, rand() < night * 0.55 ? light : rock)
  }

  const lights: number[][] = []
  // Receding blocks, glass curtain walls, projecting balconies and roof terraces.
  for (let layer = 0; layer < 3; layer++) {
    const floor = sea - 18 + layer * 7
    for (let x = -5; x < w;) {
      const width = 5 + int(6 + layer * 3),
        side = Math.ceil(width * 0.32)
      const skyline =
        0.48 + 0.38 * Math.exp(-(((x / w - 0.53) / 0.2) ** 2)) + 0.2 * Math.sin((17 * x) / w) ** 2
      const height = Math.round(h * (0.07 + skyline * (0.09 + rand() * 0.135) - layer * 0.033))
      const y = floor - height
      const face = mix(city, glass, rand() * 0.9),
        edge = mix(ink, city, rand() * 0.8)
      const glint = mix(face, light, amber * 0.7 + daylight * 0.25)
      const sideX = x + width - side
      box(x, y, width, height, face)
      box(sideX, y, side, height, edge)
      box(x + 2, y - 3, width - 4, 3, edge)
      box(x + 1, y - 1, width - 2, 1, mix(glint, frost, roofSnow))
      box(x + 2, y - 3, width - 4, 1, mix(edge, frost, roofSnow))
      box(x, y, 1, height, mix(face, glint, 1 - sunX))
      box(x + width - 1, y, 1, height, mix(edge, glint, sunX))
      const balcony = rand() < 0.48
      for (let j = y + 2; j < floor; j += 3) {
        if (balcony) box(x - 1, j, width + 2, 1, edge)
        for (let k = 1; k < width - 1; k += 3) {
          const lit = rand()
          const c =
            lit < 0.1 + night * 0.41
              ? mix(glass, lit < 0.13 ? "#fff3d5" : "#ffb260", 0.28 + night * 0.72)
              : lit < 0.72
                ? edge
                : glass
          box(x + k, j + 1, 2, 1, c)
          if (lit < 0.035) lights.push([x + k, j + 1])
        }
      }
      if (!balcony) box(x + side, y, 1, height, edge)
      x += width + int(4)
    }
  }
  const tower = Math.floor(w * 0.642),
    deck = Math.round(h * 0.568)
  box(tower - 2, deck, 5, sea - deck, city)
  box(tower, deck - 14, 1, 15, ink)
  box(tower - 1, deck, 1, sea - deck, glass)
  for (let i = 0; i < 8; i++)
    box(tower - 11 + i, deck + i, 23 - i * 2, 1, i === 2 || i === 4 ? light : ink)
  box(tower - 7, deck - 2, 15, 2, glass)
  const foliage = shade(mix("#11283b", leaves, 0.27), leaves, mix(ink, leaves, 0.64))
  const grove = randomSource()
  for (let x = 0; x < w; x += 4 + Math.floor(grove() * 6)) {
    const radius = 3 + Math.floor(grove() * 5)
    const y = sea - 15 - radius
    const crown = mix(mix(foliage, light, grove() * 0.18), frost, roofSnow * 0.84)
    box(x, y, 1, radius + 2, ink)
    oval(x, y, radius, radius, mix(ink, foliage, 0.57))
    oval(x - 1, y - 2, radius - 1, radius - 1, crown)
    for (let i = 0; i < 7; i++) {
      box(
        x + Math.floor((grove() - 0.5) * radius * 1.5),
        y - Math.floor(grove() * radius),
        2,
        1,
        foliage,
      )
    }
  }
  box(0, sea - 13, w, 13, ink)
  const road = sea - 10
  box(0, road, w, 3, rock)
  box(0, road - 1, w, 1, glass)
  for (let i = 0; i < w; i += 18) box(i, road + 3, 3, 7, city)

  // BC Place's ring of outward-leaning masts and illuminated oval roof.
  const stadium = Math.round(w * 0.253),
    rx = Math.round(Math.min(w * 0.146, h * 0.245)),
    roof = sea - Math.round(rx * 0.36) - 11
  function oval(x: number, y: number, r: number, v: number, c: string) {
    for (let j = -v; j <= v; j++) {
      const dx = Math.round(r * Math.sqrt(1 - (j / v) ** 2))
      box(x - dx, y + j, dx * 2, 1, c)
    }
  }
  const neon = shade("#66ceff", "#fff9f1", "#ffd0bc"),
    span = Math.max(5, Math.round(rx * 0.14))
  box(stadium - rx + 6, roof, 2 * rx - 12, sea - roof - 4, city)
  for (let j = 0; j < 3; j++)
    box(
      stadium - rx + 5 + j * 3,
      roof + span + j * 4,
      2 * rx - 10 - j * 6,
      2,
      j === 0 ? glass : neon,
    )
  oval(stadium, roof, rx, span, neon)
  oval(stadium, roof - 1, rx * 0.52, Math.max(2, Math.floor(span * 0.5)), rock)
  for (let i = 0; i <= 16; i++) {
    const u = i / 8 - 1,
      x = stadium + u * rx * 0.93,
      y = roof + span * Math.sqrt(1 - u * u)
    line(x, y, x + u * 6, roof - rx * (0.2 + 0.1 * Math.abs(u)), neon)
    line(x, y, x * 0.56 + stadium * 0.44, roof, glass)
    line(x, y, x - u * 6, sea - 5, ink)
  }
  // The red podium and triangular geodesic dome at Science World.
  const cx = Math.round(w * 0.797),
    r = Math.round(Math.min(w * 0.084, h * 0.116)),
    cy = sea - r - 5
  const red = shade("#da394d", "#e03a31", "#fc5844")
  box(cx - r - 6, cy + r * 0.55, 2 * r + 12, r * 0.45 + 4, ink)
  box(cx - r - 4, sea - 9, 2 * r + 8, 4, red)
  box(cx - r - 8, sea - 5, 2 * r + 16, 2, glass)
  const mesh = shade("#8ce4ff", "#fffbf5", "#ffdfc0")
  for (let j = -r; j < r * 0.84; j++) {
    const dx = Math.round(Math.sqrt(r * r - j * j))
    box(cx - dx, cy + j, dx * 2, 1, mix(glass, ink, (j / r + 1) * 0.42))
  }
  const rows = 8,
    cols = w < 350 ? 6 : 10
  let previous: number[][] = []
  for (let i = 0; i <= rows; i++) {
    const lat = -Math.PI / 2 + (i * 2.54) / rows
    const row: number[][] = []
    for (let j = 0; j <= cols; j++) {
      const lon = (Math.PI * (j + (i % 2) * 0.5)) / cols - Math.PI / 2
      const x = cx + r * Math.cos(lat) * Math.sin(lon),
        y = cy + r * Math.sin(lat)
      if (j) line(...(row[j - 1] as [number, number]), x, y, mesh)
      if (i)
        for (const k of [j, j + (i % 2 ? 1 : -1)])
          if (previous[k]) line(previous[k][0], previous[k][1], x, y, mesh)
      row.push([x, y])
    }
    previous = row
  }
  box(cx - r, sea - 11, r * 2, 2, red)
  box(0, sea - 2, w, 2, ink)
  for (let x = 1; x < w; x += 4) box(x, sea - 3, 2, 1, light)
  // Moored sailboats sit behind the ferry route.
  for (let i = 0; i < w / 44; i++) {
    const x = int(w),
      y = sea - 3
    if (Math.abs(x - cx) < r) continue
    box(x, y - 8 - int(10), 1, 14, glass)
    box(x - 4, y, 10, 2, neon)
    box(x - 3, y + 2, 7, 1, ink)
  }
  const canopy = mix(foliage, frost, roofSnow * 0.9)
  for (let i = 0; i < 152; i++) {
    const x = int(w * 0.185),
      height = Math.floor((12 + rand() * h * 0.29) * Math.exp(-x / (w * 0.07)))
    const anchor = rand() < 0.5 ? x : w - x
    const base = mix(ink, foliage, rand() * 0.9)
    trees.fillStyle = base
    if (i % 3 === 0) {
      for (let j = 0; j < height; j++) {
        const length = Math.floor(j * (0.02 + rand() * 0.14))
        trees.fillRect(anchor - length, h - height + j, 2 * length + 1, 1)
      }
    } else {
      const size = Math.max(3, Math.round(height * 0.22))
      trees.fillRect(anchor, h - height, 2, height)
      for (let k = 0; k < 40; k++) {
        const dx = int(size * 2) - size,
          dy = int(size * 2) - size
        if (dx * dx + dy * dy > size * size) continue
        trees.fillStyle = dy < 0 ? canopy : base
        trees.fillRect(anchor + dx, h - height + dy, 4, 4)
      }
    }
  }
  const waves = Array.from({ length: w }, () => [int(w), int(h - sea), int(7) + 1, rand() * 6])
  const clouds = Array.from({ length: 21 }, (_, i) => {
    const x = int(w + 124),
      y = Math.floor(h * (0.414 + rand() * 0.112))
    const puff = surface(124, 18)
    for (let j = 0; j < 24; j++) {
      const dx = int(96),
        dy = int(9)
      puff.fillStyle = j % 3 ? haze : horizon
      puff.fillRect(dx, dy, 4 + int(23), 1 + int(3))
    }
    return { x, y, puff: puff.canvas, speed: 0.38 + i * 0.044 }
  })
  return {
    winter,
    summer,
    spring,
    autumn,
    reflection,
    sky: sky.canvas,
    land: land.canvas,
    trees: trees.canvas,
    sea,
    stars,
    lights,
    clouds,
    waves,
    road,
    tower,
    deck,
    sx,
    ink,
    city,
    rock,
    sun,
    light,
    water,
    night,
    daylight,
  }
}
