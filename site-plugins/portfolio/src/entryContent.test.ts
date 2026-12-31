import assert from "node:assert/strict"
import test from "node:test"
import type { Element, Root } from "hast"
import {
  extractProjectActions,
  extractYouTubeVideo,
  hasLinksSection,
  splitEmbeddedVideoAction,
} from "./entryContent"

function element(tagName: string, text: string, id?: string): Element {
  return { type: "element", tagName, properties: { id }, children: [{ type: "text", value: text }] }
}

function link(label: string, href: string): Element {
  return { ...element("a", label), properties: { href } }
}

function item(anchor: Element): Element {
  return { type: "element", tagName: "li", properties: {}, children: [anchor] }
}

test("renders the strongest project actions before the story and keeps secondary references in place", () => {
  const [event, repository, website, demo, related, secondDemo, devpost] = [
    link("Hackathon Website", "https://example.org/events"),
    link("GitHub", "https://github.com/example/sample"),
    link("Website", "https://project.example.org/"),
    link("Demo video", "https://youtu.be/demo"),
    link("Related demo", "/projects/another"),
    link("Second demo", "https://youtu.be/another"),
    link("Devpost", "https://devpost.com/software/sample"),
  ]
  const source: Root = {
    type: "root",
    children: [
      element("h2", "Overview", "overview"),
      element("p", "Context"),
      element("h2", "Links", "links"),
      {
        type: "element",
        tagName: "ul",
        properties: {},
        children: [event, repository, website, demo, related, secondDemo, devpost].map(item),
      },
      element("h3", "Related resources"),
      element("p", "Further reading"),
      element("h2", "Gallery", "gallery"),
      element("p", "Photos"),
    ],
  }
  const rendered = structuredClone(source)
  assert.deepEqual(extractProjectActions(rendered), [website, demo, repository])
  assert.deepEqual(rendered.children, [
    ...source.children.slice(0, 3),
    {
      type: "element",
      tagName: "ul",
      properties: {},
      children: [event, related, secondDemo, devpost].map(item),
    },
    ...source.children.slice(4),
  ])
  assert.equal((source.children[3] as Element).children.length, 7)
})

test("an artifact-only links section is removed from the HTML body without leaving an empty heading", () => {
  const report = link("Final lab report (PDF, 68 pages)", "../assets/report.pdf")
  const overview = element("h2", "Overview", "overview")
  const tree: Root = {
    type: "root",
    children: [
      overview,
      element("h2", "Links", "links"),
      { type: "text", value: "\n" },
      {
        type: "element",
        tagName: "ul",
        properties: {},
        children: [item(report), { type: "text", value: "\n" }],
      },
    ],
  }
  assert.deepEqual(extractProjectActions(tree), [report])
  assert.deepEqual(tree.children, [overview])
  assert.equal(hasLinksSection(tree), false)
  assert.deepEqual(extractProjectActions(tree), [])
})

test("hasLinksSection detects remaining links and ignores missing or empty links headings", () => {
  const withLinks: Root = {
    type: "root",
    children: [
      element("h2", "Overview", "overview"),
      element("h2", "Links", "links"),
      {
        type: "element",
        tagName: "ul",
        properties: {},
        children: [item(link("Reference", "https://example.org/ref"))],
      },
    ],
  }
  assert.equal(hasLinksSection(withLinks), true)

  const emptyLinks: Root = {
    type: "root",
    children: [
      element("h2", "Links", "links"),
      { type: "text", value: "\n" },
      { type: "element", tagName: "ul", properties: {}, children: [] },
    ],
  }
  assert.equal(hasLinksSection(emptyLinks), false)

  const withoutLinks: Root = {
    type: "root",
    children: [element("h2", "Overview", "overview"), element("p", "Summary")],
  }
  assert.equal(hasLinksSection(withoutLinks), false)
})

test("promotes the semester timetable link without duplicating it", () => {
  const timetable = link("Open timetable", "https://example.org/schedule")
  const tree: Root = {
    type: "root",
    children: [
      element("h2", "Links", "links"),
      { type: "element", tagName: "ul", properties: {}, children: [item(timetable)] },
    ],
  }
  assert.deepEqual(extractProjectActions(tree), [timetable])
  assert.equal(hasLinksSection(tree), false)
})

test("removes an empty links heading even when trailing HTML comments remain", () => {
  const demo = link("Watch demo", "https://youtu.be/tpppwLaiaT0")
  const overview = element("h2", "Overview", "overview")
  const tree: Root = {
    type: "root",
    children: [
      overview,
      element("h2", "Links", "links"),
      { type: "text", value: "\n" },
      {
        type: "element",
        tagName: "ul",
        properties: {},
        children: [item(demo), { type: "text", value: "\n" }],
      },
      { type: "text", value: "\n" },
      { type: "comment", value: " Sources: linkedin_export/projects.md " },
    ],
  }
  const promoted = extractProjectActions(tree)
  assert.deepEqual(promoted, [demo])
  assert.deepEqual(tree.children, [overview])
  assert.equal(hasLinksSection(tree), false)
})

test("extracts embeddable YouTube demos and valedictorian speech without leaving duplicate actions", () => {
  const website = link("Website", "https://project.example.org/")
  const demo = link("Watch demo", "https://youtu.be/tpppwLaiaT0")
  const github = link("GitHub", "https://github.com/example/sample")
  const speech = link("Valedictorian speech", "https://youtu.be/u0_sOrrn7fo")
  const badId = link("Demo video", "https://youtu.be/short")
  const other = link("Demo video", "https://vimeo.com/123456789")

  assert.deepEqual(extractYouTubeVideo(demo), {
    id: "tpppwLaiaT0",
    href: "https://youtu.be/tpppwLaiaT0",
    label: "Watch demo",
    kind: "demo",
  })
  assert.deepEqual(extractYouTubeVideo(speech), {
    id: "u0_sOrrn7fo",
    href: "https://youtu.be/u0_sOrrn7fo",
    label: "Valedictorian speech",
    kind: "speech",
  })
  assert.equal(extractYouTubeVideo(badId), null)
  assert.equal(extractYouTubeVideo(other), null)
  assert.equal(extractYouTubeVideo(website), null)

  const split = splitEmbeddedVideoAction([website, demo, github])
  assert.equal(split.video?.id, "tpppwLaiaT0")
  assert.deepEqual(split.actions, [website, github])
})
