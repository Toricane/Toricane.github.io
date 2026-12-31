import assert from "node:assert/strict"
import { test } from "node:test"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { VFile } from "vfile"
import { render } from "preact-render-to-string"
import type { BuildCtx, FullSlug, ProcessedContent } from "@quartz-community/types"
import {
  MIN_INDEXABLE_TAG_ENTRIES,
  buildSitemapXml,
  collectTagEntryCounts,
  createSitemapEmitter,
  isIndexablePage,
  robotsMetaContent,
  type SitemapPageData,
} from "./sitemap"

function makeContent(
  slug: string,
  frontmatter: Record<string, unknown> = {},
  extra: Record<string, unknown> = {},
): ProcessedContent {
  const file = new VFile("")
  file.data = {
    ...extra,
    slug: slug as FullSlug,
    frontmatter: { title: slug, ...frontmatter },
  }
  return [{ type: "root", children: [] }, file]
}

test("collectTagEntryCounts normalizes tags, counts prefixes once per page, and ignores unlisted/tag pages", () => {
  const counts = collectTagEntryCounts([
    { slug: "projects/a", frontmatter: { tags: ["AI", "Machine Learning", "ai/vision"] } },
    { slug: "projects/b", frontmatter: { tags: ["ai", "Robotics"] } },
    { slug: "awards/c", frontmatter: { tags: ["AI"] } },
    { slug: "projects/hidden", unlisted: true, frontmatter: { tags: ["AI", "Robotics"] } },
    { slug: "coverflow", frontmatter: { tags: ["Robotics"] } },
    { slug: "tags/ai", frontmatter: { tags: ["AI"] } },
  ])

  assert.equal(counts.get("ai"), 3)
  assert.equal(counts.get("ai/vision"), 1)
  assert.equal(counts.get("machine-learning"), 1)
  assert.equal(counts.get("robotics"), 1)
})

test("isIndexablePage and robotsMetaContent exclude coverflow, 404, unlisted, and thin tags while keeping multi-entry tags and hubs", () => {
  const tagCounts = new Map([
    ["ai", 3],
    ["hackathon", 12],
    ["robotics", 2],
    ["single-use", 1],
  ])

  assert.equal(MIN_INDEXABLE_TAG_ENTRIES, 3)

  // Indexable pages
  for (const page of [
    { slug: "index" },
    { slug: "projects/index" },
    { slug: "awards/index" },
    { slug: "projects/cell-safe" },
    { slug: "awards/class-valedictorian" },
    { slug: "tags/index" },
    { slug: "tags/ai" },
    { slug: "tags/hackathon" },
  ]) {
    assert.equal(isIndexablePage(page, tagCounts), true, `expected ${page.slug} to be indexable`)
    assert.equal(robotsMetaContent(page, tagCounts), undefined)
  }

  // Non-indexable pages
  for (const page of [
    { slug: "coverflow" },
    { slug: "404" },
    { slug: "projects/draft", unlisted: true },
    { slug: "tags/robotics" },
    { slug: "tags/single-use" },
    { slug: "tags/empty" },
  ]) {
    assert.equal(isIndexablePage(page, tagCounts), false, `expected ${page.slug} to be excluded`)
    assert.equal(robotsMetaContent(page, tagCounts), "noindex, follow")
  }
})

test("buildSitemapXml omits coverflow and thin tag pages and derives tag lastmod from tagged entries", () => {
  const pages: SitemapPageData[] = [
    { slug: "index", dates: { modified: new Date("2026-12-27T00:00:00.000Z") } },
    { slug: "coverflow", dates: { modified: new Date("2026-10-24T00:00:00.000Z") } },
    { slug: "projects/index" },
    { slug: "projects/a", frontmatter: { tags: ["AI", "Robotics"], when: "2026/05" } },
    { slug: "projects/b", frontmatter: { tags: ["AI", "Robotics"], when: "2026/08" } },
    { slug: "projects/c", frontmatter: { tags: ["AI"], when: "2026/09" } },
    { slug: "tags/index" },
    { slug: "tags/ai" },
    { slug: "tags/robotics" },
  ]

  const xml = buildSitemapXml("prajwal.is-a.dev", pages)

  assert.match(xml, /<loc>https:\/\/prajwal\.is-a\.dev\/<\/loc>/)
  assert.match(xml, /<loc>https:\/\/prajwal\.is-a\.dev\/projects\/<\/loc>/)
  assert.match(xml, /<loc>https:\/\/prajwal\.is-a\.dev\/projects\/a<\/loc>/)
  assert.match(xml, /<loc>https:\/\/prajwal\.is-a\.dev\/tags\/<\/loc>/)
  assert.match(xml, /<loc>https:\/\/prajwal\.is-a\.dev\/tags\/ai<\/loc>/)
  assert.doesNotMatch(xml, /\/coverflow<\/loc>/)
  assert.doesNotMatch(xml, /\/tags\/robotics<\/loc>/)
  // Multi-entry tag page inherits the latest entry date (2026-09-01)
  assert.match(
    xml,
    /<loc>https:\/\/prajwal\.is-a\.dev\/tags\/ai<\/loc>\s*<lastmod>2026-09-01T00:00:00\.000Z<\/lastmod>/,
  )
})

test("PortfolioSitemap emitter writes sitemap.xml and emits robots meta tags via externalResources", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-sitemap-"))
  try {
    const content = [
      makeContent("index"),
      makeContent("coverflow", {}, { unlisted: true }),
      makeContent("projects/a", { tags: ["AI", "Thin"] }),
      makeContent("projects/b", { tags: ["AI", "Thin"] }),
      makeContent("projects/c", { tags: ["AI"] }),
      makeContent("tags/index"),
      makeContent("tags/ai"),
      makeContent("tags/thin"),
    ]
    const trie = {
      data: content[0][1].data,
      children: content.slice(1, 5).map(([, file]) => ({ data: file.data, children: [] })),
    }
    const ctx = {
      argv: { output: dir },
      cfg: { configuration: { baseUrl: "prajwal.is-a.dev" } },
      trie,
    } as unknown as BuildCtx

    const emitter = createSitemapEmitter()
    await emitter.emit(ctx, content)

    const xml = await fs.readFile(path.join(dir, "sitemap.xml"), "utf8")
    assert.match(xml, /\/tags\/ai<\/loc>/)
    assert.doesNotMatch(xml, /\/tags\/thin<\/loc>/)
    assert.doesNotMatch(xml, /\/coverflow<\/loc>/)

    const headFn = emitter.externalResources!(ctx)?.additionalHead?.[0]
    assert.equal(typeof headFn, "function")
    if (typeof headFn === "function") {
      const renderHead = (data: SitemapPageData) => {
        const node = headFn(data as never)
        return node ? render(node) : ""
      }
      assert.equal(
        renderHead({ slug: "coverflow" }),
        '<meta name="robots" content="noindex, follow"/>',
      )
      assert.equal(
        renderHead({ slug: "tags/thin" }),
        '<meta name="robots" content="noindex, follow"/>',
      )
      assert.equal(renderHead({ slug: "tags/ai" }), "")
      assert.equal(renderHead({ slug: "tags/index" }), "")
      assert.equal(renderHead({ slug: "projects/a" }), "")
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
