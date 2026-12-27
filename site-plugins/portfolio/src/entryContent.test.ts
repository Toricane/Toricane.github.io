import assert from "node:assert/strict"
import test from "node:test"
import type { Element, Root } from "hast"
import { extractProjectActions, hasLinksSection } from "./entryContent"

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
