import fs from "node:fs/promises"
import path from "node:path"
import { h } from "preact"
import type {
  BuildCtx,
  FilePath,
  ProcessedContent,
  QuartzEmitterPlugin,
} from "@quartz-community/types"
import { slugTag } from "@quartz-community/utils/path"

export const MIN_INDEXABLE_TAG_ENTRIES = 3

type DateBucket = {
  created?: Date
  modified?: Date
  published?: Date
}

export type SitemapPageData = {
  slug?: string
  unlisted?: boolean
  defaultDateType?: keyof DateBucket
  dates?: DateBucket
  frontmatter?: {
    title?: string
    tags?: string[]
    when?: string
    date?: string | Date
    modified?: string | Date
  }
}

type TrieNodeLike = {
  data?: SitemapPageData | null
  children?: TrieNodeLike[]
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function normalizeSlug(slug: string): string {
  return slug.replace(/^\/+|\/+$/g, "")
}

function tagSegmentPrefixes(tag: string): string[] {
  const normalized = slugTag(tag)
  if (!normalized) return []
  const parts = normalized.split("/").filter(Boolean)
  const prefixes: string[] = []
  for (let i = 1; i <= parts.length; i++) {
    prefixes.push(parts.slice(0, i).join("/"))
  }
  return prefixes
}

function tagSlugFromPageSlug(slug: string): string | null {
  const clean = normalizeSlug(slug)
  if (!clean.startsWith("tags/") || clean === "tags/index") return null
  return clean.slice("tags/".length).replace(/\/index$/, "")
}

export function collectTagEntryCounts(pages: SitemapPageData[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const page of pages) {
    if (!page.slug || page.unlisted === true) continue
    const clean = normalizeSlug(page.slug)
    if (clean === "coverflow" || clean === "404" || clean === "tags" || clean.startsWith("tags/"))
      continue
    const tags = page.frontmatter?.tags
    if (!Array.isArray(tags) || tags.length === 0) continue
    const seen = new Set<string>()
    for (const raw of tags) {
      if (typeof raw !== "string") continue
      for (const prefix of tagSegmentPrefixes(raw)) seen.add(prefix)
    }
    for (const tag of seen) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return counts
}

export function isIndexablePage(
  page: SitemapPageData,
  tagCounts: Map<string, number>,
  minTagEntries = MIN_INDEXABLE_TAG_ENTRIES,
): boolean {
  if (!page.slug) return false
  if (page.unlisted === true) return false
  const clean = normalizeSlug(page.slug)
  if (clean === "coverflow" || clean === "404") return false
  const tag = tagSlugFromPageSlug(clean)
  if (tag !== null) {
    return (tagCounts.get(tag) ?? 0) >= minTagEntries
  }
  return true
}

export function robotsMetaContent(
  page: SitemapPageData,
  tagCounts: Map<string, number>,
  minTagEntries = MIN_INDEXABLE_TAG_ENTRIES,
): string | undefined {
  return isIndexablePage(page, tagCounts, minTagEntries) ? undefined : "noindex, follow"
}

function pageDate(page: SitemapPageData): Date | undefined {
  const fm = page.frontmatter
  const source = fm?.modified ?? fm?.date ?? (fm?.when && `${fm.when.replace("/", "-")}-01`)
  if (source) {
    const parsed = new Date(source)
    if (Number.isFinite(parsed.getTime())) return parsed
  }
  const dates = page.dates
  if (!dates) return undefined
  const preferred = page.defaultDateType ?? "modified"
  const candidate = dates[preferred] ?? dates.modified ?? dates.published ?? dates.created
  return candidate && Number.isFinite(candidate.getTime()) ? candidate : undefined
}

function latestDate(a: Date | undefined, b: Date | undefined): Date | undefined {
  if (!a) return b
  if (!b) return a
  return b.getTime() > a.getTime() ? b : a
}

function collectTagLatestDates(pages: SitemapPageData[]): {
  byTag: Map<string, Date>
  overall?: Date
} {
  const byTag = new Map<string, Date>()
  let overall: Date | undefined
  for (const page of pages) {
    if (!page.slug || page.unlisted === true) continue
    const clean = normalizeSlug(page.slug)
    if (clean === "coverflow" || clean === "404" || clean === "tags" || clean.startsWith("tags/"))
      continue
    const tags = page.frontmatter?.tags
    if (!Array.isArray(tags) || tags.length === 0) continue
    const date = pageDate(page)
    if (!date) continue
    overall = latestDate(overall, date)
    const seen = new Set<string>()
    for (const raw of tags) {
      if (typeof raw !== "string") continue
      for (const prefix of tagSegmentPrefixes(raw)) seen.add(prefix)
    }
    for (const tag of seen) {
      const next = latestDate(byTag.get(tag), date)
      if (next) byTag.set(tag, next)
    }
  }
  return { byTag, overall }
}

function canonicalUrl(baseUrl: string, slug: string): string {
  const cleanBase = baseUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "")
  const cleanSlug = normalizeSlug(slug)
  let pathPart = ""
  if (cleanSlug === "" || cleanSlug === "index") {
    pathPart = "/"
  } else if (cleanSlug.endsWith("/index")) {
    pathPart = `/${encodeURI(cleanSlug.slice(0, -"index".length))}`
  } else {
    pathPart = `/${encodeURI(cleanSlug)}`
  }
  return `https://${cleanBase}${pathPart}`
}

export function buildSitemapXml(
  baseUrl: string,
  pages: SitemapPageData[],
  minTagEntries = MIN_INDEXABLE_TAG_ENTRIES,
): string {
  const tagCounts = collectTagEntryCounts(pages)
  const tagDates = collectTagLatestDates(pages)
  const seen = new Set<string>()
  const entries: Array<{ loc: string; lastmod?: Date }> = []

  for (const page of pages) {
    if (!isIndexablePage(page, tagCounts, minTagEntries)) continue
    const clean = normalizeSlug(page.slug!)
    const loc = canonicalUrl(baseUrl, clean)
    if (seen.has(loc)) continue
    seen.add(loc)

    let lastmod = pageDate(page)
    if (clean === "tags/index" || clean === "tags") {
      lastmod = latestDate(lastmod, tagDates.overall)
    } else {
      const tag = tagSlugFromPageSlug(clean)
      if (tag !== null) {
        lastmod = latestDate(lastmod, tagDates.byTag.get(tag))
      }
    }
    entries.push({ loc, lastmod })
  }

  entries.sort((a, b) => a.loc.localeCompare(b.loc))

  const urls = entries
    .map(
      ({ loc, lastmod }) => `<url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod.toISOString()}</lastmod>` : ""}
  </url>`,
    )
    .join("")

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>\n`
}

function collectTriePages(root: TrieNodeLike | undefined): SitemapPageData[] {
  if (!root) return []
  const pages: SitemapPageData[] = []
  const stack: TrieNodeLike[] = [root]
  while (stack.length > 0) {
    const node = stack.pop()!
    if (node.data) pages.push(node.data)
    if (node.children?.length) {
      for (const child of node.children) stack.push(child)
    }
  }
  return pages
}

export function createSitemapEmitter(opts?: { minTagEntries?: number }) {
  const minTagEntries = opts?.minTagEntries ?? MIN_INDEXABLE_TAG_ENTRIES
  const trieCache = new WeakMap<object, Map<string, number>>()

  function tagCountsForCtx(ctx: BuildCtx): Map<string, number> {
    const trie = (ctx as BuildCtx & { trie?: TrieNodeLike }).trie
    if (!trie) return new Map()
    const cached = trieCache.get(trie)
    if (cached) return cached
    const counts = collectTagEntryCounts(collectTriePages(trie))
    trieCache.set(trie, counts)
    return counts
  }

  async function emitSitemap(ctx: BuildCtx, content: ProcessedContent[]): Promise<FilePath[]> {
    const baseUrl = ctx.cfg.configuration.baseUrl ?? "prajwal.is-a.dev"
    const pages = content.map(([, file]) => file.data as SitemapPageData)
    const xml = buildSitemapXml(baseUrl, pages, minTagEntries)
    const outPath = path.join(ctx.argv.output, "sitemap.xml")
    await fs.mkdir(path.dirname(outPath), { recursive: true })
    await fs.writeFile(outPath, xml, "utf8")
    return [outPath as FilePath]
  }

  return {
    name: "PortfolioSitemap",
    getQuartzComponents() {
      return []
    },
    externalResources(ctx) {
      return {
        additionalHead: [
          (page: SitemapPageData) => {
            const robots = robotsMetaContent(page, tagCountsForCtx(ctx), minTagEntries)
            return robots ? h("meta", { name: "robots", content: robots }) : null
          },
        ],
      }
    },
    emit: emitSitemap,
    partialEmit: emitSitemap,
  } satisfies ReturnType<QuartzEmitterPlugin>
}

export default ((opts?: { minTagEntries?: number }) =>
  createSitemapEmitter(opts)) satisfies QuartzEmitterPlugin<{ minTagEntries?: number }>
