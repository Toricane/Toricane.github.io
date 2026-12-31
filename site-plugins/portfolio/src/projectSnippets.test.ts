import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import { fromHtml } from "hast-util-from-html"
import { unified } from "unified"
import remarkParse from "remark-parse"
import { hideContentDebt } from "./contentDebt"
import { collectProjectDiscovery } from "./projectDiscovery"
import { findProjectSnippet, highlightSearchText, type ProjectSnippet } from "./projectSnippets"

function snippetText(snippet: ProjectSnippet | null): string {
  return snippet?.segments.map((segment) => segment.text).join("") ?? ""
}

function matchedParts(snippet: ProjectSnippet | null): string[] {
  return snippet?.segments.filter((segment) => segment.match).map((segment) => segment.text) ?? []
}

function markdownBodyPassages(fileName: string): {
  title: string
  from: string
  description: string
  tags: string[]
  outcome: string
  role: string
  passages: string[]
} {
  const filePath = path.resolve(import.meta.dirname, "../../../content/projects", fileName)
  const raw = fs.readFileSync(filePath, "utf8")
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  assert.ok(match, fileName)
  const [, yaml, body] = match
  const field = (key: string) => {
    const line = yaml.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? ""
    return line.replace(/^"(.*)"$/, "$1")
  }
  const tagsMatch = yaml.match(/^tags:\r?\n((?:\s+-\s+.+\r?\n?)*)/m)?.[1] ?? ""
  const tags = [...tagsMatch.matchAll(/^\s+-\s+(.+)$/gm)].map((m) => m[1].trim())

  const mdTree = unified().use(remarkParse).parse(body) as Parameters<typeof hideContentDebt>[0]
  hideContentDebt(mdTree)

  // Convert cleaned markdown blocks to lightweight HTML for collectProjectDiscovery.
  const htmlBlocks: string[] = []
  const nodeText = (node: { value?: string; children?: unknown[] }): string =>
    typeof node.value === "string"
      ? node.value
      : Array.isArray(node.children)
        ? node.children.map((child) => nodeText(child as { value?: string; children?: unknown[] })).join("")
        : ""
  for (const child of (mdTree.children ?? []) as Array<{
    type: string
    depth?: number
    value?: string
    children?: unknown[]
  }>) {
    if (child.type === "heading") {
      htmlBlocks.push(`<h${child.depth ?? 2}>${nodeText(child)}</h${child.depth ?? 2}>`)
    } else if (child.type === "paragraph") {
      htmlBlocks.push(`<p>${nodeText(child)}</p>`)
    } else if (child.type === "list") {
      const items = ((child.children ?? []) as Array<{ children?: unknown[] }>)
        .map((item) => `<li>${nodeText(item)}</li>`)
        .join("")
      htmlBlocks.push(`<ul>${items}</ul>`)
    }
  }
  const discovery = collectProjectDiscovery(fromHtml(htmlBlocks.join("\n"), { fragment: true }))
  const outcome = field("outcome")
  const role = field("role")
  return {
    title: field("title"),
    from: field("from"),
    description: field("description"),
    tags,
    outcome,
    role,
    passages: [...new Set([...discovery.passages, outcome, role].filter(Boolean))],
  }
}

test("empty search, single-character input, and obvious visible card matches stay clean", () => {
  const passages = [
    "Flask handles Google authentication and API integration.",
    "During my time at Buildplate, users created 83 profiles and published 66 portfolios.",
  ]
  const visible =
    "TimeCraft (1st Place) Hack For Youth Conversational Google Calendar scheduler built solo in six hours with Flask and Groq JSON actions. hackathon Winner In-Person"

  assert.equal(
    findProjectSnippet({ query: "", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({ query: "   ", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({ query: "g", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({ query: "timecraft", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({ query: "google calendar", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({ query: "flask groq", slug: "hack-for-youth-timecraft-1st-place", visibleText: visible, passages }),
    null,
  )
  assert.equal(
    findProjectSnippet({
      query: "jrvs imp",
      slug: "jarvis-for-the-visually-impaired",
      visibleTitle: "JARVIS for the Visually Impaired",
      visibleText: "JARVIS for the Visually Impaired Independent / TKS AI Edge C++ Embedded",
      passages: ["I won a $1,000 Ingenious+ Regional Award grant."],
    }),
    null,
  )
})

test("actual users surfaces Buildplate and ForgeX adoption numbers with context", () => {
  const buildplate = markdownBodyPassages("buildplate.md")
  const buildplateVisible = [
    buildplate.title,
    buildplate.from,
    buildplate.description,
    ...buildplate.tags,
  ].join(" ")

  for (const query of ["actual users", "real users", "show me projects with actual users", "actual u"]) {
    const snippet = findProjectSnippet({
      query,
      slug: "buildplate",
      visibleTitle: buildplate.title,
      visibleText: buildplateVisible,
      passages: buildplate.passages,
    })
    assert.ok(snippet, query)
    assert.match(snippetText(snippet), /83 profiles and published 66 portfolios/)
    assert.deepEqual(matchedParts(snippet), ["users"])
  }

  const forgex = markdownBodyPassages("forgex-trading.md")
  const forgexVisible = [forgex.title, forgex.from, forgex.description, ...forgex.tags].join(" ")
  const forgexSnippet = findProjectSnippet({
    query: "actual users",
    slug: "forgex-trading",
    visibleTitle: forgex.title,
    visibleText: forgexVisible,
    passages: forgex.passages,
  })
  assert.ok(forgexSnippet)
  assert.match(snippetText(forgexSnippet), /more than 150 users/)
  assert.deepEqual(matchedParts(forgexSnippet), ["users"])
})

test("dithering surfaces the portfolio footer ordered dithering technique", () => {
  const site = markdownBodyPassages("this-website.md")
  const visible = [site.title, site.from, site.description, ...site.tags].join(" ")
  const snippet = findProjectSnippet({
    query: "dithering",
    slug: "this-website",
    visibleTitle: site.title,
    visibleText: visible,
    passages: site.passages,
  })
  assert.ok(snippet)
  const text = snippetText(snippet)
  assert.match(text, /footer pairs that procedural skyline.*ordered dithering/i)
  assert.ok(text.length <= 156, text)
  assert.deepEqual(matchedParts(snippet), ["dithering"])
})

test("google authentication surfaces TimeCraft with merged phrase highlight", () => {
  const timecraft = markdownBodyPassages("hack-for-youth-timecraft-1st-place.md")
  const visible = [
    timecraft.title,
    timecraft.from,
    timecraft.description,
    ...timecraft.tags,
  ].join(" ")

  for (const query of ["google authentication", "google au"]) {
    const snippet = findProjectSnippet({
      query,
      slug: "hack-for-youth-timecraft-1st-place",
      visibleTitle: timecraft.title,
      visibleText: visible,
      passages: timecraft.passages,
    })
    assert.ok(snippet, query)
    assert.equal(snippetText(snippet), "Flask handles Google authentication and API integration.")
    assert.deepEqual(matchedParts(snippet), ["Google authentication"])
  }
})

test("never invents quotes or exposes hidden placeholders, comments, or gallery captions", () => {
  const mdTree = unified()
    .use(remarkParse)
    .parse(
      `## Overview

Built a clean dashboard for sensors.

## Reflection

> [Replace with: hidden secret reflection token]

## Gallery

![Hidden gallery caption with secretwidget](/assets/tab-panels/demo.webp)

<!-- private source note with unpublishedkeyword -->
`,
    ) as Parameters<typeof hideContentDebt>[0]
  hideContentDebt(mdTree)

  const tree = fromHtml(
    `<h2>Overview</h2>
    <p>Built a clean dashboard for sensors. <!-- private unpublishedkeyword --></p>
    <h2>Gallery</h2>
    <p>Hidden gallery caption with secretwidget.</p>`,
    { fragment: true },
  )
  const discovery = collectProjectDiscovery(tree)

  for (const hiddenQuery of ["unpublishedkeyword", "secretwidget", "hidden secret reflection"]) {
    assert.equal(
      findProjectSnippet({
        query: hiddenQuery,
        slug: "sensor-dashboard",
        visibleText: "Sensor Dashboard",
        passages: discovery.passages,
      }),
      null,
      hiddenQuery,
    )
  }

  // Intent phrase with no literal word in published text does not fabricate a quote.
  assert.equal(
    findProjectSnippet({
      query: "assistive tech",
      slug: "jarvis-for-the-visually-impaired",
      visibleText: "JARVIS for the Visually Impaired",
      passages: ["I wired a Raspberry Pi and camera on a hat."],
    }),
    null,
  )
})

test("highlightSearchText highlights matching title and description words cleanly", () => {
  assert.equal(highlightSearchText("Buildplate", ""), null)
  assert.equal(highlightSearchText("Buildplate", "   "), null)
  assert.equal(highlightSearchText("Buildplate", "b"), null)

  const exact = highlightSearchText("Buildplate", "buildplate")
  assert.deepEqual(exact, [{ text: "Buildplate", match: true }])

  const merged = highlightSearchText(
    "Conversational Google Calendar scheduler built solo in six hours with Flask and Groq JSON actions.",
    "google calendar",
  )
  assert.ok(merged)
  assert.deepEqual(
    merged.filter((s) => s.match).map((s) => s.text),
    ["Google Calendar"],
  )
  assert.equal(
    merged.map((s) => s.text).join(""),
    "Conversational Google Calendar scheduler built solo in six hours with Flask and Groq JSON actions.",
  )

  const abbrev = highlightSearchText("JARVIS for the Visually Impaired", "jrvs imp", {
    abbreviate: true,
  })
  assert.ok(abbrev)
  assert.deepEqual(
    abbrev.filter((s) => s.match).map((s) => s.text),
    ["JARVIS", "Impaired"],
  )

  const accented = highlightSearchText("Itémon (2nd Place)", "itemon")
  assert.ok(accented)
  assert.deepEqual(
    accented.filter((s) => s.match).map((s) => s.text),
    ["Itémon"],
  )
})
