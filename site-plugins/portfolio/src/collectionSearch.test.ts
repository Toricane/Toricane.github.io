import assert from "node:assert/strict"
import test from "node:test"
import { matchesCollectionText } from "./collectionSearch"

test("collection search matches partial, reordered, and abbreviated terms", () => {
  assert.ok(matchesCollectionText("Handy Andy ASL Robotic Hand", " Andy  HAND "))
  assert.ok(matchesCollectionText("JARVIS for the Visually Impaired", "jrvs imp"))
  assert.ok(matchesCollectionText("cell-safe", "CELL-S"))
  assert.ok(matchesCollectionText("cell-safe", "  "))
})

test("project names cannot match letters scattered across a description", () => {
  assert.equal(matchesCollectionText("Hardware and software systems", "handy andy"), false)
  assert.equal(matchesCollectionText("Handy robotics", "handy andy code"), false)
})
