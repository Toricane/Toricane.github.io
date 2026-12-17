import assert from "node:assert/strict"
import { test } from "node:test"
import { harbourLight } from "./harbourLight"

test("Vancouver gets longer days and higher noon sun in summer", () => {
  const summer = harbourLight(Date.UTC(2026, 5, 21, 20))
  const winter = harbourLight(Date.UTC(2026, 11, 21, 20))
  assert.ok(summer.elevation > 63 && summer.elevation < 65)
  assert.ok(winter.elevation > 16 && winter.elevation < 19)
  assert.ok(harbourLight(Date.UTC(2026, 5, 21, 14)).elevation > 0)
  assert.ok(harbourLight(Date.UTC(2026, 11, 21, 14)).elevation < 0)
  assert.ok(winter.snow > summer.snow)
  assert.equal(new Set([0, 3, 6, 9].map((m) => harbourLight(Date.UTC(2026, m, 10)).leaves)).size, 4)
})

test("sunset blends through intermediate colours", () => {
  const colours = new Set<string>()
  let previous = 1
  for (let i = 0; i < 120; i++) {
    const { sky, daylight } = harbourLight(Date.UTC(2026, 5, 22, 3, 15 + i))
    assert.ok(daylight <= previous)
    previous = daylight
    for (const c of sky) assert.match(c, /^#[0-9a-f]{6}$/)
    colours.add(sky.join())
  }
  assert.ok(colours.size > 50)
  assert.equal(previous, 0)
})

test("light and foliage are continuous across UTC year boundaries", () => {
  const midnight = Date.UTC(2027, 0, 1)
  const a = harbourLight(midnight - 1),
    b = harbourLight(midnight)
  assert.deepEqual(a.sky, b.sky)
  assert.equal(a.leaves, b.leaves)
  assert.ok(Math.abs(a.elevation - b.elevation) < 0.001)
})

test("the harbour has distinct day and night skies in all four seasons", () => {
  for (const hour of [8, 20]) {
    const [winter, spring, summer, autumn] = [0, 3, 6, 9].map((month) =>
      harbourLight(Date.UTC(2026, month, month === 9 ? 18 : 10, hour)),
    )
    assert.equal(new Set([winter, spring, summer, autumn].map((light) => light.sky[1])).size, 4)
    assert.ok(
      winter.winter > 0.95 && spring.spring > 0.9 && summer.summer > 0.95 && autumn.autumn > 0.95,
    )
    assert.ok(winter.snow > spring.snow && spring.snow > summer.snow)
  }
})
