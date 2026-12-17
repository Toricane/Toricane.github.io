import { HarbourTitle, HarbourMap } from "./Harbour"
import type {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types"
import { toJsxRuntime } from "hast-util-to-jsx-runtime"
import type { Root } from "hast"
import { Fragment, jsx, jsxs } from "preact/jsx-runtime"
import styles from "../styles/portfolio.scss"
// @ts-expect-error - compiled to a browser script string by tsup
import script from "../scripts/portfolio.inline.ts"
// @ts-expect-error - compiled to a browser script string by tsup
import themeScript from "../scripts/theme.inline.ts"
import fs from "node:fs"
import path from "node:path"
import type { GalleryImage } from "../galleryExtractor"
import { imageVariant } from "../imageVariant"
import { publicVisitsLabel, type PublicVisits } from "../publicVisits"
import { isRecentNewsletter, type NewsletterPost } from "../newsletter"
import {
  homeChapters,
  homeText,
  homeStoryProjectSlugs,
  HOME_MORE_WORK_HEADING,
  type HomeNode,
  type HomeProjectStory,
} from "../homeContent"
import { selectHomeProjects } from "../homeProjects"
import { promoteProjectLinks } from "../entryContent"
import { applyLinkIconsToHast, linkIconMapFromFilenames, type LinkIconMap } from "../linkIcons"
import { displayPeriod, formatMonthYear, projectDateBounds } from "../dates"
import {
  buildProjectTimeline,
  type PauseRestart,
  type ProjectTimelineModel,
} from "../projectTimeline"

type CoverPhoto = {
  src?: string
  caption?: string
  /** Optional entry path (e.g. /awards/class-valedictorian) or external URL. */
  link?: string
}

type VisibleSignificance = "spotlight" | "featured"

type Frontmatter = {
  title?: string
  description?: string
  date?: string | Date
  modified?: string | Date
  tags?: string[]
  significance?: VisibleSignificance | "standard"
  from?: string
  role?: string
  outcome?: string
  when?: string
  /** Optional curated Git-style fork source (project slug without `projects/`). */
  parent?: string
  /** Optional series name; later entries branch from the previous in the series. */
  series?: string
  timelineColor?: string
  photos?: CoverPhoto[]
  groups?: Record<string, string>
}

type PortfolioFile = QuartzComponentProps["allFiles"][number]
type Section = (typeof sections)[number]

type TimelineGroup = {
  when: string
  summary: string
  items: PortfolioFile[]
}

const sections = ["projects", "awards"] as const
const RESUME_HREF = "https://prajwal.is-a.dev/resume/"

function sectionHref(section: Section) {
  return `/${section}/`
}

function ResumeLink({ children = "resume" }: { children?: string }) {
  return (
    <a href={RESUME_HREF} data-router-ignore>
      {children}
    </a>
  )
}

function primaryNavLinks(slug: string) {
  const active = sections.find((section) => slug.startsWith(section))
  return (
    <>
      <a href="/#about">About</a>
      {sections.map((section) => (
        <a href={sectionHref(section)} aria-current={active === section ? "page" : undefined}>
          {section}
        </a>
      ))}
      <ResumeLink />
    </>
  )
}

function frontmatter(file: PortfolioFile): Frontmatter {
  return (file.frontmatter ?? {}) as Frontmatter
}

/** Read `pause`/`restart`, `pause1`/`restart1`, … pairs from project frontmatter. */
function projectPauseRestarts(file: PortfolioFile): PauseRestart[] {
  const data = (file.frontmatter ?? {}) as Record<string, unknown>
  const buckets = new Map<number, { pause?: string | Date; restart?: string | Date }>()

  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== "string" && !(value instanceof Date)) continue
    const pauseMatch = /^pause(\d+)?$/i.exec(key)
    if (pauseMatch) {
      const index = pauseMatch[1] === undefined ? 0 : Number(pauseMatch[1])
      const bucket = buckets.get(index) ?? {}
      bucket.pause = value
      buckets.set(index, bucket)
      continue
    }
    const restartMatch = /^restart(\d+)?$/i.exec(key)
    if (restartMatch) {
      const index = restartMatch[1] === undefined ? 0 : Number(restartMatch[1])
      const bucket = buckets.get(index) ?? {}
      bucket.restart = value
      buckets.set(index, bucket)
    }
  }

  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .flatMap(([, pair]) =>
      pair.pause && pair.restart ? [{ pause: pair.pause, restart: pair.restart }] : [],
    )
}

/** Read `node`, `node1`, `node2`, … landmark dates from project frontmatter. */
function projectMilestoneNodes(file: PortfolioFile): Array<string | Date> {
  const data = (file.frontmatter ?? {}) as Record<string, unknown>
  const entries: { index: number; value: string | Date }[] = []

  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== "string" && !(value instanceof Date)) continue
    const match = /^node(\d+)?$/i.exec(key)
    if (!match) continue
    const index = match[1] === undefined ? 0 : Number(match[1])
    entries.push({ index, value })
  }

  return entries.sort((a, b) => a.index - b.index).map((entry) => entry.value)
}

function cleanSlug(file: PortfolioFile) {
  return String(file.slug ?? "")
}

function timestamp(value: string | Date | undefined) {
  if (!value) return 0
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? 0 : date.getTime()
}

function whenKey(value: string | undefined) {
  return value && /^\d{4}\/\d{2}$/.test(value) ? value : "unknown"
}

function whenSortValue(value: string) {
  const match = value.match(/^(\d{4})\/(\d{2})$/)
  if (!match) return 0
  return Number(match[1]) * 100 + Number(match[2])
}

function normalizeImageSrc(src: string) {
  if (!src) return ""
  if (src.startsWith("http://") || src.startsWith("https://")) return src
  try {
    // Resolve relative markdown paths like ../assets/... against the site root.
    return new URL(src, "https://portfolio.local/").pathname
  } catch {
    return `/${src.replace(/^\.\//, "")}`
  }
}

function extractedGallery(file: PortfolioFile): GalleryImage[] {
  const raw = (file as { galleryImages?: GalleryImage[] }).galleryImages
  if (!Array.isArray(raw)) return []
  return raw
    .filter((image) => typeof image?.src === "string" && image.src.length > 0)
    .map((image) => ({
      src: normalizeImageSrc(image.src),
      alt: image.alt ?? "",
    }))
}

/** ## Gallery images, de-duplicated by path. First image is the card/timeline/entry hero. */
function entryImages(file: PortfolioFile, limit = Infinity): GalleryImage[] {
  const seen = new Set<string>()
  const images: GalleryImage[] = []

  for (const image of extractedGallery(file)) {
    const normalized = normalizeImageSrc(image.src)
    const key = normalized.replace(/^\/+/, "").toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    images.push({ src: normalized, alt: image.alt })
  }
  return images.slice(0, limit)
}

function cardImages(file: PortfolioFile) {
  return entryImages(file, 4).map((image) => ({
    ...image,
    src: imageVariant(image.src, "small"),
  }))
}

function timelineThumbImage(file: PortfolioFile): GalleryImage | undefined {
  const image = entryImages(file, 1)[0]
  if (!image) return undefined
  return { ...image, src: imageVariant(image.src, "preview") }
}

function isExternalLink(href: string) {
  return /^https?:\/\//i.test(href) || href.startsWith("mailto:")
}

function significanceRank(value: Frontmatter["significance"]) {
  if (value === "spotlight") return 0
  if (value === "featured") return 1
  return 2
}

function visibleSignificance(value: Frontmatter["significance"]): VisibleSignificance | undefined {
  if (value === "spotlight" || value === "featured") return value
  return undefined
}

function collectionGroups(allFiles: PortfolioFile[], section: Section): Record<string, string> {
  const index = allFiles.find((file) => cleanSlug(file) === `${section}/index`)
  if (!index) return {}
  const groups = frontmatter(index).groups
  if (!groups || typeof groups !== "object" || Array.isArray(groups)) return {}
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(groups)) {
    if (typeof value === "string" && value.trim()) result[key] = value.trim()
  }
  return result
}

function compareByRecency(a: PortfolioFile, b: PortfolioFile, section?: string) {
  if (section && section !== "projects") {
    return whenSortValue(whenKey(frontmatter(b).when)) - whenSortValue(whenKey(frontmatter(a).when))
  }
  const aData = frontmatter(a)
  const bData = frontmatter(b)
  return projectRecency(bData) - projectRecency(aData)
}

function projectRecency(data: Frontmatter) {
  const { start, end } = projectDateBounds(data)
  return timestamp(end ?? start)
}

function compareByTitle(a: PortfolioFile, b: PortfolioFile) {
  return (frontmatter(a).title ?? "").localeCompare(frontmatter(b).title ?? "", undefined, {
    sensitivity: "base",
  })
}

/** Gallery: significance first, then recency, then title. Timeline stays chronological. */
function compareGallery(a: PortfolioFile, b: PortfolioFile, section: string) {
  const rank =
    significanceRank(frontmatter(a).significance) - significanceRank(frontmatter(b).significance)
  if (rank !== 0) return rank
  const recency = compareByRecency(a, b, section)
  return recency !== 0 ? recency : compareByTitle(a, b)
}

function itemsForSection(allFiles: PortfolioFile[], section: string) {
  return allFiles.filter((file) => {
    const slug = cleanSlug(file)
    return slug.startsWith(`${section}/`) && !slug.endsWith("/index")
  })
}

function groupTimelineEntries(
  items: PortfolioFile[],
  section: Section,
  allFiles: PortfolioFile[],
): TimelineGroup[] {
  const summaries = collectionGroups(allFiles, section)
  const groups = new Map<string, TimelineGroup>()

  for (const file of items) {
    const data = frontmatter(file)
    const when = whenKey(data.when)
    const existing = groups.get(when)
    if (existing) {
      existing.items.push(file)
      continue
    }
    groups.set(when, {
      when,
      summary: summaries[when] ?? "",
      items: [file],
    })
  }

  const sorted = [...groups.values()].sort((a, b) => whenSortValue(b.when) - whenSortValue(a.when))

  for (const group of sorted) {
    group.items.sort((a, b) => compareGallery(a, b, section))
    if (!group.summary) {
      const noun = "award"
      const count = group.items.length
      group.summary = `${count} ${noun}${count === 1 ? "" : "s"}`
    }
  }

  return sorted
}

function linkFor(file: PortfolioFile) {
  return `/${cleanSlug(file)}`
}

function displayDate(data: Frontmatter) {
  return displayPeriod(data)
}

function countLabel(section: Section, count: number) {
  if (section === "awards") return count === 1 ? "1 award" : `${count} awards`
  return count === 1 ? "1 item" : `${count} items`
}

function tagList(tags: Frontmatter["tags"]): string[] {
  return Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === "string" && tag.length > 0)
    : []
}

function filterSignificance(value: Frontmatter["significance"]): string {
  return value === "spotlight" || value === "featured" || value === "standard" ? value : "standard"
}

/** Searchable blob + filter/sort keys for client-side collection controls. */
function filterDataset(
  data: Frontmatter,
  section: Section,
): {
  "data-filter-text": string
  "data-filter-tags": string
  "data-filter-significance": string
  "data-sort-significance": string
  "data-sort-recency": string
  "data-sort-title": string
} {
  const tags = tagList(data.tags)
  const text = [data.title, data.from, data.description]
    .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
    .join(" ")
    .toLowerCase()
  const recency = section === "projects" ? projectRecency(data) : whenSortValue(whenKey(data.when))
  return {
    "data-filter-text": text,
    "data-filter-tags": tags.map((tag) => tag.toLowerCase()).join("|"),
    "data-filter-significance": filterSignificance(data.significance),
    "data-sort-significance": String(significanceRank(data.significance)),
    "data-sort-recency": String(recency),
    "data-sort-title": (data.title ?? "").toLowerCase(),
  }
}

function collectionTags(files: PortfolioFile[]): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const file of files) {
    for (const tag of tagList(frontmatter(file).tags)) {
      const key = tag.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      ordered.push(tag)
    }
  }
  return ordered.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
}

/** Quartz tag page slug: lowercase, spaces → hyphens (keeps `/` for hierarchies). */
function tagSlug(tag: string) {
  return tag.trim().toLowerCase().replace(/\s+/g, "-")
}

function displayTag(tag: string) {
  return tag.replaceAll("-", " ")
}

function displayTagHeading(tag: string) {
  return displayTag(tag).replace(/\b\w/g, (char) => char.toUpperCase())
}

function tagHref(tag: string) {
  return `/tags/${tagSlug(tag)}`
}

function sectionOf(file: PortfolioFile): Section | null {
  const slug = cleanSlug(file)
  return (
    sections.find((section) => slug.startsWith(`${section}/`) && !slug.endsWith("/index")) ?? null
  )
}

function portfolioEntries(allFiles: PortfolioFile[]) {
  return allFiles.filter((file) => sectionOf(file) !== null)
}

/** Match Quartz hierarchy: `plugin/emitter` appears on `/tags/plugin` and `/tags/plugin/emitter`. */
function fileMatchesTag(file: PortfolioFile, targetSlug: string) {
  return tagList(frontmatter(file).tags).some((tag) => {
    const slug = tagSlug(tag)
    return slug === targetSlug || slug.startsWith(`${targetSlug}/`)
  })
}

function entryRecency(file: PortfolioFile) {
  const data = frontmatter(file)
  const section = sectionOf(file)
  if (section === "projects") return projectRecency(data)
  if (section === "awards") return whenSortValue(whenKey(data.when))
  return Math.max(projectRecency(data), whenSortValue(whenKey(data.when)))
}

function compareTagGallery(a: PortfolioFile, b: PortfolioFile) {
  const rank =
    significanceRank(frontmatter(a).significance) - significanceRank(frontmatter(b).significance)
  if (rank !== 0) return rank
  const recency = entryRecency(b) - entryRecency(a)
  return recency !== 0 ? recency : compareByTitle(a, b)
}

function allPortfolioTags(allFiles: PortfolioFile[]): { tag: string; count: number }[] {
  const counts = new Map<string, { tag: string; count: number }>()
  for (const file of portfolioEntries(allFiles)) {
    for (const tag of tagList(frontmatter(file).tags)) {
      const key = tagSlug(tag)
      const existing = counts.get(key)
      if (existing) {
        existing.count += 1
      } else {
        counts.set(key, { tag, count: 1 })
      }
    }
  }
  return [...counts.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count
    return displayTag(a.tag).localeCompare(displayTag(b.tag), undefined, { sensitivity: "base" })
  })
}

function CollectionFilters({ tags }: { tags: string[] }) {
  return (
    <div class="portfolio-filters" data-portfolio-filters>
      <div class="portfolio-filters__panel" id="portfolio-filters-panel" data-filter-panel hidden>
        <label class="portfolio-filters__search">
          <span class="portfolio-filters__label">Search</span>
          <input
            type="search"
            data-filter-search
            placeholder="Title, from, description…"
            autocomplete="off"
            spellcheck={false}
          />
        </label>
        {tags.length > 0 && (
          <div class="portfolio-filters__group portfolio-filters__group--tags" data-filter-tags>
            <span class="portfolio-filters__label" id="portfolio-filter-tags-label">
              Tags
            </span>
            <div
              class="portfolio-filters__combobox"
              data-tag-combobox
              aria-labelledby="portfolio-filter-tags-label"
            >
              <div class="portfolio-filters__selected" data-tag-selected />
              <input
                type="text"
                data-tag-query
                placeholder="Filter tags…"
                autocomplete="off"
                spellcheck={false}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="false"
                aria-controls="portfolio-filter-tag-list"
                aria-haspopup="listbox"
              />
              <ul
                class="portfolio-filters__options"
                id="portfolio-filter-tag-list"
                data-tag-options
                role="listbox"
                aria-multiselectable="true"
                hidden
              >
                {tags.map((tag) => {
                  const value = tag.toLowerCase()
                  const label = tag.replaceAll("-", " ")
                  return (
                    <li
                      role="option"
                      data-tag-option={value}
                      data-tag-label={label}
                      aria-selected="false"
                    >
                      {label}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )}
        <div
          class="portfolio-filters__group portfolio-filters__group--significance"
          role="group"
          aria-label="Highlights"
        >
          <span class="portfolio-filters__label">Show</span>
          <div class="portfolio-filters__chips">
            <button type="button" data-filter-significance="all" aria-pressed="true">
              All
            </button>
            <button type="button" data-filter-significance="highlights" aria-pressed="false">
              Highlights
            </button>
          </div>
        </div>
      </div>
      <p class="portfolio-filters__empty" data-filter-empty hidden>
        No entries match these filters.
      </p>
    </div>
  )
}

function TagList({
  tags,
  compact = false,
  linked = false,
}: {
  tags?: string[] | null
  compact?: boolean
  /** Use only outside nested anchors (entry heading / tag pages). Cards keep plain chips. */
  linked?: boolean
}) {
  // Frontmatter may pass explicit `null`, which bypasses a default param of [].
  const list = Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === "string")
    : []
  if (!list.length) return null
  return (
    <ul class={`portfolio-tags${compact ? " portfolio-tags--compact" : ""}`} aria-label="Tags">
      {list.map((tag) => (
        <li>{linked ? <a href={tagHref(tag)}>{displayTag(tag)}</a> : displayTag(tag)}</li>
      ))}
    </ul>
  )
}

function collageClass(count: number) {
  if (count <= 4) return `portfolio-card__collage portfolio-card__collage--${count}`
  return "portfolio-card__collage portfolio-card__collage--many"
}

// Match the collection grid and the narrower home preview grid. Collage side
// tiles occupy 1 / 2.45 of the card; the lead tile occupies 1.45 / 2.45.
function cardImageSizes(count: number, index: number, preview: boolean) {
  const fraction = count === 1 ? 1 : index === 0 ? 1.45 / 2.45 : 1 / 2.45
  const width = (space: string, columns: number) =>
    `calc((${space}) / ${columns} * ${fraction.toFixed(4)})`
  const sizes = preview
    ? [
        `(max-width: 720px) ${width("100vw - 88px", 1)}`,
        `(max-width: 1100px) ${width("100vw - 124px", 2)}`,
        `(max-width: 1328px) ${width("100vw - 136px", 3)}`,
        width("1192px", 3),
      ]
    : [
        `(max-width: 720px) ${width("100vw - 24px", 1)}`,
        `(max-width: 820px) ${width("100vw - 60px", 2)}`,
        `(max-width: 1100px) ${width("100vw - 72px", 3)}`,
        `(max-width: 1328px) ${width("100vw - 84px", 4)}`,
        width("1244px", 4),
      ]
  return sizes.join(", ")
}

function CardMedia({
  images,
  lazy = true,
  preview = false,
}: {
  images: GalleryImage[]
  lazy?: boolean
  preview?: boolean
}) {
  if (!images.length) return null
  const responsive = (image: GalleryImage, index: number) => {
    const thumbnail = imageVariant(image.src, "preview")
    if (thumbnail === image.src) return {}
    const sizes = cardImageSizes(images.length, index, preview)
    return {
      srcSet: `${thumbnail} 256w, ${image.src} 800w`,
      // Supporting browsers use the actual rendered width for lazy images.
      sizes: lazy || index > 0 ? `auto, ${sizes}` : sizes,
    }
  }
  if (images.length === 1) {
    return (
      <figure class="portfolio-card__media">
        <img
          src={images[0].src}
          alt={images[0].alt}
          {...responsive(images[0], 0)}
          loading={lazy ? "lazy" : "eager"}
          decoding="async"
        />
      </figure>
    )
  }

  const count = images.length
  const sideRows = count <= 4 ? count - 1 : Math.ceil((count - 1) / 2)
  return (
    <div
      class={collageClass(count)}
      style={
        {
          "--collage-rows": String(sideRows),
        } as Record<string, string>
      }
    >
      {images.map((image, index) => (
        <figure>
          <img
            src={image.src}
            alt={image.alt}
            {...responsive(image, index)}
            loading={!lazy && index === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        </figure>
      ))}
    </div>
  )
}

function TimelineThumb({ image }: { image?: GalleryImage }) {
  if (!image) return null
  return <img src={image.src} alt={image.alt || ""} loading="lazy" decoding="async" />
}

function CollectionCard({
  file,
  section,
  preview = false,
  eager = false,
}: {
  file: PortfolioFile
  section: Section
  preview?: boolean
  eager?: boolean
}) {
  const data = frontmatter(file)
  const type = section === "projects" ? "project" : "award"
  const images = preview ? cardImages(file).slice(0, 1) : cardImages(file)
  const Heading = preview ? "h3" : "h2"
  const shown = visibleSignificance(data.significance)
  const filters = filterDataset(data, section)
  return (
    <li
      class={`portfolio-card portfolio-card--${type}`}
      data-significance={shown}
      data-portfolio-item
      {...filters}
    >
      <a href={linkFor(file)} data-portfolio-open={cleanSlug(file)}>
        <CardMedia images={images} lazy={!eager} preview={preview} />
        <div class="portfolio-card__body">
          <div class="portfolio-card__meta">
            <span>{displayDate(data)}</span>
            {shown && !preview && <span>{shown}</span>}
          </div>
          <Heading>{data.title}</Heading>
          {!preview && data.from && <p class="portfolio-card__from">{data.from}</p>}
          {data.description && <p>{data.description}</p>}
          <TagList tags={preview ? data.tags?.slice(0, 2) : data.tags} compact />
        </div>
      </a>
    </li>
  )
}

function TimelineRow({
  file,
  section,
  showDate = true,
}: {
  file: PortfolioFile
  section: Section
  showDate?: boolean
}) {
  const data = frontmatter(file)
  const thumb = timelineThumbImage(file)
  const shown = visibleSignificance(data.significance)
  const filters = filterDataset(data, section)
  return (
    <li class="portfolio-timeline__item" data-portfolio-item data-significance={shown} {...filters}>
      {showDate ? (
        <TimelineWhenLabel when={data.when} />
      ) : (
        <span class="portfolio-timeline__date" aria-hidden="true" />
      )}
      <div class="portfolio-timeline__rail" aria-hidden="true">
        <span />
      </div>
      <a href={linkFor(file)} data-portfolio-open={cleanSlug(file)}>
        <div class="portfolio-timeline__body">
          {thumb && (
            <div class="portfolio-timeline__media">
              <TimelineThumb image={thumb} />
            </div>
          )}
          <div>
            <h2>{data.title}</h2>
            {data.from && <p class="portfolio-card__from">{data.from}</p>}
            {data.description && <p>{data.description}</p>}
            <TagList tags={data.tags} compact />
          </div>
        </div>
      </a>
    </li>
  )
}

function projectParentSlug(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim().replace(/^\/+|\/+$/g, "")
  if (!trimmed) return undefined
  if (trimmed.startsWith("projects/")) return trimmed
  return `projects/${trimmed}`
}

function ProjectTimelineCard({ file, color }: { file: PortfolioFile; color: string }) {
  const data = frontmatter(file)
  const thumb = timelineThumbImage(file)
  const shown = visibleSignificance(data.significance)
  const slug = cleanSlug(file)
  const filters = filterDataset(data, "projects")
  return (
    <a
      class="portfolio-project-timeline__card"
      href={linkFor(file)}
      data-portfolio-open={slug}
      data-project-slug={slug}
      data-portfolio-item
      data-significance={shown}
      {...filters}
    >
      {thumb && (
        <div class="portfolio-project-timeline__card-media">
          <TimelineThumb image={thumb} />
        </div>
      )}
      <div class="portfolio-project-timeline__card-body">
        <h2>
          <span
            class="portfolio-project-timeline__card-dot portfolio-project-timeline__color"
            style={{ "--pt-color": color }}
            aria-hidden="true"
          />
          {data.title}
        </h2>
        {(data.from || (Array.isArray(data.tags) && data.tags.length > 0)) && (
          <div class="portfolio-project-timeline__card-meta">
            {data.from && <p class="portfolio-card__from">{data.from}</p>}
            <TagList tags={data.tags} compact />
          </div>
        )}
        {data.description && <p>{data.description}</p>}
      </div>
    </a>
  )
}

function projectTimelineInputs(files: PortfolioFile[]) {
  return files.map((file) => {
    const data = frontmatter(file)
    const { start, end } = projectDateBounds(data)
    return {
      slug: cleanSlug(file),
      title: data.title ?? cleanSlug(file),
      start: start ?? "",
      end,
      pauses: projectPauseRestarts(file),
      nodes: projectMilestoneNodes(file),
      parent: projectParentSlug(data.parent),
      series: typeof data.series === "string" ? data.series : undefined,
      thumbnailColor: (file as unknown as { timelineThumbnailColor?: string })
        .timelineThumbnailColor,
      timelineColor: data.timelineColor,
    }
  })
}

function TimelineGraph({
  model,
  preview = false,
}: {
  model: ProjectTimelineModel
  preview?: boolean
}) {
  const { geometry } = model
  return (
    <svg
      class="portfolio-project-timeline__svg"
      width={geometry.svgWidth}
      height={preview ? "100%" : geometry.svgHeight}
      viewBox={preview ? undefined : `0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
        preserveAspectRatio={preview ? "none" : "xMidYMid meet"}
      >
        {!preview &&
          model.connectors.map((connector) => (
            <path
              class="portfolio-project-timeline__connector portfolio-project-timeline__color"
              style={{ "--pt-color": connector.color }}
              data-project-slug={connector.slug}
              d={connector.path}
              fill="none"
            />
          ))}
        {model.branches.map((branch) => (
          <path
            class="portfolio-project-timeline__branch portfolio-project-timeline__color"
            style={{ "--pt-color": branch.color }}
            data-project-slug={branch.slug}
            d={branch.path}
            fill="none"
          />
        ))}
        {model.segments.map((segment) => (
          <line
            class={`portfolio-project-timeline__segment portfolio-project-timeline__segment--${segment.style} portfolio-project-timeline__color`}
            style={{ "--pt-color": segment.color }}
            data-project-slug={segment.slug}
            x1={segment.x}
            y1={segment.y1}
            x2={segment.x}
            y2={segment.y2}
          />
        ))}
      </svg>
      {model.nodes.map((node) => (
        <circle
          class={`portfolio-project-timeline__node portfolio-project-timeline__node--${node.kind} portfolio-project-timeline__color`}
          style={{ "--pt-color": node.color }}
          data-project-slug={node.slug}
          cx={preview ? `${(node.x / geometry.svgWidth) * 100}%` : node.x}
          cy={preview ? `${(node.y / geometry.svgHeight) * 100}%` : node.y}
          r={geometry.nodeRadius}
        />
      ))}
    </svg>
  )
}

function ProjectTimeline({ files }: { files: PortfolioFile[] }) {
  const fileBySlug = new Map(files.map((file) => [cleanSlug(file), file]))
  const inputs = projectTimelineInputs(files)
  const model = buildProjectTimeline(inputs)

  if (!model) {
    return (
      <div
        class="portfolio-project-timeline"
        data-view-panel="timeline"
        data-project-timeline
        hidden
      >
        <p class="portfolio-project-timeline__empty">No projects with dates to show.</p>
      </div>
    )
  }

  const { geometry } = model
  const tracksByStartRow = new Map<number, typeof model.tracks>()
  for (const track of model.tracks) {
    const list = tracksByStartRow.get(track.bottomRow) ?? []
    list.push(track)
    tracksByStartRow.set(track.bottomRow, list)
  }

  return (
    <div class="portfolio-project-timeline" data-view-panel="timeline" data-project-timeline hidden>
      <ul class="portfolio-project-timeline__legend" aria-label="Timeline legend">
        <li>
          <span class="portfolio-project-timeline__legend-node portfolio-project-timeline__legend-node--start" />
          Started
        </li>
        <li>
          <span class="portfolio-project-timeline__legend-node portfolio-project-timeline__legend-node--end" />
          Completed
        </li>
        <li>
          <span class="portfolio-project-timeline__legend-node portfolio-project-timeline__legend-node--ongoing" />
          Ongoing
        </li>
        <li class="portfolio-project-timeline__legend-pair">
          <span class="portfolio-project-timeline__legend-item">
            <span class="portfolio-project-timeline__legend-pause" />
            Paused
          </span>
          <span class="portfolio-project-timeline__legend-item">
            <span class="portfolio-project-timeline__legend-branch" />
            Branch
          </span>
        </li>
      </ul>
      <div
        class="portfolio-project-timeline__board"
        data-timeline-inputs={JSON.stringify(inputs)}
        style={
          {
            "--pt-months": String(model.months.length),
            "--pt-lanes": String(model.laneCount),
            "--pt-row-h": `${geometry.rowHeight}px`,
            "--pt-graph-w": `${geometry.svgWidth}px`,
            gridTemplateRows: geometry.rowHeights.map((height) => `${height}px`).join(" "),
          } as Record<string, string>
        }
      >
        <div class="portfolio-project-timeline__months" aria-hidden="true">
          {model.months.map((month, index) => {
            if (month.kind === "gap") {
              return (
                <div
                  class="portfolio-project-timeline__month portfolio-project-timeline__month--gap"
                  data-month={month.key}
                  style={{ gridRow: String(index + 1) }}
                >
                  <span class="portfolio-project-timeline__gap-label">{month.label}</span>
                </div>
              )
            }
            const prev = [...model.months.slice(0, index)]
              .reverse()
              .find((entry) => entry.kind === "month")
            const showYear = !prev || prev.year !== month.year
            return (
              <div
                class="portfolio-project-timeline__month"
                data-month={month.key}
                data-season={seasonForMonth(month.month)}
                data-year-digit={String(month.year % 10)}
                style={{ gridRow: String(index + 1) }}
              >
                {showYear && <span class="portfolio-project-timeline__year">{month.year}</span>}
                <span class="portfolio-project-timeline__month-label">
                  {monthLabelShort(month.month)}
                </span>
              </div>
            )
          })}
        </div>
        <div class="portfolio-project-timeline__graph" aria-hidden="true">
          <TimelineGraph model={model} />
        </div>
        <div class="portfolio-project-timeline__cards">
          {model.months.map((month, row) => {
            const tracks = tracksByStartRow.get(row) ?? []
            return (
              <div
                class="portfolio-project-timeline__card-slot"
                data-month={month.key}
                style={{ gridRow: String(row + 1) }}
              >
                {tracks.map((track) => {
                  const file = fileBySlug.get(track.slug)
                  if (!file) return null
                  return <ProjectTimelineCard file={file} color={track.color} />
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function monthLabelShort(month: number): string {
  const date = new Date(Date.UTC(2000, month - 1, 1))
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .toUpperCase()
}

function seasonForMonth(month: number): "winter" | "spring" | "summer" | "fall" {
  if (month === 12 || month <= 2) return "winter"
  if (month <= 5) return "spring"
  if (month <= 8) return "summer"
  return "fall"
}

function whenParts(when: string | undefined): { year: number; month: number } | null {
  const key = whenKey(when)
  const match = key.match(/^(\d{4})\/(\d{2})$/)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]) }
}

function TimelineWhenLabel({ when }: { when?: string }) {
  const parts = whenParts(when)
  if (!parts) {
    const fallback = displayDate({ when })
    return fallback ? (
      <time class="portfolio-timeline__date">{fallback}</time>
    ) : (
      <span class="portfolio-timeline__date" aria-hidden="true" />
    )
  }
  return (
    <time
      class="portfolio-timeline__date"
      dateTime={`${parts.year}-${String(parts.month).padStart(2, "0")}`}
      data-season={seasonForMonth(parts.month)}
      data-year-digit={String(parts.year % 10)}
    >
      <span class="portfolio-timeline__year">{parts.year}</span>
      <span class="portfolio-timeline__month-label">{monthLabelShort(parts.month)}</span>
    </time>
  )
}

function TimelineGroupRow({ group, section }: { group: TimelineGroup; section: Section }) {
  const hasSpotlight = group.items.some((file) => frontmatter(file).significance === "spotlight")
  const hasFeatured = group.items.some((file) => frontmatter(file).significance === "featured")
  const category =
    hasSpotlight || hasFeatured
      ? ` portfolio-timeline__group--${hasSpotlight ? "spotlight" : "featured"}`
      : ""
  if (group.items.length === 1) {
    return <TimelineRow file={group.items[0]} section={section} />
  }

  return (
    <li
      class={`portfolio-timeline__group${category}`}
      data-timeline-group
      data-significance={hasSpotlight ? "spotlight" : hasFeatured ? "featured" : undefined}
    >
      <TimelineWhenLabel when={group.when} />
      <div class="portfolio-timeline__rail" aria-hidden="true">
        <span />
      </div>
      <div class="portfolio-timeline__group-panel">
        <button
          type="button"
          class="portfolio-timeline__summary"
          data-timeline-toggle
          aria-expanded="false"
        >
          <span class="portfolio-timeline__chevron" aria-hidden="true">
            ▾
          </span>
          <span class="portfolio-timeline__summary-title">{group.summary}</span>
          <span class="portfolio-timeline__summary-count">
            {countLabel(section, group.items.length)}
          </span>
        </button>
        <ol class="portfolio-timeline__children" data-timeline-children hidden>
          {group.items.map((file) => (
            <TimelineRow file={file} section={section} showDate={false} />
          ))}
        </ol>
      </div>
    </li>
  )
}

function TagCollection({ tag, allFiles }: { tag: string; allFiles: PortfolioFile[] }) {
  const items = portfolioEntries(allFiles)
    .filter((file) => fileMatchesTag(file, tag))
    .sort(compareTagGallery)
  const countLabelText =
    items.length === 1 ? "1 entry with this tag" : `${items.length} entries with this tag`

  return (
    <main
      class="portfolio-collection portfolio-tag-page"
      data-portfolio-collection="tags"
      data-view="gallery"
    >
      <div class="portfolio-heading">
        <div>
          <a class="portfolio-back" href="/tags/">
            ← Tags
          </a>
          <p>{countLabelText}</p>
          <h1>{displayTagHeading(tag)}</h1>
        </div>
      </div>
      {items.length === 0 ? (
        <p class="portfolio-filters__empty">No portfolio entries use this tag.</p>
      ) : (
        <ul class="portfolio-grid" data-view-panel="gallery">
          {items.map((file, index) => {
            const section = sectionOf(file)!
            return <CollectionCard file={file} section={section} eager={index < 4} />
          })}
        </ul>
      )}
    </main>
  )
}

function TagIndex({ allFiles }: { allFiles: PortfolioFile[] }) {
  const tags = allPortfolioTags(allFiles)
  const total = tags.reduce((sum, entry) => sum + entry.count, 0)

  return (
    <main
      class="portfolio-collection portfolio-tag-page"
      data-portfolio-collection="tags"
      data-view="gallery"
    >
      <div class="portfolio-heading">
        <div>
          <p>
            {tags.length} tag{tags.length === 1 ? "" : "s"}
            {" · "}
            {total} tagged entr{total === 1 ? "y" : "ies"}
          </p>
          <h1>Tags</h1>
        </div>
      </div>
      {tags.length === 0 ? (
        <p class="portfolio-filters__empty">No tags yet.</p>
      ) : (
        <ul class="portfolio-tag-cloud" aria-label="All tags">
          {tags.map(({ tag, count }) => (
            <li>
              <a href={tagHref(tag)}>
                <span class="portfolio-tag-cloud__name">{displayTag(tag)}</span>
                <span class="portfolio-tag-cloud__count">{count}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function Collection({ section, allFiles }: { section: Section; allFiles: PortfolioFile[] }) {
  const visits = publicVisitsLabel(
    allFiles.find((file) => file.slug === `${section}/index`)?.portfolioCollectionVisits as
      PublicVisits | undefined,
    "entry",
  )
  const items = itemsForSection(allFiles, section)
  const galleryItems = [...items].sort((a, b) => compareGallery(a, b, section))
  const title = section[0].toUpperCase() + section.slice(1)
  const grouped = section === "projects" ? null : groupTimelineEntries(items, section, allFiles)
  const tags = collectionTags(items)

  return (
    <main class="portfolio-collection" data-portfolio-collection={section} data-view="gallery">
      <div class="portfolio-heading">
        <div class="collection-horizon">
          <h1>{title}</h1>
          {visits && (
            <p class="portfolio-collection__visits" data-portfolio-collection-visits>
              {visits}
            </p>
          )}
        </div>
        <p data-collection-count>
          <span data-collection-count-visible>{items.length}</span>
          {" of "}
          {items.length} entries
        </p>
        <div class="portfolio-heading__actions">
          <div class="portfolio-heading__toggles">
            <div
              class="portfolio-view-toggle"
              role="group"
              aria-label="Sort order"
              data-sort-toggle
            >
              <button type="button" data-sort-mode="significance" aria-pressed="true">
                Highlights first
              </button>
              <button type="button" data-sort-mode="date" aria-pressed="false">
                Newest first
              </button>
            </div>
            <div class="portfolio-view-toggle" role="group" aria-label="View mode">
              <button type="button" data-view-mode="gallery" aria-pressed="true">
                Gallery
              </button>
              <button type="button" data-view-mode="timeline" aria-pressed="false">
                Timeline
              </button>
            </div>
          </div>
          <button
            type="button"
            class="portfolio-filter-toggle"
            data-filter-toggle
            aria-expanded="false"
            aria-controls="portfolio-filters-panel"
          >
            Filter
            <span class="portfolio-filter-toggle__badge" data-filter-badge hidden>
              0
            </span>
          </button>
        </div>
      </div>
      <CollectionFilters tags={tags} />
      <ul class="portfolio-grid" data-view-panel="gallery">
        {galleryItems.map((file, index) => (
          <CollectionCard file={file} section={section} eager={index < 4} />
        ))}
      </ul>
      {section === "projects" ? (
        <ProjectTimeline files={items} />
      ) : (
        <ol class="portfolio-timeline" data-view-panel="timeline" hidden>
          {grouped!.map((group) => (
            <TimelineGroupRow group={group} section={section} />
          ))}
        </ol>
      )}
    </main>
  )
}

function coverPhotos(allFiles: PortfolioFile[]): CoverPhoto[] {
  const file = allFiles.find((candidate) => cleanSlug(candidate) === "coverflow")
  if (!file) return []
  const photos = frontmatter(file).photos
  if (!Array.isArray(photos)) return []
  return photos.filter((photo) => typeof photo?.src === "string" && photo.src.length > 0)
}

let cachedLinkIcons: LinkIconMap | null = null

/** Infer `:key:` shortcodes from filenames in `content/assets/icons/`. */
function linkIcons(): LinkIconMap {
  if (cachedLinkIcons) return cachedLinkIcons
  const dir = path.join(process.cwd(), "content", "assets", "icons")
  try {
    cachedLinkIcons = linkIconMapFromFilenames(fs.readdirSync(dir))
  } catch {
    cachedLinkIcons = {}
  }
  return cachedLinkIcons
}

function homeJsx(nodes: HomeNode[]) {
  return toJsxRuntime({ type: "root", children: nodes } as Parameters<typeof toJsxRuntime>[0], {
    Fragment,
    jsx,
    jsxs,
    elementAttributeNameCase: "html",
  })
}

function prepareHomeContent(node: HomeNode) {
  if (/^h[1-6]$/.test(node.tagName ?? "")) {
    node.children = node.children?.filter((child) => child.properties?.role !== "anchor")
  }
  // Modal history changes the document URL while the homepage stays mounted.
  // Keep lazy assets and narrative links stable underneath those entry URLs.
  if (node.tagName === "a" && typeof node.properties?.href === "string") {
    const href = node.properties.href
    if (href === RESUME_HREF || /^\/?resume\/?$/.test(href)) {
      node.properties["data-router-ignore"] = true
    }
    if (!/^[a-z][a-z\d+.-]*:|^\/\//i.test(href)) {
      const url = new URL(href, "https://portfolio.local/")
      node.properties.href = `${url.pathname}${url.search}${url.hash}`
    }
  }
  if (node.tagName === "img" && node.properties?.src) {
    const src = imageVariant(normalizeImageSrc(String(node.properties.src)), "small")
    const preview = imageVariant(src, "preview")
    Object.assign(node.properties, {
      src,
      loading: "lazy",
      decoding: "async",
      width: 800,
      height: 500,
      ...(src !== preview
        ? {
            srcSet: `${preview} 256w, ${src} 800w`,
            sizes: "(max-width: 720px) calc(100vw - 48px), 420px",
          }
        : {}),
    })
  }
  if (node.tagName === "p") {
    const images = node.children?.filter((child) => child.tagName === "img") ?? []
    if (
      images.length === 1 &&
      node.children?.every(
        (child) => child.tagName === "img" || (child.type === "text" && !child.value?.trim()),
      )
    ) {
      const image = images[0].properties ?? {}
      const caption = String(image.alt ?? "")
      node.properties = {
        ...node.properties,
        className: ["home-chapter-media"],
        role: "button",
        tabIndex: 0,
        "aria-label": `Expand ${caption || "photo"}`,
        "data-portfolio-lightbox": "",
        "data-lightbox-src": imageVariant(normalizeImageSrc(String(image.src)), "full"),
        "data-lightbox-caption": caption,
      }
    }
  }
  node.children?.forEach(prepareHomeContent)
}

function Newsletter({ post }: { post?: NewsletterPost }) {
  if (!post || !isRecentNewsletter(post)) return null
  return (
    <section
      class="portfolio-home-section portfolio-home-writing"
      aria-labelledby="newsletter-title"
    >
      <article class="newsletter-card" id="newsletter">
        <div class="newsletter-card__copy">
          <p class="newsletter-card__eyebrow">From my notebook · {formatMonthYear(post.pubDate)}</p>
          <h2 id="newsletter-title">{post.title}</h2>
          <p>{post.description}</p>
          <a href={post.link} target="_blank" rel="noreferrer">
            Read on Substack <span aria-hidden="true">↗</span>
          </a>
        </div>
        {post.thumbnail && (
          <img
            src={post.thumbnail}
            alt=""
            width="640"
            height="400"
            loading="lazy"
            decoding="async"
          />
        )}
      </article>
    </section>
  )
}

function PhotoCoverflow({ allFiles }: { allFiles: PortfolioFile[] }) {
  const photos = coverPhotos(allFiles)
  if (!photos.length) return null
  return (
    <section class="home-photo-reel" aria-label="A few moments along the way">
      <div class="portfolio-coverflow">
        <div
          class="portfolio-coverflow__viewport"
          data-portfolio-reel
          data-reel-autoplay
          tabindex={0}
        >
          {photos.map((photo, index) => {
            const src = imageVariant(normalizeImageSrc(photo.src ?? ""), "small")
            const caption = photo.caption ?? ""
            const media = (
              <>
                <img
                  src={src}
                  alt={caption}
                  width="800"
                  height="600"
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  {...(index === 0 ? { fetchpriority: "high" as const } : {})}
                />
                <figcaption>
                  <span class="print-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
                  </span>
                  <span>{caption}</span>
                  {photo.link && <span class="home-photo-reel__story">View story ↗</span>}
                </figcaption>
              </>
            )
            return photo.link ? (
              <a class="portfolio-coverflow__item" href={photo.link}>
                {media}
              </a>
            ) : (
              <figure
                class="portfolio-coverflow__item"
                data-portfolio-lightbox
                data-lightbox-src={imageVariant(src, "full")}
                data-lightbox-caption={caption}
                role="button"
                tabindex={0}
                aria-label={`Expand ${caption}`}
              >
                {media}
              </figure>
            )
          })}
        </div>
        <div class="portfolio-coverflow__controls">
          <button type="button" data-reel-previous aria-label="Previous photo">
            ←
          </button>
          <button
            type="button"
            data-reel-pause
            aria-label="Pause automatic photos"
            aria-pressed="false"
          >
            <svg
              data-reel-pause-icon
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M7 5h3v14H7zM14 5h3v14h-3z" />
            </svg>
            <svg
              data-reel-play-icon
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button type="button" data-reel-next aria-label="Next photo">
            →
          </button>
        </div>
      </div>
    </section>
  )
}

function HomeProject({ file }: { file: PortfolioFile }) {
  const data = frontmatter(file)
  const story = (file as { homeProjectStory?: HomeProjectStory }).homeProjectStory ?? {}
  const distinctResult =
    story.result && story.result !== data.description && story.result !== story.contribution
  return (
    <li class="home-project">
      <div class="home-project__copy">
        <p class="home-project__meta">
          {displayDate(data)}
          {data.from && <> · {data.from}</>}
        </p>
        <h3>
          <a href={linkFor(file)} data-portfolio-open={cleanSlug(file)}>
            {data.title} <span aria-hidden="true">↗</span>
          </a>
        </h3>
        {!story.contribution && data.description && <p>{data.description}</p>}
        {story.contribution && (
          <p class="home-project__detail">
            <span>My contribution</span>
            {story.contribution}
          </p>
        )}
        {distinctResult && (
          <p class="home-project__detail">
            <span>The result</span>
            {story.result}
          </p>
        )}
      </div>
    </li>
  )
}

function HomeMilestone({ file }: { file: PortfolioFile }) {
  const data = frontmatter(file)
  const image = entryImages(file, 1)[0]
  return (
    <li class="home-milestone" data-significance={visibleSignificance(data.significance)}>
      <a href={linkFor(file)} data-portfolio-open={cleanSlug(file)}>
        {image && (
          <img
            src={imageVariant(image.src, "small")}
            alt={image.alt}
            srcSet={`${imageVariant(image.src, "preview")} 256w, ${imageVariant(image.src, "small")} 800w`}
            sizes="(max-width: 720px) calc(100vw - 48px), (max-width: 1000px) 45vw, 560px"
            width="800"
            height="500"
            loading="lazy"
            decoding="async"
          />
        )}
        <div class="home-milestone__body">
          <p class="home-milestone__meta">
            {data.from}
            {data.from && " · "}
            {displayDate(data)}
          </p>
          <h3>
            {data.title}
            <span aria-hidden="true">↗</span>
          </h3>
          {data.description && <p>{data.description}</p>}
        </div>
      </a>
    </li>
  )
}

function HomeChapter({
  heading,
  nodes,
  index,
  allFiles,
  additionalProjects,
}: {
  heading: HomeNode
  nodes: HomeNode[]
  index: number
  allFiles: PortfolioFile[]
  additionalProjects: PortfolioFile[]
}) {
  const id = String(heading.properties?.id ?? `home-chapter-${index}`)
  if (homeText(heading) === HOME_MORE_WORK_HEADING) {
    if (!additionalProjects.length) return null
    return (
      <section
        class="portfolio-home-section home-chapter home-additional-work"
        id={id}
        aria-labelledby={`${id}-title`}
      >
        <header class="home-chapter__heading">
          <h2 id={`${id}-title`}>{homeText(heading)}</h2>
        </header>
        {nodes.some((node) => homeText(node).trim()) && (
          <div class="home-chapter__intro">{homeJsx(nodes)}</div>
        )}
        <ul class="home-additional-work__stories">
          {additionalProjects.map((file) => (
            <HomeProject file={file} />
          ))}
        </ul>
      </section>
    )
  }
  const lead: HomeNode[] = []
  const groups: HomeNode[][] = []
  for (const node of nodes) {
    if (node.tagName === "h3") groups.push([node])
    else if (groups.length) groups[groups.length - 1].push(node)
    else lead.push(node)
  }
  const milestones = id === "a-few-milestones-along-the-way"
  const linkedAwards: PortfolioFile[] = []
  if (milestones) {
    const visit = (node: HomeNode) => {
      if (node.tagName === "a") {
        const file = allFiles.find(
          (file) => linkFor(file) === node.properties?.href && sectionOf(file) === "awards",
        )
        if (file && !linkedAwards.includes(file)) linkedAwards.push(file)
      }
      node.children?.forEach(visit)
    }
    lead.filter((node) => node.tagName === "ul").forEach(visit)
  }
  const photoAwards = linkedAwards.filter((file) => entryImages(file, 1).length)
  const textAwards = linkedAwards.filter((file) => !entryImages(file, 1).length)
  if (id === "lets-build-something-useful") {
    const paragraphs = lead.filter((node) => node.tagName === "p")
    const actions = paragraphs[1]?.children?.filter((node) => node.tagName === "a") ?? []
    return (
      <section
        class={`portfolio-home-section home-chapter home-chapter--${id} home-contact`}
        id={id}
        aria-labelledby={`${id}-title`}
      >
        <div class="home-contact__copy">
          <h2 id={`${id}-title`}>{homeText(heading)}</h2>
          {homeJsx(paragraphs.slice(0, 1))}
        </div>
        <div class="home-contact__links">
          <nav class="home-contact__actions" aria-label="Get in touch">
            {homeJsx(actions)}
          </nav>
          <div class="home-contact__elsewhere">{homeJsx(paragraphs.slice(2))}</div>
        </div>
      </section>
    )
  }
  // A standalone project or archive action belongs to the whole chapter.
  const trailingLinks: HomeNode[] = []
  const lastGroup = groups.at(-1)
  if (lastGroup) {
    const linkIndex = lastGroup.findIndex(
      (node) =>
        node.tagName === "p" &&
        node.children?.some(
          (child) =>
            child.tagName === "a" &&
            /^\/(?:tags\/|projects\/|awards\/)/.test(String(child.properties?.href ?? "")),
        ) &&
        node.children.every(
          (child) => child.tagName === "a" || (child.type === "text" && !child.value?.trim()),
        ),
    )
    if (linkIndex >= 0) trailingLinks.push(...lastGroup.splice(linkIndex))
  }
  return (
    <section
      class={`portfolio-home-section home-chapter home-chapter--${id}`}
      id={id}
      aria-labelledby={`${id}-title`}
    >
      <header class="home-chapter__heading">
        <h2 id={`${id}-title`}>{homeText(heading)}</h2>
      </header>
      {linkedAwards.length > 0 && (
        <div class="home-milestones">
          {photoAwards.length > 0 && (
            <ul class="home-milestones__photos" data-count={photoAwards.length}>
              {photoAwards.map((file) => (
                <HomeMilestone file={file} />
              ))}
            </ul>
          )}
          {textAwards.length > 0 && (
            <ul class="home-milestones__notes">
              {textAwards.map((file) => (
                <HomeMilestone file={file} />
              ))}
            </ul>
          )}
        </div>
      )}
      {lead.length > 0 && (
        <div class="home-chapter__intro">
          {homeJsx(milestones ? lead.filter((node) => node.tagName !== "ul") : lead)}
        </div>
      )}
      {groups.length > 0 && (
        <div class="home-chapter__groups">
          {groups.map((group) => (
            <div class="home-chapter__group">{homeJsx(group)}</div>
          ))}
        </div>
      )}
      {trailingLinks.length > 0 && (
        <nav class="home-chapter__actions" aria-label="Explore this chapter">
          {homeJsx(trailingLinks)}
        </nav>
      )}
    </section>
  )
}

function HomeProjects({ allFiles }: { allFiles: PortfolioFile[] }) {
  const projects = itemsForSection(allFiles, "projects")
  const selected = selectHomeProjects(projects)
  if (!selected.length) return null
  const model = buildProjectTimeline(projectTimelineInputs(projects))
  const firstMonth = model
    ? [...model.months].reverse().find((month) => month.kind === "month")
    : undefined
  const firstDate = firstMonth
    ? new Date(Date.UTC(firstMonth.year, firstMonth.month - 1, 1))
    : undefined
  const hackathons = projects.filter((file) => fileMatchesTag(file, "hackathon"))
  const hackathonAwards = itemsForSection(allFiles, "awards").filter((file) =>
    fileMatchesTag(file, "hackathon"),
  ).length
  const stats = [
    { label: "Projects", value: projects.length, href: sectionHref("projects") },
    { label: "Hackathon builds", value: hackathons.length, href: tagHref("hackathon") },
    { label: "Hackathon awards", value: hackathonAwards, href: tagHref("hackathon") },
  ]

  return (
    <section
      class="portfolio-home-section portfolio-home-projects"
      id="selected-projects"
      aria-labelledby="selected-projects-title"
    >
      <header class="portfolio-home-projects__heading">
        <h2 id="selected-projects-title">Selected projects</h2>
        <dl class="portfolio-home-projects__stats">
          {stats.map(({ label, value, href }) => (
            <div>
              <dt>
                <a href={href}>{label}</a>
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>
      {model && firstDate && (
        <div class="portfolio-home-journey">
          <div class="portfolio-home-journey__dates">
            <span>Present</span>
            <div class="portfolio-home-journey__graph">
              <TimelineGraph model={model} preview />
            </div>
            <time dateTime={firstDate.toISOString().slice(0, 7)}>{formatMonthYear(firstDate)}</time>
          </div>
        </div>
      )}
      <ul
        class="portfolio-grid portfolio-home-projects__grid"
        aria-label="Selected project overview"
      >
        {selected.map((file) => (
          <CollectionCard file={file} section="projects" preview />
        ))}
      </ul>
      <nav class="portfolio-home-projects__links" aria-label="Explore portfolio">
        <a href={sectionHref("projects")}>
          All {projects.length} projects <span aria-hidden="true">↗</span>
        </a>
        <a href={`${sectionHref("projects")}?view=timeline`}>
          Full timeline <span aria-hidden="true">↗</span>
        </a>
        <a href={sectionHref("awards")}>
          {itemsForSection(allFiles, "awards").length} awards &amp; distinctions{" "}
          <span aria-hidden="true">↗</span>
        </a>
      </nav>
    </section>
  )
}

function Home(props: QuartzComponentProps) {
  const icons = linkIcons()
  const tree = props.tree as Parameters<typeof applyLinkIconsToHast>[0]
  applyLinkIconsToHast(tree, icons)
  prepareHomeContent(tree as HomeNode)
  const { intro, chapters } = homeChapters(tree as HomeNode)
  const chapterProjects = homeStoryProjectSlugs(chapters.flatMap((chapter) => chapter.nodes))
  const additionalProjects = selectHomeProjects(itemsForSection(props.allFiles, "projects")).filter(
    (file) => !chapterProjects.has(cleanSlug(file)),
  )
  // Quartz renders a second, CSS-hidden article after this component. Keep
  // just the intro there for search previews instead of duplicating every
  // chapter and image. renderPage gives us a per-page clone of the tree.
  ;(tree as HomeNode).children = intro
  const newsletter = (props.fileData as { portfolioNewsletter?: NewsletterPost })
    .portfolioNewsletter
  const counts = Object.fromEntries(
    sections.map((section) => [section, itemsForSection(props.allFiles, section).length]),
  )
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: "Prajwal Prashanth",
      url: "https://prajwal.is-a.dev",
      jobTitle: "Student Developer",
      sameAs: [
        "https://linkedin.com/in/prajwal-prashanth",
        "https://github.com/Toricane",
        "https://x.com/PrajwalP028",
      ],
    },
  }

  return (
    <main class="portfolio-home">
      <div class="portfolio-home-section portfolio-home-shell">
        <section class="portfolio-home-copy">
          <div class="harbour-location">
            <svg aria-hidden="true" width="16" height="18" viewBox="0 0 16 18" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4 0h8v2h2v2h2v6h-2v2h-2v2h-2v2H9v2H7v-2H6v-2H4v-2H2v-2H0V4h2V2h2zM6 4v1H5v4h1v1h4V9h1V5h-1V4z"
              />
            </svg>
            Vancouver, BC
          </div>
          <HarbourTitle />
          <div class="portfolio-home-markdown">
            {homeJsx(intro.filter((node) => node.tagName !== "ul"))}
          </div>
        </section>
        <HarbourMap awards={sectionHref("awards")} />
      </div>
      <section class="home-brief" id="about" aria-labelledby="about-title">
        <div>
          <h2 id="about-title">About me</h2>
          <div class="portfolio-home-markdown">
            {homeJsx(intro.filter((node) => node.tagName === "ul"))}
          </div>
          <nav class="portfolio-section-links" aria-label="Portfolio sections">
            {sections.map((section) => (
              <a href={sectionHref(section)}>
                <span>
                  {section}
                  <small>
                    {counts[section]} {section === "projects" ? "things built" : "distinctions"}
                  </small>
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </nav>
        </div>
        <PhotoCoverflow allFiles={props.allFiles} />
      </section>
      <HomeProjects allFiles={props.allFiles} />
      <div class="story-book">
        <nav class="story-guide" hidden aria-label="Story navigation">
          <details>
            <summary>
              <span>Stories</span>
              <strong /> <span aria-hidden="true">⌄</span>
            </summary>
            <div />
          </details>
          <a aria-label="Previous chapter">↑</a>
          <a aria-label="Next chapter">↓</a>
        </nav>
        {chapters.map((chapter, index) => (
          <HomeChapter
            {...chapter}
            index={index}
            allFiles={props.allFiles}
            additionalProjects={additionalProjects}
          />
        ))}
      </div>
      <Newsletter post={newsletter} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
    </main>
  )
}

function EntryHeading({ fileData, tree }: QuartzComponentProps) {
  const data = (fileData.frontmatter ?? {}) as Frontmatter
  const slug = String(fileData.slug ?? "")
  const section = sections.find((candidate) => slug.startsWith(`${candidate}/`))
  const hero = entryImages(fileData as PortfolioFile, 1)[0]
  const visits = section
    ? publicVisitsLabel(fileData.portfolioEntryVisits as PublicVisits | undefined, "entry")
    : undefined

  // renderPage provides a per-page clone; modals fetch this same rendered HTML.
  if (section === "projects") promoteProjectLinks(tree as Root)

  return (
    <div class="portfolio-entry-heading" data-portfolio-entry-heading>
      {section && (
        <a class="portfolio-back" href={sectionHref(section)}>
          ← {section}
        </a>
      )}
      {hero && (
        <figure class="portfolio-entry-cover">
          <img src={imageVariant(hero.src, "small")} alt={hero.alt || ""} decoding="async" />
        </figure>
      )}
      <h1>{data.title}</h1>
      {(data.from || displayDate(data) || visits) && (
        <p class="portfolio-entry-heading__meta">
          {data.from && <span>{data.from}</span>}
          {data.from && displayDate(data) && <span aria-hidden="true">·</span>}
          {displayDate(data) && <span>{displayDate(data)}</span>}
          {visits && (
            <>
              {(data.from || displayDate(data)) && <span aria-hidden="true">·</span>}
              <span data-portfolio-entry-visits>{visits}</span>
            </>
          )}
        </p>
      )}
      <TagList tags={data.tags} compact linked />
      {data.description && <p class="portfolio-entry-heading__description">{data.description}</p>}
      {(data.role || data.outcome) && (
        <dl class="portfolio-entry-facts">
          {data.role && (
            <div>
              <dt>Role</dt>
              <dd>{data.role}</dd>
            </div>
          )}
          {data.outcome && (
            <div>
              <dt>Outcome</dt>
              <dd>{data.outcome}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}

function SiteNav({ slug }: { slug: string }) {
  return (
    <header class="portfolio-nav">
      <a class="portfolio-nav__brand" href="/" aria-label="Prajwal Prashanth">
        <svg aria-hidden="true" width="34" height="24" viewBox="0 0 34 24" fill="currentColor">
          <path
            fill="var(--portfolio-copper)"
            d="M22 0h6v2h2v2h2v6h-2v2h-2v2h-6v-2h-2v-2h-2V4h2V2h2z"
          />
          <path d="M0 22v-4h3v-4h3v-4h3V6h3V2h4v4h3v4h3v4h3v-2h3v4h3v3h3v3H19v-4h-3v-4h-4v-4h-1v4H9v4H6v4z" />
        </svg>
        Prajwal<span class="portfolio-nav__surname"> Prashanth</span>
        <span class="portfolio-name-dot" aria-hidden="true">
          .
        </span>
      </a>
      <div class="portfolio-nav__actions">
        <div class="portfolio-nav__search-host" data-portfolio-search-host />
        <nav class="portfolio-nav__links" aria-label="Primary navigation">
          {primaryNavLinks(slug)}
        </nav>
        <div class="portfolio-theme" data-portfolio-theme>
          <button
            type="button"
            class="portfolio-theme__toggle"
            data-theme-toggle
            role="switch"
            aria-label="Dark mode"
            aria-checked="true"
          >
            <span class="portfolio-theme__track" aria-hidden="true">
              <span class="portfolio-theme__thumb" />
              <svg
                class="portfolio-theme__sun"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
              <svg
                class="portfolio-theme__moon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M20.9 13.1A9 9 0 0 1 10.9 3.1a9 9 0 1 0 10 10Z" />
              </svg>
            </span>
          </button>
        </div>
        <button
          type="button"
          class="portfolio-nav__menu-toggle"
          data-portfolio-menu-toggle
          aria-expanded="false"
          aria-controls="portfolio-nav-menu"
          aria-label="Open menu"
        >
          <span class="portfolio-nav__hamburger" aria-hidden="true" />
        </button>
        <nav
          id="portfolio-nav-menu"
          class="portfolio-nav__menu"
          data-portfolio-menu
          aria-label="Primary navigation"
          hidden
        >
          {primaryNavLinks(slug)}
        </nav>
      </div>
    </header>
  )
}

function ModalHost() {
  return (
    <div
      class="portfolio-modal"
      data-portfolio-modal
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
      hidden
    >
      <div class="portfolio-modal__backdrop" data-portfolio-modal-close aria-hidden="true" />
      <div class="portfolio-modal__panel" data-portfolio-modal-panel tabindex={-1}>
        <div class="portfolio-modal__controls">
          <button
            type="button"
            data-portfolio-modal-back
            aria-label="Back to related entry"
            title="Back to related entry"
            hidden
          >
            ↶
          </button>
          <nav
            class="portfolio-modal__navigation"
            aria-label="Browse entries"
            data-modal-navigation
            hidden
          >
            <button
              type="button"
              data-modal-step="-1"
              aria-label="Previous entry"
              aria-keyshortcuts="ArrowLeft"
              title="Previous entry (Left arrow)"
            >
              ←
            </button>
            <span data-modal-position aria-live="polite" aria-atomic="true" />
            <button
              type="button"
              data-modal-step="1"
              aria-label="Next entry"
              aria-keyshortcuts="ArrowRight"
              title="Next entry (Right arrow)"
            >
              →
            </button>
          </nav>
          <div class="portfolio-modal__utilities">
            <button
              type="button"
              data-portfolio-modal-enlarge
              aria-label="Open full page"
              title="Open full page"
            >
              ↗
            </button>
            <button
              type="button"
              data-portfolio-modal-close
              aria-label="Close"
              aria-keyshortcuts="Escape"
              title="Close (Escape)"
            >
              ×
            </button>
          </div>
        </div>
        <div class="portfolio-modal__scroll" data-portfolio-modal-body />
      </div>
      <nav class="portfolio-modal__minimap" data-modal-minimap aria-label="Gallery map" hidden>
        <div class="portfolio-modal__minimap-title">Gallery map</div>
        <svg preserveAspectRatio="none" />
      </nav>
    </div>
  )
}

function LightboxHost() {
  return (
    <div class="portfolio-lightbox" data-portfolio-lightbox-root hidden>
      <div class="portfolio-lightbox__backdrop" data-portfolio-lightbox-close tabindex={-1} />
      <button
        type="button"
        class="portfolio-lightbox__close"
        data-portfolio-lightbox-close
        aria-label="Close image"
      >
        ×
      </button>
      <figure
        class="portfolio-lightbox__figure"
        role="dialog"
        aria-modal="true"
        aria-label="Expanded photo"
        data-portfolio-lightbox-panel
        tabindex={-1}
      >
        <img data-portfolio-lightbox-image alt="" />
        <figcaption data-portfolio-lightbox-caption hidden />
      </figure>
    </div>
  )
}

function SiteFooter({ stats }: { stats?: PublicVisits }) {
  const visits = publicVisitsLabel(stats)
  return (
    <footer class="portfolio-footer">
      <div class="portfolio-footer__meta">
        <span>© {new Date().getFullYear()} Prajwal Prashanth</span>
        {visits && <span class="portfolio-footer__visits">{visits}</span>}
      </div>
      <nav aria-label="Footer navigation">
        <a href="/index.xml">RSS</a>
        <ResumeLink>Resume</ResumeLink>
        <a href="https://github.com/Toricane">GitHub</a>
        <a href="https://linkedin.com/in/prajwal-prashanth">LinkedIn</a>
      </nav>
    </footer>
  )
}

function LinkIconsData() {
  const icons = linkIcons()
  if (!Object.keys(icons).length) return null
  return (
    <script
      type="application/json"
      data-portfolio-link-icons
      dangerouslySetInnerHTML={{ __html: JSON.stringify(icons) }}
    />
  )
}

export default (() => {
  const Portfolio: QuartzComponent = (props: QuartzComponentProps) => {
    const slug = String(props.fileData.slug ?? "")
    const folder = sections.find((section) => slug === `${section}/index`)
    const dataOnly = slug === "404" || slug === "coverflow"
    const isTagIndex = slug === "tags" || slug === "tags/index"
    const tagName =
      slug.startsWith("tags/") && slug !== "tags/index" ? slug.slice("tags/".length) : null

    return (
      <div class="portfolio-component">
        <SiteNav slug={slug} />
        {slug === "index" ? (
          <Home {...props} />
        ) : folder ? (
          <Collection section={folder} allFiles={props.allFiles} />
        ) : isTagIndex ? (
          <TagIndex allFiles={props.allFiles} />
        ) : tagName ? (
          <TagCollection tag={tagName} allFiles={props.allFiles} />
        ) : dataOnly ? null : (
          <EntryHeading {...props} />
        )}
        <SiteFooter
          stats={
            props.allFiles.find((file) => file.slug === "index")?.portfolioPublicVisits as
              PublicVisits | undefined
          }
        />
        <ModalHost />
        <LightboxHost />
        <LinkIconsData />
      </div>
    )
  }

  Portfolio.css = styles
  Portfolio.beforeDOMLoaded = themeScript
  Portfolio.afterDOMLoaded = script
  return Portfolio
}) satisfies QuartzComponentConstructor
