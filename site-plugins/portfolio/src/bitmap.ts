// Original bitmap lettering, emitted as two scalable paths at build time.
const letters: Record<string, number[]> = {
  m: [0, 0, 246, 255, 219, 219, 219, 219, 219],
  A: [12, 30, 51, 51, 63, 63, 51, 51, 51],
  o: [0, 0, 30, 63, 51, 51, 51, 63, 30],
  e: [0, 0, 30, 63, 51, 63, 48, 63, 30],
  c: [0, 0, 30, 63, 48, 48, 48, 63, 30],
  d: [3, 3, 31, 63, 51, 51, 51, 63, 31],
  T: [63, 63, 12, 12, 12, 12, 12, 12, 12],
  g: [0, 0, 31, 63, 51, 51, 51, 63, 31, 3, 30],
  b: [48, 48, 62, 63, 51, 51, 51, 63, 62],
  u: [0, 0, 51, 51, 51, 51, 51, 63, 31],

  P: [62, 63, 51, 51, 63, 62, 48, 48, 48],
  r: [0, 0, 27, 31, 24, 24, 24, 24, 24],
  a: [0, 0, 30, 31, 3, 31, 51, 63, 31],
  j: [3, 0, 7, 7, 3, 3, 3, 3, 3, 27, 30],
  w: [0, 0, 99, 99, 99, 107, 127, 62, 54],
  l: [12, 12, 12, 12, 12, 12, 12, 15, 7],
  s: [0, 0, 31, 63, 48, 30, 3, 63, 62],
  h: [48, 48, 62, 63, 51, 51, 51, 51, 51],
  n: [0, 0, 62, 63, 51, 51, 51, 51, 51],
  t: [12, 12, 31, 31, 12, 12, 12, 15, 7],
}

export function bitmap(word: string) {
  let left = 0,
    path = ""
  for (const char of word) {
    if (char === " ") {
      left += 4
      continue
    }
    const rows = letters[char]
    const width = Math.max(...rows).toString(2).length
    rows.forEach((row, y) => {
      for (let x = 0; x < width; x++)
        if (row & (1 << (width - x - 1))) path += "M" + (left + x) + " " + y + "h1v1h-1z"
    })
    left += width + 1
  }
  return { path, width: left - 1 }
}
