import { landscape } from "./harbourLandscape"
// Render only while visible. The reflected scanlines sample the current harbour,
// so the traffic, signal lights and sky change the water without pixel readback.
export function mountHarbour() {
  const canvas = document.querySelector<HTMLCanvasElement>(".harbour-scene")
  const ctx = canvas?.getContext("2d", { alpha: false })
  if (!canvas || !ctx || canvas.dataset.ready) return
  const host = canvas.parentElement!
  const controls = host.querySelector<HTMLElement>(".harbour-controls")!

  const pause = controls.querySelector<HTMLButtonElement>("[data-motion]")!
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  let breach = -Infinity,
    nextBreach = 7500,
    target = 0.32
  let visible = false,
    playing = true,
    timer = 0,
    time = 0,
    last = 0,
    lightAt = 0
  let scene: ReturnType<typeof landscape>,
    w = 0,
    h = 0,
    boat = 0.58,
    direction = 1
  const events = new AbortController()
  const refresh = (now: number) => {
    const bounds = canvas.getBoundingClientRect()
    const title = host.querySelector("h1")!.getBoundingClientRect()
    const scaleX = w / Math.max(1, bounds.width),
      scaleY = h / Math.max(1, bounds.height)
    scene = landscape(
      w,
      h,
      now,
      new DOMRect(
        (title.left - bounds.left) * scaleX,
        (title.top - bounds.top) * scaleY,
        title.width * scaleX,
        title.height * scaleY,
      ),
    )
    lightAt = now
    host.dataset.sky = scene.daylight > 0.63 ? "bright" : "dim"
  }
  const draw = () => {
    const {
      winter,
      summer,
      spring,
      autumn,
      reflection,
      sky,
      land,
      trees,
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
    } = scene
    const calm = motion.matches
    const t = time / 1000
    function rect(x: number, y: number, a: number, b: number, c: string) {
      ctx!.fillStyle = c
      ctx!.fillRect(Math.floor(x), Math.floor(y), a, b)
    }
    ctx.drawImage(sky, 0, 0)
    for (const [x, y, offset] of stars) {
      if (x > w * 0.21 && x < w * 0.79 && y < h * 0.44) continue
      const shine = 0.6 + 0.4 * Math.sin(t * 1.4 + offset)
      ctx.globalAlpha = shine * night
      rect(x, y, 1, 1, "#fff5db")
      if (shine > 0.97 && offset < 1.9) {
        rect(x - 1, y, 3, 1, sun)
        rect(x, y - 1, 1, 3, sun)
      }
    }
    ctx.globalAlpha = 0.36 - 0.22 * night + 0.27 * winter
    for (const { x, y, puff, speed } of clouds) {
      const xx = ((x + speed * t) % (w + 124)) - 124
      if (y > h * 0.45 || xx < w * 0.12 - 100 || xx > w * 0.87)
        ctx.drawImage(puff, Math.floor(xx), y)
    }
    ctx.globalAlpha = 1
    ctx.drawImage(land, 0, 0)
    for (const [x, y] of lights)
      if (!calm && Math.sin(t * 0.82 + x * y) > 0.53) rect(x, y, 1, 1, city)

    if (!calm && t % 2 < 1) rect(tower, deck - 14, 1, 1, "#ff635e")
    for (let j = 0; j < 5; j++) {
      const x = w * (0.4 + ((t * 0.024 + j * 0.065) % 0.31))
      rect(x, road - 2, 4, 2, city)
      rect(x + 3, road - 2, 1, 1, sun)
    }
    // Small floatplane with wing struts and pontoons.
    const px = Math.floor((w * 0.1 + t * 9) % (w + 60)) - 30,
      py = Math.floor(h * 0.466 + 4 * Math.sin(t * 0.6))
    rect(px, py, 23, 3, ink)
    rect(px + 1, py - 4, 3, 5, ink)
    rect(px + 11, py - 3, 8, 4, ink)
    rect(px + 12, py - 2, 6, 2, light)
    rect(px + 5, py - 4, 15, 1, ink)
    rect(px + 3, py, 18, 1, "#ff854b")
    rect(px + 23, py - 2, 1, Math.floor(t * 10) % 2 ? 6 : 3, ink)
    rect(px + 8, py + 3, 1, 2, ink)
    rect(px + 17, py + 3, 1, 2, ink)
    rect(px + 5, py + 5, 16, 1, ink)
    reflection.drawImage(canvas, 0, sea - (h - sea), w, h - sea, 0, 0, w, h - sea)
    for (let y = 0; y < h - sea; y++) {
      const dx = Math.round((1 + y * 0.07) * (Math.sin(y * 0.9 + t * 2) + Math.cos(y * 4 - t)))
      rect(0, sea + y, w, 1, ink)
      ctx.drawImage(reflection.canvas, 0, h - sea - y - 1, w, 1, dx, sea + y, w, 1)
      ctx.globalAlpha = 0.32 + (0.55 * y) / (h - sea)
      rect(0, sea + y, w, 1, water)
      ctx.globalAlpha = 1
    }
    for (const [x, y, length, offset] of waves) {
      ctx.globalAlpha = 0.08 + 0.17 * (1 + Math.sin(t * 2 + offset))
      rect(
        x + Math.sin(offset + t) * 3,
        sea + y,
        length,
        1,
        Math.abs(x - sx) < length * 5 ? sun : offset < 0.5 ? light : rock,
      )
    }
    ctx.globalAlpha = 1
    // Dinghies cross the far side of the inlet in summer.
    if (summer > 0) {
      ctx.globalAlpha = summer * (1 - night * 0.7)
      for (let i = 0; i < 3; i++) {
        const mast = Math.floor((((i + 0.2) * (w + 30)) / 3 + t * (2 + i)) % (w + 30)) - 15
        const hull = sea + 5 + i * 3
        rect(mast - 6, hull, 14, 2, ink)
        rect(mast, hull - 18, 1, 18, light)
        for (let j = 1; j < 16; j++) {
          rect(mast + 1, hull - 17 + j, Math.ceil(j * 0.48), 1, sun)
          rect(
            mast - Math.ceil(j * 0.32) - 1,
            hull - 17 + j,
            Math.ceil(j * 0.32),
            1,
            i === 1 ? "#ff7547" : "#ffc554",
          )
        }
      }
      ctx.globalAlpha = 1
    }
    const x = Math.floor(w * boat),
      y = sea + Math.floor((h - sea) * 0.39 + Math.sin(t * 2))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(direction, 1)
    for (let j = 0; j < 14; j++) rect(-15 - ((j * 5 + t * 16) % 24), j % 4, 4, 1, rock)
    rect(-16, -4, 33, 4, ink)
    rect(-14, 0, 28, 1, ink)
    rect(-15, -5, 30, 2, "#ff6846")
    rect(-12, -10, 24, 5, "#ffe3bd")
    rect(-10, -13, 17, 3, ink)
    rect(-3, -16, 1, 3, ink)
    for (let i = -10; i < 12; i += 4) rect(i, -9, 3, 2, city)
    rect(13, -6, 2, 1, sun)
    rect(-3, -16, 1, 1, "#ff6846")
    ctx.restore()
    // The orca follows a ballistic arc, rotating along its velocity.
    // Clip the sprite at the waterline on entry and exit.
    const age = (time - breach) / 1500
    if (age >= 0 && age < 1.35) {
      const surfaceY = sea + Math.round((h - sea) * 0.64)
      const scale = w > 500 ? 1.35 : 1
      const distance = Math.min(84, w * 0.21)
      const center = target * w
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, w, surfaceY)
      ctx.clip()
      ctx.translate(
        Math.round(center + (age - 0.5) * distance),
        Math.round(surfaceY + 13 - 4 * age * (1 - age) * 43),
      )
      ctx.rotate(Math.atan2(172 * (2 * age - 1), distance))
      ctx.scale(scale, scale)
      const black = "#070d1d",
        white = "#fff9dd"
      // Flukes, tapered back, dorsal fin, eye patch and flipper.
      for (let j = 0; j < 7; j++) rect(-19 + j, -7 + j, 2, 14 - 2 * j, black)
      for (let i = -15; i <= 14; i++) {
        const radius = Math.round(6 * Math.sqrt(1 - ((i - 2) / 19) ** 2))
        const depth = Math.max(1, Math.min(radius, Math.floor((i + 18) * 0.42)))
        rect(i, -depth, 1, 2 * depth, black)
        if (i > 2) rect(i, depth - 2, 1, 2, white)
      }
      rect(15, -3, 2, 6, black)
      for (let i = 0; i < 9; i++) rect(-5, -13 + i, 1 + i, 1, black)
      rect(7, -3, 5, 2, white)
      rect(8, -4, 3, 1, white)
      rect(-8, -3, 3, 2, "#667487")
      for (let j = 0; j < 6; j++) rect(2 - j, 4 + j, 5, 1, black)
      ctx.restore()
      for (const start of [0.04, 0.91]) {
        const p = (age - start) * 2.4
        if (p < 0 || p > 1) continue
        for (let j = -12; j <= 12; j++) {
          const xx = center + (start - 0.5) * distance + j * p * 2.5
          const yy = surfaceY - 4 * p * (1 - p) * (4 + Math.abs(Math.sin(j * 46)) * 12)
          rect(xx, yy, 2, 2, white)
          rect(xx, surfaceY + (Math.abs(j) % 3), 3, 1, light)
        }
      }
    }
    ctx.drawImage(trees, 0, 0)
    // Deterministic paths keep the same flakes and leaves across light updates.
    if (!calm) {
      for (let i = 0; i < w * 0.42; i++) {
        const flake = i % 3 !== 0
        const strength = flake ? winter * winter : Math.max(spring, autumn)
        if (strength < 0.04) continue
        const phase = i * 2.39996
        const speed = 9 + ((i * 73) % 17)
        const y = (i * 83 + t * speed) % h
        const x =
          (i * 137 +
            t * speed * (flake ? 0.31 : 0.94) +
            Math.sin(phase + t * 1.8) * (flake ? 4 : 13) +
            w) %
          w
        if (x > w * 0.12 && x < w * 0.88 && y < h * 0.45) continue
        ctx.globalAlpha = strength * (0.48 + 0.12 * (i % 5))
        const color = flake
          ? "#f8fcff"
          : spring > autumn
            ? i % 2
              ? "#ff92b8"
              : "#ffe0ee"
            : i % 2
              ? "#ffb236"
              : "#e95e22"
        rect(x, y, flake ? 1 : 2, 1, color)
        if (!flake || i % 7 === 0) rect(x + Math.sin(phase + t * 3), y + 1, 1, 1, color)
      }
      ctx.globalAlpha = 1
    }
  }
  function tick() {
    const now = performance.now()
    const delta = Math.min(150, now - last) * (motion.matches ? 0.6 : 1)
    last = now
    time += delta
    if (Math.abs(Date.now() - lightAt) >= 10000) refresh(Date.now())
    boat += (direction * delta * 0.009) / w
    if (boat > 0.84 || boat < 0.16) direction = boat > 0.84 ? -1 : 1
    if (time >= nextBreach) {
      target = boat > 0.5 ? 0.3 : 0.7
      breach = time
      nextBreach = time + 26000 + Math.random() * 16000
    }
    draw()
    timer = window.setTimeout(tick, 1000 / (motion.matches ? 10 : 18))
  }
  function sync() {
    clearTimeout(timer)
    pause.setAttribute("aria-label", playing ? "Pause scene" : "Play scene")
    pause.title = playing ? "Pause scene" : "Play scene"
    pause
      .querySelector("path")!
      .setAttribute("d", playing ? "M2 1h4v12H2zm6 0h4v12H8z" : "M2 0l11 7-11 7z")
    if (visible && !document.hidden && playing) {
      last = performance.now()
      tick()
    }
  }
  function rebuild() {
    const height = canvas!.clientWidth < 650 ? 460 : 360
    const width = Math.max(
      174,
      Math.min(960, Math.round((height * canvas!.clientWidth) / Math.max(1, canvas!.clientHeight))),
    )
    if (width === w && height === h) return
    w = width
    h = height
    canvas!.width = w
    canvas!.height = h
    refresh(Date.now())
    draw()
  }
  const resize = new ResizeObserver(rebuild)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  pause.addEventListener(
    "click",
    () => {
      playing = !playing
      sync()
    },
    { signal: events.signal },
  )
  document.addEventListener("visibilitychange", sync, { signal: events.signal })
  rebuild()
  resize.observe(canvas)
  visibility.observe(canvas)
  controls.hidden = false
  canvas.dataset.ready = "true"
  return () => {
    events.abort()
    clearTimeout(timer)
    resize.disconnect()
    visibility.disconnect()
    delete canvas.dataset.ready
  }
}
