// Original 320 × 104 pixel scenes. Regenerate only when the drawings change.
import sharp from "sharp"

const ink = 0x101327,
  wood = 0xad5441,
  edge = 0xffb364,
  gold = 0xffcf65,
  paper = 0xffedc4,
  shadow = 0x482c40,
  teal = 0x65fada,
  blue = 0x5167aa
for (const room of ["projects", "awards", "tags", "chapters"]) {
  const [width, height] = room === "chapters" ? [96 * 7, 40] : [320, 104]
  let origin = 0
  const pixels = Buffer.alloc(width * height * 3)
  function dot(x, y, c) {
    x = origin + Math.round(x)
    y = Math.round(y)
    if (x >= 0 && x < width && y >= 0 && y < height) pixels.writeUIntBE(c, (y * width + x) * 3, 3)
  }
  function rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c)
  }
  function line(x, y, X, Y, c) {
    const n = Math.max(1, Math.abs(X - x), Math.abs(Y - y))
    for (let i = 0; i <= n; i++) dot(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, c)
  }
  function circle(x, y, r, c) {
    for (let i = -r; i <= r; i++) {
      const dx = Math.floor(Math.sqrt(r * r - i * i))
      rect(x - dx, y + i, 2 * dx + 1, 1, c)
    }
  }
  // One transparent strip for the chapter headings. Each cell is 96 × 40.
  if (room === "chapters") {
    const navy = 0x27344f,
      steel = 0x899ec0,
      coral = 0xff604b
    function star(x, y, c) {
      rect(x - 2, y, 5, 1, c)
      rect(x, y - 2, 1, 5, c)
    }
    for (let i = 0; i < 7; i++) {
      origin = i * 96
      star(11, 13, gold)
      star(83, 8, teal)
      star(77, 29, edge)
      rect(18, 34, 58, 2, navy)
    }
    // Waterfront Station
    origin = 0
    for (const x of [12, 45]) {
      rect(x, 10, 32, 20, steel)
      rect(x, 9, 32, 3, paper)
      rect(x, 13, 32, 10, navy)
      for (let j = 0; j < 4; j++) rect(x + j * 7 + 2, 15, 5, 6, teal)
      rect(x, 24, 32, 3, blue)
      rect(x, 27, 32, 2, gold)
      rect(x + 5, 30, 21, 3, ink)
      rect(x + 12, 13, 8, 15, paper)
      rect(x + 13, 14, 6, 8, navy)
      rect(x + 16, 14, 1, 14, steel)
    }
    for (let j = 0; j < 19; j++) rect(76, 11 + j, 2 + Math.floor(j / 4), 1, j < 11 ? navy : blue)
    rect(76, 25, 5, 2, paper)
    rect(5, 33, 85, 2, steel)
    rect(9, 36, 76, 1, blue)
    // Camera module and ribbon cable
    origin = 96
    rect(56, 13, 20, 12, edge)
    rect(66, 7, 9, 24, gold)
    rect(65, 6, 11, 4, steel)
    rect(21, 4, 40, 29, 0x137571)
    rect(22, 5, 38, 1, teal)
    for (const x of [24, 57]) for (const y of [8, 29]) circle(x, y, 1, gold)
    for (let j = 0; j < 5; j++) rect(24, 13 + j * 3, 6, 1, gold)
    rect(31, 8, 21, 21, navy)
    circle(41, 18, 10, steel)
    circle(41, 18, 8, ink)
    circle(41, 18, 5, blue)
    circle(39, 16, 2, teal)
    dot(44, 20, paper)
    // File folders
    origin = 192
    rect(24, 6, 18, 6, edge)
    rect(24, 10, 48, 22, wood)
    rect(28, 12, 41, 13, paper)
    for (let j = 0; j < 16; j++) rect(19 + Math.floor(j / 3), 17 + j, 48, 1, j < 2 ? gold : edge)
    rect(29, 22, 14, 3, paper)
    // Community
    origin = 288
    for (const [x, y, c] of [
      [31, 17, teal],
      [65, 17, coral],
      [48, 12, gold],
    ]) {
      circle(x, y, 7, c)
      circle(x, y + 14, 10, c)
      rect(x - 10, 31, 21, 7, 0)
      rect(x - 3, y - 1, 2, 2, ink)
      rect(x + 2, y - 1, 2, 2, ink)
    }
    // Vancouver floatplane
    origin = 384
    for (let j = 0; j < 3; j++) rect(6 + j * 4, 16 + j * 4, 15, 1, steel)
    rect(22, 10, 5, 10, coral)
    rect(22, 18, 51, 7, paper)
    rect(24, 23, 48, 3, coral)
    rect(49, 13, 14, 6, paper)
    rect(55, 14, 7, 4, blue)
    rect(35, 10, 36, 3, edge)
    for (let j = 0; j < 4; j++) rect(31 + j * 5, 19, 3, 2, navy)
    for (const x of [40, 58]) rect(x, 26, 2, 5, steel)
    rect(29, 30, 40, 3, paper)
    rect(74, 11, 1, 20, steel)
    rect(72, 19, 5, 4, coral)
    // Audio spectrum
    origin = 480
    for (let j = 0; j < 15; j++) {
      const v = 2 + Math.round(12 * Math.sin(j * 0.86) ** 2)
      rect(20 + 4 * j, 19 - v, 3, 2 * v, j < 5 ? teal : j < 10 ? gold : coral)
    }
    // Medal
    origin = 576
    for (let j = 0; j < 16; j++)
      for (const d of [-1, 1])
        rect(44 + d * (12 - Math.floor(j * 0.6)), 3 + j, 8, 1, d < 0 ? blue : coral)
    circle(48, 23, 12, wood)
    circle(48, 22, 11, gold)
    circle(48, 22, 8, edge)
    for (let j = -6; j <= 6; j++) {
      const d = Math.floor(5 / (Math.abs(j) + 1))
      rect(48 - d, 22 + j, d * 2 + 1, 1, paper)
    }
    const rgba = Buffer.alloc(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      const c = pixels.readUIntBE(i * 3, 3)
      if (c) rgba.writeUInt32BE(c * 256 + 255, i * 4)
    }
    await sharp(rgba, { raw: { width, height, channels: 4 } })
      .png({ palette: true })
      .toFile("content/assets/chapters.png")
    continue
  }

  for (const mode of ["night", "day"]) {
    const day = mode === "day"
    pixels.fill(0)
    let seed = 34
    const roll = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n)
    const prize = room === "awards"
    const sky = day
      ? prize
        ? [0xf4efe6, 0xeee4d6, 0xecd9bf, 0xf2d1a4, 0xf7c589, 0xfcd596]
        : [0xedf2f5, 0xdce9f2, 0xc7dfee, 0xddebe8, 0xf0e8d6, 0xf7e1bc]
      : prize
        ? [0x241831, 0x442442, 0x74364a, 0xb85450, 0xf68c51, 0xffc065]
        : [0x101833, 0x172651, 0x313c7f, 0x705591, 0xe07784, 0xffac80]
    for (let j = 0; j < 6; j++) rect(0, j * 11, 320, 12, sky[j])
    if (!day) {
      for (let i = 0; i < 170; i++) rect(roll(width), roll(52), 1, 1, roll(2) ? paper : blue)
    } else {
      // Advance RNG identically so silhouettes match between day and night.
      for (let i = 0; i < 170; i++) {
        roll(width)
        roll(52)
        roll(2)
      }
    }
    if (day) {
      circle(114, 37, 17, prize ? 0xffe4b3 : 0xfcf2d9)
      circle(114, 37, 11, prize ? 0xf6a953 : 0xffbe63)
    } else {
      circle(114, 37, 14, prize ? gold : paper)
      if (!prize) circle(119, 32, 12, sky[2])
    }
    const cloudColor = day ? 0xfdfaf1 : sky[4]
    for (let i = 0; i < 45; i++) rect(roll(width), 33 + roll(29), 3 + roll(27), 1, cloudColor)
    const ridgeBody = day ? 0x7a96b0 : 0x443d69
    const ridgeEdge = day ? 0xd9e6f0 : 0xad809d
    for (let x = 0; x < width; x++) {
      const y = 53 + Math.sin(x / 15) * 6 + Math.cos(x / 5) * 2 + roll(3)
      rect(x, y, 1, 45, ridgeBody)
      rect(x, y, 1, roll(4), ridgeEdge)
    }
    const towerBody = day ? 0x566d85 : 0x202341
    const towerLight = day ? 0x7a93ad : 0x353659
    for (let x = 0; x < width; x += 6) {
      const y = 48 + roll(28),
        w = 4 + roll(7)
      rect(x, y, w, 35, towerBody)
      rect(x, y, 2, 32, towerLight)
      for (let j = y + 2; j < 81; j += 3)
        for (let i = 1; i < w; i += 3)
          if (roll(4) === 0)
            rect(x + i, j, 2, 1, day ? (roll(3) ? 0xeaf4fa : 0xfff0cc) : roll(3) ? edge : teal)
    }
    const frameInk = day ? 0x283546 : ink
    const deskShadow = day ? 0x875544 : shadow
    const deskWood = day ? 0xc27756 : wood
    const deskEdge = day ? 0xf0be86 : edge
    for (const x of [43, 138, 258, 311]) {
      rect(x, 0, 6, 90, frameInk)
      rect(x + 6, 0, 1, 90, deskWood)
    }
    rect(0, 80, 320, 24, deskShadow)
    rect(0, 80, 320, 3, deskWood)
    rect(0, 81, 320, 1, deskEdge)
    for (let i = 0; i < 74; i++)
      rect(roll(320), 83 + roll(12), roll(24), 1, roll(2) ? deskWood : frameInk)
    rect(0, 96, 320, 8, frameInk)
    rect(0, 96, 320, 1, deskEdge)
    rect(0, 98, 320, 1, deskWood)
    function books(x, n) {
      const colors = [wood, blue, 0x35717d, 0x8b3858, 0xd88542]
      for (let i = 0; i < n; i++) {
        const y = 37 + roll(27),
          w = 6 + roll(7),
          c = colors[i % 5]
        rect(x, y, w, 85 - y, frameInk)
        rect(x + 1, y + 1, w - 2, 82 - y, c)
        rect(x + 1, y + 3, w - 2, 1, edge)
        rect(x + 1, 78, w - 2, 2, gold)
        rect(x + 3, y + 7, 2, 6, paper)
        x += w
      }
    }
    function plant(x) {
      for (let i = 0; i < 17; i++) {
        const u = x + roll(32) - 16,
          v = 38 + roll(28)
        line(x, 69, u, v, 0x2b8573)
        for (let j = 0; j < 7; j++)
          line(u, v + j, u + (u > x ? 1 : -1) * (6 - j), v + j - 3, i % 2 ? 0x31847c : 0x74be82)
      }
      rect(x - 9, 68, 18, 16, frameInk)
      rect(x - 8, 68, 16, 14, wood)
      rect(x - 8, 70, 5, 12, edge)
      rect(x - 10, 67, 20, 4, 0xde6540)
      rect(x - 10, 67, 20, 1, paper)
    }
    plant(82)
    if (prize) {
      for (const x of [150, 243]) {
        rect(x, 22, 49, 62, frameInk)
        rect(x + 2, 24, 45, 57, wood)
        rect(x + 4, 26, 41, 53, gold)
        rect(x + 5, 27, 39, 51, shadow)
        rect(x + 7, 29, 35, 47, paper)
        for (let j = 0; j < 6; j++) rect(x + 12 + roll(3), 41 + j * 3, 20 + roll(5), 1, 0x977366)
        rect(x + 14, 35, 21, 3, shadow)
        rect(x + 24, 64, 8, 10, 0xcf4b45)
        circle(x + 28, 64, 6, wood)
        circle(x + 28, 64, 4, gold)
      }
      for (const [x, y, s] of [
        [125, 43, 0.57],
        [219, 9, 1],
        [283, 52, 0.48],
      ]) {
        const r = (a, b, w, h, c) =>
          rect(x + Math.round(a * s), y + Math.round(b * s), Math.ceil(w * s), Math.ceil(h * s), c)
        for (const k of [-1, 1]) {
          circle(x + Math.round(19 * k * s), y + Math.round(21 * s), Math.floor(15 * s), gold)
          circle(
            x + Math.round(19 * k * s),
            y + Math.round(21 * s),
            Math.floor(11 * s),
            day ? 0xd9c2a3 : shadow,
          )
        }
        r(-19, 65, 38, 13, frameInk)
        r(-15, 66, 30, 7, wood)
        r(-10, 68, 20, 4, gold)
        r(-4, 39, 8, 21, edge)
        r(-3, 39, 3, 22, paper)
        r(-11, 59, 22, 5, gold)
        r(-15, 62, 30, 3, 0xc57737)
        for (let j = 0; j < 43; j++) {
          const a = Math.round(21 - 17 * (j / 43) ** 3)
          r(-a, 5 + j, 2 * a, 1, 0xc46b2b)
          r(-a + 2, 5 + j, a * 1.45, 1, gold)
          r(-a + 5, 5 + j, 3, 1, paper)
        }
        r(-23, 2, 46, 5, edge)
        r(-23, 2, 46, 2, paper)
        for (let k = -9; k <= 9; k++) {
          const d = 1 + Math.floor(6 / (1 + Math.abs(k)))
          r(-d, k + 23, 2 * d, 1, paper)
        }
      }
    } else if (room === "projects") {
      // Angled task lamp, ventilated CRT case and a tiny two-eyed desk robot.
      rect(106, 81, 25, 4, frameInk)
      for (let i = 0; i < 5; i++) {
        line(114 + i, 81, 96 + i, 44, frameInk)
        line(96 + i, 44, 124 + i, 18, frameInk)
      }
      line(114, 81, 96, 44, edge)
      line(96, 44, 124, 18, edge)
      circle(98, 44, 5, wood)
      circle(98, 44, 2, gold)
      circle(129, 26, 10, wood)
      circle(135, 30, 6, paper)
      for (let i = 0; i < 8; i++) line(120 + i, 34 + i, 137 + i, 17 + i, 0xf68041)
      rect(160, 15, 87, 65, frameInk)
      rect(162, 17, 82, 60, 0xb37969)
      rect(162, 17, 78, 55, 0xf5cc99)
      rect(162, 17, 78, 2, paper)
      rect(167, 22, 67, 44, shadow)
      rect(169, 24, 63, 40, 0x092539)
      for (let i = 0; i < 9; i++) {
        const start = 174 + (i % 4) * 3
        rect(start, 28 + i * 4, 9, 2, i % 3 ? teal : 0xfc8993)
        rect(start + 11, 28 + i * 4, 6 + roll(18), 2, i % 2 ? gold : 0x5b94cc)
      }
      rect(208, 59, 4, 3, teal)
      rect(225, 68, 6, 2, 0x56ce83)
      for (let i = 0; i < 8; i++) rect(171 + i * 3, 68, 2, 2, wood)
      rect(183, 78, 38, 6, shadow)
      rect(171, 82, 61, 3, frameInk)
      rect(160, 86, 75, 6, frameInk)
      rect(161, 85, 72, 5, 0xcf9373)
      for (let i = 0; i < 17; i++) rect(163 + i * 4, 86, 3, 2, paper)
      rect(264, 44, 2, 12, frameInk)
      circle(265, 43, 3, 0xff6142)
      rect(249, 52, 34, 22, frameInk)
      rect(251, 54, 30, 18, 0xf77b40)
      rect(254, 56, 24, 11, frameInk)
      for (let x of [258, 270]) rect(x, 58, 4, 6, teal)
      rect(256, 74, 20, 9, edge)
      rect(252, 82, 10, 4, frameInk)
      rect(269, 82, 10, 4, frameInk)
      rect(137, 70, 8, 10, paper)
      rect(123, 65, 18, 19, frameInk)
      rect(125, 66, 14, 16, teal)
      rect(125, 67, 14, 3, shadow)
    } else {
      books(112, 18)
    }
    const suffix = day ? "-day" : ""
    await sharp(pixels, { raw: { width, height, channels: 3 } })
      .png({ palette: true })
      .toFile("content/assets/" + room + "-room" + suffix + ".png")
  }
}
