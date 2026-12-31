import assert from "node:assert/strict"
import test from "node:test"
import {
  collectionCompletion,
  matchesCollectionText,
  normalizeProjectSearch,
  projectSearch,
  type ProjectSearchFields,
} from "./collectionSearch"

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

test("project search favors title and topic matches and can match published body text", () => {
  const rank = projectSearch("xreal captions")
  const distant: ProjectSearchFields = ["glasses", "", "wearable research", "captions on xreal one"]
  const exact: ProjectSearchFields = ["xreal captions", "", "", ""]
  assert.ok(rank("unrelated-entry", exact)! > rank("prototype", distant)!)
  assert.equal(rank("no-captions", ["prototype", "", "", "xreal glasses"]), undefined)
  assert.equal(
    normalizeProjectSearch("Itémon, cell-safe and Québec"),
    "itemon cell safe and quebec",
  )
  assert.ok(projectSearch("jrvs imp")("project", ["jarvis for the visually impaired", "", "", ""]))
})

test("curated search phrases point to supported projects without matching unrelated text", () => {
  const empty: ProjectSearchFields = ["", "", "", ""]
  const cases = [
    ["assistive tech", "jarvis-for-the-visually-impaired"],
    ["XREAL captions", "hack-the-north-deaf-leppard"],
    ["google authentication", "hack-for-youth-timecraft-1st-place"],
    ["show me projects with actual users", "buildplate"],
    ["real users", "forgex-trading"],
  ]
  for (const [query, slug] of cases) {
    const rank = projectSearch(query)
    assert.ok(rank(slug, empty), query)
    assert.equal(rank("unrelated", empty), undefined, query)
  }
  assert.equal(
    projectSearch("assistive tech mars")("jarvis-for-the-visually-impaired", empty),
    undefined,
  )
})

test("inline completion offers the highest-ranked useful word from the first letter", () => {
  const aliases = ["assistive tech", "assistive technology", "class valedictorian"]
  assert.equal(collectionCompletion("assistive te", aliases), "ch")
  assert.equal(collectionCompletion("Class", aliases), " valedictorian")
  assert.equal(collectionCompletion("Class ", aliases), "valedictorian")
  assert.equal(collectionCompletion("Class val", ["Class Valedictorian"]), "edictorian")
  assert.equal(collectionCompletion("assistive tech", aliases), "")
  assert.equal(collectionCompletion("CL", aliases), "ass")
  assert.equal(collectionCompletion("top ", ["Top Science Student", "Top French Award"]), "Science")
  assert.equal(collectionCompletion("jo", ["wildfire journey story"]), "urney")
  assert.equal(collectionCompletion("class, ", aliases), "")
})

test("first letters favor titles and interest prefixes bring in subject-matter matches", () => {
  const firstLetter = projectSearch("j")
  assert.ok(firstLetter("jarvis", ["jarvis for the visually impaired", "", "", ""])!)
  assert.ok(
    firstLetter("jarvis", ["jarvis for the visually impaired", "", "", ""])! >
      firstLetter("journey", ["wildfire journey story", "", "", ""])!,
  )
  const embedded = projectSearch("emb")
  const conceptual = embedded("motor", ["motor speed controller", "", "", ""], ["embedded"])
  const literal = embedded("survey", ["survey analysis", "embeddings", "", ""])
  assert.ok(literal)
  assert.ok(conceptual! > literal)
})

test("partial aliases add likely matches without excluding ordinary word prefixes", () => {
  const blank: ProjectSearchFields = ["", "", "", ""]
  const actual = projectSearch("actual u")
  assert.ok(actual("buildplate", blank))
  assert.ok(actual("forgex-trading", blank))
  assert.ok(projectSearch("assistive te")("jarvis-for-the-visually-impaired", blank))
  const google = projectSearch("Google au")
  const intent = google("hack-for-youth-timecraft-1st-place", blank)
  const literal = google("calendai", ["calendai", "", "", "google authentication setup"])
  assert.ok(literal)
  assert.ok(intent! > literal)
  assert.equal(projectSearch("actual z")("buildplate", blank), undefined)
  assert.equal(projectSearch("goo")("hack-for-youth-timecraft-1st-place", blank), undefined)
})
