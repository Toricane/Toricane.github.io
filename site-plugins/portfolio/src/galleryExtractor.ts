import fs from "node:fs/promises"
import path from "node:path"
import { applyPortfolioDates, stripSynthesizedModified } from "./dates"
import { hideContentDebt } from "./contentDebt"
import { loadThumbnailColor } from "./thumbnailColor"
import { imageVariant } from "./imageVariant"
import { homeProjectStory } from "./homeContent"
import { collectProjectDiscovery } from "./projectDiscovery"

type HastNode = {
  type?: string
  tagName?: string
  properties?: Record<string, unknown>
  value?: string
  children?: HastNode[]
}

export type GalleryImage = {
  src: string
  alt: string
}

/** Strip `/`, `./`, `../` so `../assets/foo.webp` becomes `assets/foo.webp`. */
function normalizeAssetSrc(src: string): string {
  let cleaned = src.trim().replace(/\\/g, "/").split("?")[0]?.split("#")[0] ?? ""
  if (!cleaned || cleaned.startsWith("http:") || cleaned.startsWith("https:")) return ""
  while (cleaned.startsWith("../") || cleaned.startsWith("./") || cleaned.startsWith("/")) {
    if (cleaned.startsWith("../")) cleaned = cleaned.slice(3)
    else if (cleaned.startsWith("./")) cleaned = cleaned.slice(2)
    else cleaned = cleaned.slice(1)
  }
  return cleaned
}

/** Resolve a content asset path and encode a PNG data URL for Satori OG images. */
async function loadOgCoverDataUrl(src: string): Promise<string | undefined> {
  const cleaned = normalizeAssetSrc(src)
  if (!cleaned) return undefined

  const root = process.cwd()
  // Resize directly from the original to avoid loss from intermediate variants.
  const original = imageVariant(cleaned, "full")
  const candidates = [path.join(root, "content", original), path.join(root, "public", original)]

  // Avoid static `import("sharp")` — tsup/esbuild rewrites it into a broken bundled chunk.
  type SharpPipeline = {
    rotate: () => SharpPipeline
    resize: (
      w: number,
      h: number,
      opts: {
        fit: string
        position: string
        background?: { r: number; g: number; b: number; alpha: number }
      },
    ) => SharpPipeline
    png: () => { toBuffer: () => Promise<Buffer> }
  }
  type SharpFn = (input: string) => SharpPipeline
  let sharpFn: SharpFn | undefined
  try {
    const dynamicImport = new Function("specifier", "return import(specifier)") as (
      specifier: string,
    ) => Promise<{ default?: SharpFn } & SharpFn>
    const mod = await dynamicImport("sharp")
    sharpFn = (mod.default ?? mod) as SharpFn
  } catch {
    return undefined
  }
  if (!sharpFn) return undefined

  for (const filePath of candidates) {
    try {
      await fs.access(filePath)

      const buf = await sharpFn(filePath)
        .rotate()
        .resize(480, 400, { fit: "cover", position: "centre" })
        .png()
        .toBuffer()
      return `data:image/png;base64,${buf.toString("base64")}`
    } catch {
      // try next candidate
    }
  }
  return undefined
}

function textOf(node: HastNode | undefined): string {
  if (!node) return ""
  if (typeof node.value === "string") return node.value
  if (!node.children?.length) return ""
  return node.children.map(textOf).join("")
}

export function collectGalleryImages(tree: HastNode): GalleryImage[] {
  const children = tree.children ?? []
  const images: GalleryImage[] = []
  let inGallery = false

  for (const child of children) {
    const tag = child.tagName?.toLowerCase()
    if (
      tag === "h1" ||
      tag === "h2" ||
      tag === "h3" ||
      tag === "h4" ||
      tag === "h5" ||
      tag === "h6"
    ) {
      const heading = textOf(child).trim().toLowerCase()
      inGallery = heading === "gallery"
      continue
    }
    if (!inGallery) continue

    const stack: HastNode[] = [child]
    while (stack.length) {
      const node = stack.pop()!
      if (node.tagName?.toLowerCase() === "img") {
        const src = String(node.properties?.src ?? "").trim()
        if (src) {
          images.push({
            src,
            alt: String(node.properties?.alt ?? "").trim(),
          })
          // Keep original paths in file metadata and Markdown exports, but send
          // thumbnails in the initial HTML before the browser starts fetching.
          node.properties = {
            ...node.properties,
            src: imageVariant(src, "small"),
            loading: "lazy",
            decoding: "async",
          }
        }
        continue
      }
      // The stack pops the last child first. Preserve source order without
      // reversing the HTML tree shared by the page and Markdown renderers.
      if (node.children) {
        for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i])
      }
    }
  }

  return images
}

export default function GalleryExtractor() {
  return {
    name: "GalleryExtractor",
    markdownPlugins() {
      return [
        () => {
          return (
            tree: Parameters<typeof hideContentDebt>[0],
            file: { value?: string | Buffer; data: Record<string, unknown> },
          ) => {
            hideContentDebt(tree)
            stripSynthesizedModified(
              file.value,
              file.data.frontmatter as Record<string, unknown> | undefined,
            )
            applyPortfolioDates(file.data)
          }
        },
      ]
    },
    htmlPlugins(ctx: { argv: { directory: string } }) {
      return [
        () => {
          return async (tree: HastNode, file: { data: Record<string, unknown> }) => {
            const images = collectGalleryImages(tree)
            file.data.galleryImages = images
            file.data.homeProjectStory = homeProjectStory(tree)
            const slug = file.data.slug
            if (slug === "coverflow") {
              file.data.unlisted = true
            }
            if (
              typeof slug === "string" &&
              /^projects\/[^/]+$/.test(slug) &&
              slug !== "projects/index"
            ) {
              file.data.projectDiscovery = collectProjectDiscovery(tree)
            }
            const first = images[0]?.src
            file.data.timelineThumbnailColor = first
              ? await loadThumbnailColor(first, ctx.argv.directory)
              : undefined
            file.data.ogCoverBase64 = first ? await loadOgCoverDataUrl(first) : undefined
          }
        },
      ]
    },
  }
}

GalleryExtractor.quartzCategory = "transformer" as const
