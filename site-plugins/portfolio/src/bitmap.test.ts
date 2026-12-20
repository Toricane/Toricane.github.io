import test from "node:test"
import assert from "node:assert/strict"
import { bitmap, canRenderBitmap } from "./bitmap"

test("bitmap renders exact pixel geometry for known glyphs", () => {
  const dash = bitmap("-")
  assert.equal(dash.width, 5)
  assert.equal(
    dash.path,
    [4, 5].flatMap((y) => [0, 1, 2, 3, 4].map((x) => `M${x} ${y}h1v1h-1z`)).join(""),
  )

  const tee = bitmap("T")
  assert.equal(tee.width, 6)
  assert.equal((tee.path.match(/h1v1h-1z/g) ?? []).length, 26)
  assert.ok(tee.path.startsWith("M0 0h1v1h-1zM1 0h1v1h-1z"))
  assert.ok(tee.path.endsWith("M2 8h1v1h-1zM3 8h1v1h-1z"))
})

test("bitmap preserves exact widths for core landmark titles", () => {
  const expected: Record<string, number> = {
    Prajwal: 45,
    Prashanth: 60,
    "About me": 53,
    "Selected projects": 109,
    Projects: 52,
    Awards: 41,
    Tags: 27,
    Hackathon: 61,
  }
  for (const [word, expectedWidth] of Object.entries(expected)) {
    const { path, width } = bitmap(word)
    assert.equal(width, expectedWidth, `width mismatch for "${word}"`)
    assert.ok(path.startsWith("M"), `expected SVG path for "${word}"`)
  }
})

test("canRenderBitmap distinguishes supported ASCII from unsupported text", () => {
  assert.equal(
    canRenderBitmap(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 -+/&.'!?#:()",
    ),
    true,
  )
  assert.equal(canRenderBitmap("AI · Robotics"), false)
  assert.equal(canRenderBitmap("Café"), false)
  assert.equal(canRenderBitmap("   "), false)
})
