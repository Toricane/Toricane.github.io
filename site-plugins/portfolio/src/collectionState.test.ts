import assert from "node:assert/strict"
import { test } from "node:test"
import { adjacentEntry, collectionUrl, readCollectionState } from "./collectionState"

test("shared collection links round trip filters, sort and view without losing other URL state", () => {
  const state = {
    view: "timeline" as const,
    sort: "date" as const,
    query: "AI & hardware",
    highlights: "featured" as const,
    tags: ["robotics", "embedded-systems"],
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
    readCollectionState(new URLSearchParams("view=broken&sort=wrong&tag=&highlights=no")),
    {
      view: "gallery",
      sort: "significance",
      query: "",
      highlights: "all",
      tags: [],
    },
  )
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
