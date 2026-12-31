import assert from "node:assert/strict"
import { test } from "node:test"
import {
  adjacentEntry,
  collectionUrl,
  projectFocusUrl,
  readCollectionState,
  type CollectionState,
} from "./collectionState"

test("shared collection links round trip filters, sort and view without losing other URL state", () => {
  const state: CollectionState = {
    view: "timeline",
    sort: "date",
    query: "AI & hardware",
    highlights: "featured",
    tags: ["robotics", "embedded-systems"],
    focus: "embedded",
    evidence: ["video", "source"],
  }
  const href = collectionUrl("https://example.com/projects/?campaign=hello#archive", state)
  const url = new URL(href, "https://example.com")
  assert.equal(url.searchParams.get("campaign"), "hello")
  assert.equal(url.hash, "#archive")
  assert.deepEqual(readCollectionState(url.searchParams), state)
  assert.equal(
    collectionUrl(url.href, readCollectionState(new URLSearchParams())),
    "/projects/?campaign=hello#archive",
  )
})

test("invalid view/sort values fall back to defaults and empty tags are ignored", () => {
  assert.deepEqual(
    readCollectionState(
      new URLSearchParams("view=broken&sort=wrong&tag=&highlights=no&focus=unknown&evidence=no"),
    ),
    {
      view: "gallery",
      sort: "significance",
      query: "",
      highlights: "all",
      tags: [],
    },
  )
})

test("evidence is validated and deduplicated and home interest links preserve other state", () => {
  const state = readCollectionState(
    new URLSearchParams("focus=data&evidence=report&evidence=report&evidence=video&evidence=bad"),
  )
  assert.equal(state.focus, "data")
  assert.deepEqual(state.evidence, ["report", "video"])
  const home = "https://example.com/?campaign=hello#selected-projects"
  assert.equal(projectFocusUrl(home, "data"), "/?campaign=hello&focus=data#selected-projects")
  assert.equal(projectFocusUrl(home.replace("campaign", "focus")), "/#selected-projects")
})

test("shared tag links normalize topics and preserve legacy combined highlights", () => {
  const state = readCollectionState(
    new URLSearchParams("q=maker&tag=Robotics&tag=robotics&tag=Data+Analysis&highlights=1"),
  )
  assert.equal(state.query, "maker")
  assert.equal(state.highlights, "highlights")
  assert.deepEqual(state.tags, ["robotics", "data-analysis"])
  assert.equal(
    collectionUrl("https://example.com/projects/?tag=robotics", state),
    "/projects/?q=maker&highlights=1&tag=robotics&tag=data-analysis",
  )
})

test("modal neighbors follow the supplied visible order and stop at both boundaries", () => {
  const entries = [{ href: "/projects/c" }, { href: "/projects/a" }]
  assert.equal(adjacentEntry(entries, "/projects/c", 1), entries[1])
  assert.equal(adjacentEntry(entries, "/projects/a", -1), entries[0])
  assert.equal(adjacentEntry(entries, "/projects/c", -1), undefined)
  assert.equal(adjacentEntry(entries, "/projects/a", 1), undefined)
  assert.equal(adjacentEntry(entries, "/projects/filtered-out", 1), undefined)
})
