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

// Composite of False Creek and the downtown waterfront. Seeded sequences ensure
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
  const sea = Math.round(h * 0.77)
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
      const width = 5 + int(6 + layer * 6),
        side = Math.ceil(width * 0.32)
      const skyline =
        0.48 + 0.38 * Math.exp(-(((x / w - 0.53) / 0.2) ** 2)) + 0.2 * Math.sin((17 * x) / w) ** 2
      const height = Math.round(h * (0.07 + skyline * (0.09 + rand() * 0.135) - layer * 0.033))
      const y = Math.max(floor - height, Math.round(h * (0.51 + 0.018 * Math.sin(x * 0.11))))
      const face = mix(mix(city, glass, rand() * 0.9), haze, (2 - layer) * 0.14),
        edge = mix(ink, city, rand() * 0.8)
      const glint = mix(face, light, amber * 0.7 + daylight * 0.25)
      const sideX = x + width - side
      const angled = layer > 0 && width >= 10
      const rise = (column: number) => {
        const distance = column - sideX
        return angled ? Math.round(Math.abs(distance) * (distance < 0 ? 0.18 : 0.42)) : 0
      }
      box(x, y, width, floor - y, face)
      box(sideX, y, side, floor - y, edge)
      box(x + 2, y - 3, width - 4, 3, edge)
      box(x + 1, y - 1, width - 2, 1, mix(glint, frost, roofSnow))
      box(x + 2, y - 3, width - 4, 1, mix(edge, frost, roofSnow))
      box(x, y, 1, floor - y, mix(face, glint, 1 - sunX))
      box(x + width - 1, y, 1, floor - y, mix(edge, glint, sunX))
      const balcony = rand() < 0.48
      for (let j = y + 2; j < floor; j += 3) {
        if (balcony) {
          if (angled) {
            line(x - 1, j - rise(x), sideX, j, edge)
            line(sideX, j, x + width, j - rise(x + width), ink)
          } else box(x - 1, j, width + 2, 1, edge)
        }
        for (let k = 1; k < width - 1; k += 3) {
          const lit = rand()
          const c =
            lit < 0.1 + night * 0.41
              ? mix(glass, lit < 0.13 ? "#fff3d5" : "#ffb260", 0.28 + night * 0.72)
              : lit < 0.72
                ? edge
                : glass
          const windowY = j + 1 - rise(x + k)
          box(x + k, windowY, 2, 1, c)
          if (lit < 0.035) lights.push([x + k, windowY])
        }
      }
      if (!balcony) box(sideX, y, 1, floor - y, edge)
      if (angled) {
        const cap = mix(glint, frost, roofSnow)
        for (let k = x; k < x + width; k++) {
          box(k, y - 2 - rise(k), 1, 3, cap)
        }
      }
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

  // Track the edge of each quay for the reflections below.
  const shoreline = new Int16Array(w).fill(sea)
  function quay(x: number, depth: number, paving: string) {
    const edge = sea + Math.round(depth)
    shoreline[x] = edge
    box(x, sea - 4, 1, edge - sea + 4, paving)
    box(x, edge - 5, 1, 1, glass)
    box(x, edge - 4, 1, 4, ink)
    if (x % 6 < 2) box(x, edge - 4, 1, 1, light)
  }
  // The park wraps around the stadium and tapers into a small inlet.
  const parkEnd = Math.floor(w * 0.36)
  for (let x = 0; x < parkEnd; x++) {
    const t = x / parkEnd
    const depth = 23 * (1 - t) + 7 * Math.sin(t * Math.PI)
    quay(x, depth, foliage)
  }
  // BC Place's ring of outward-leaning masts and illuminated oval roof.
  const stadium = Math.round(w * 0.215),
    rx = Math.round(Math.min(w * 0.108, h * 0.168)),
    roof = sea - Math.round(rx * 0.36) - 11
  function oval(x: number, y: number, r: number, v: number, c: string) {
    for (let j = -v; j <= v; j++) {
      const dx = Math.round(r * Math.sqrt(1 - (j / v) ** 2))
      box(x - dx, y + j, dx * 2, 1, c)
    }
  }
  const neon = shade("#66ceff", "#fff9f1", "#ffd0bc"),
    span = Math.max(5, Math.round(rx * 0.14))
  for (let j = -rx + 3; j <= rx - 3; j++) {
    const curve = Math.round(span * Math.sqrt(1 - (j / rx) ** 2))
    const x = stadium + j
    box(x, roof, 1, sea - roof + curve - 5, mix(city, ink, 0.6 * (j / rx) ** 2))
    for (let floor = 0; floor < 3; floor++) {
      box(x, roof + curve + floor * 4, 1, 2, floor === 0 ? glass : neon)
    }
  }
  oval(stadium, roof, rx, span, neon)
  oval(stadium, roof - 1, rx * 0.52, Math.max(2, Math.floor(span * 0.5)), rock)
  const masts = rx < 32 ? 8 : 16
  for (let i = 0; i <= masts; i++) {
    const u = (2 * i) / masts - 1,
      x = stadium + u * rx * 0.93,
      y = roof + span * Math.sqrt(1 - u * u)
    line(x, y, x + u * 6, roof - rx * (0.28 + 0.1 * Math.abs(u)), neon)
    line(x, y, x * 0.56 + stadium * 0.44, roof, glass)
    line(x, y, x - u * 6, sea - 5 + span * Math.sqrt(1 - u * u), ink)
  }
  // Canada Place. Five tensioned fabric roofs rise above the glass pier.
  const bay = Math.round(Math.min(w * 0.038, h * 0.064))
  const pier = Math.round(w * 0.5 - bay * 2)
  const fabric = shade("#d9eaff", "#fffdf4", "#ffe7c9")
  const fold = shade("#727cda", "#a1b8d2", "#d18d90")
  const length = 5 * bay
  const eave = sea - 9 - Math.round(bay * 0.48)
  // The short end faces the viewer. The long glass wall recedes to the right.
  for (let j = -bay; j < length; j++) {
    const x = pier + j
    const scale = j < 0 ? 1 + (j / bay) * 0.48 : 1 - j / length
    const base = sea + Math.round(scale * 20)
    const roofY = eave + Math.round(scale * 12)
    quay(x, base - sea, rock)
    box(x, roofY, 1, base - roofY - 6, ink)
    box(x, roofY + 1, 1, base - roofY - 10, j % 4 === 0 ? city : j < 0 ? rock : glass)
    box(x, base - 8, 1, 1, light)
    box(x, roofY, 1, 1, fabric)
    if (j < 0) {
      const height = Math.round(bay * (1.35 + (0.96 * j) / bay))
      box(x, roofY - height, 1, height, fold)
      continue
    }
    const t = (j % bay) / bay
    const height = bay * (1.04 + 0.34 * scale)
    const peak = roofY - height
    const top = Math.round(peak + height * (0.84 * Math.sqrt(t) - 0.43 * t ** 4))
    const seam = Math.min(roofY, Math.round(peak + height * (0.15 + 1.45 * Math.sqrt(t))))
    box(x, top, 1, roofY - top, fold)
    box(x, top, 1, seam - top, fabric)
    if (j % bay === 0) line(x, peak - 2, x, roofY, fabric)
  }

  // The red podium and triangular geodesic dome at Science World.
  const cx = Math.round(w * 0.797),
    r = Math.round(Math.min(w * 0.061, h * 0.078)),
    cy = sea - r + 4
  const red = shade("#da394d", "#e03a31", "#fc5844")
  // Science World projects out from the eastern shore on a round terrace.
  const terrace = Math.round(r * 1.6)
  for (let x = cx - terrace; x < w; x++) {
    const u = (x - cx) / terrace
    const arc = Math.sqrt(Math.max(0, 1 - u * u))
    const depth = Math.max(6 + 21 * arc, 8 + (14 * (x - cx)) / (w - cx))
    quay(x, depth, rock)
    if (arc > 0) {
      const base = sea + Math.round(arc * 18)
      box(x, sea - 6, 1, base - sea + 6, ink)
      box(x, sea - 4, 1, base - sea + 2, x % 6 === 0 ? red : city)
      box(x, base - 3, 1, 1, glass)
      if (x % 4 === 0) box(x, base - 8, 1, 4, light)
    }
  }
  oval(cx, sea + 1, r + 3, 6, red)
  const mesh = shade("#8ce4ff", "#fffbf5", "#ffdfc0")
  for (let j = -r; j < r * 0.84; j++) {
    const dx = Math.round(Math.sqrt(r * r - j * j))
    for (let k = -dx; k < dx; k++) {
      const glare = Math.max(0, 1 - Math.hypot(k / r + 0.38, j / r + 0.44))
      const shadow = 0.32 + (0.3 * j) / r + (0.28 * k) / r
      box(cx + k, cy + j, 1, 1, mix(mix(glass, ink, Math.max(0, shadow)), fabric, glare * 0.85))
    }
  }
  const rows = r < 20 ? 4 : 6,
    cols = r < 20 ? 5 : 8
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
  const podium = Math.round(cy + r * 0.8)
  oval(cx, podium + 1, r, 2, red)
  function behindLandmark(x: number, y: number) {
    return (
      (Math.abs(x - cx) <= r + 6 && y >= cy - r) ||
      (Math.abs(x - stadium) <= rx && y >= roof - rx * 0.38) ||
      (Math.abs(x - w / 2) <= 2.5 * bay + 2 && y >= eave - bay * 1.42)
    )
  }
  // Park trees follow the walkways, including the two nearer points of land.
  const park = randomSource()
  for (let x = 0; x < w; x += 4 + Math.floor(park() * 5)) {
    if (x >= parkEnd && x < cx + terrace) continue
    const edge = shoreline[x]
    if (edge - sea < 10) continue
    const size = 2 + Math.floor(park() * 4)
    const y = edge - 7 - size - Math.floor(park() * 4)
    box(x, y, 1, size + 2, ink)
    oval(x, y, size, size, mix(foliage, ink, 0.46))
    oval(x - 1, y - 1, size - 1, size - 1, mix(leaves, frost, roofSnow * 0.85))
  }
  // Short, angled rows of berths in the two coves.
  for (const fraction of [0.366, 0.652]) {
    const count = Math.max(1, Math.floor(w * 0.006))
    const start = Math.round(w * fraction)
    for (let i = 0; i < count; i++) {
      const x = start - i * 9,
        y = sea + 5 + i * 3
      line(x - 6, y + 1, x + 6, y - 3, rock)
      box(x, y - 10 - int(10), 1, 18, glass)
      box(x - 4, y - 2, 10, 2, neon)
      box(x - 3, y, 7, 1, ink)
      box(x - 1, y - 3, 4, 1, light)
    }
  }
  // Cache a mirrored strip per column at the local waterline. Only the
  // horizontal ripple displacement needs to change from frame to frame.
  reflection.translate(0, h - sea)
  reflection.scale(1, -1)
  for (let x = 0; x < w; x++) {
    const edge = shoreline[x]
    const height = h - edge
    reflection.drawImage(land.canvas, x, edge - height, 1, height, x, 0, 1, height)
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
    lights: lights.filter(([x, y]) => !behindLandmark(x, y)),
    behindLandmark,
    clouds,
    waves,
    shoreline,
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
