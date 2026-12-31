import { homeText, type HomeNode } from "./homeContent"
import type { ProjectEvidence } from "./projectEvidence"
import type { ProjectSearchFields } from "./collectionSearch"

export type PublishedProjectDiscovery = {
  text: string
  evidence: ProjectEvidence[]
  passages: string[]
}
export type ProjectDiscoveryIndex = Record<
  string,
  { fields: ProjectSearchFields; evidence?: ProjectEvidence[]; passages?: string[] }
>

function publishedText(node: HomeNode): string {
  if (
    node.type === "comment" ||
    node.type === "raw" ||
    node.properties?.role === "anchor" ||
    /^(script|style)$/.test(node.tagName ?? "")
  )
    return ""
  if (node.type === "text") return node.value ?? ""
  return (
    node.children
      ?.map(publishedText)
      .join(node.tagName === "ul" || node.tagName === "ol" ? " " : "") ?? ""
  )
}

function collectPassages(node: HomeNode, target: string[]): void {
  const tag = node.tagName ?? ""
  if (
    node.type === "comment" ||
    node.type === "raw" ||
    node.properties?.role === "anchor" ||
    /^(script|style|pre|svg|table)$/.test(tag)
  ) {
    return
  }
  if (tag === "ul" || tag === "ol") {
    for (const child of node.children ?? []) collectPassages(child, target)
    return
  }
  if (tag === "p" || tag === "li" || tag === "blockquote") {
    const value = publishedText(node).replace(/\s+/g, " ").trim()
    if (value) target.push(value)
    return
  }
  if (/^h[3-6]$/.test(tag)) {
    const value = publishedText(node).replace(/\s+/g, " ").trim()
    if (value) target.push(value)
    return
  }
  for (const child of node.children ?? []) collectPassages(child, target)
}

function linkEvidence(node: HomeNode): ProjectEvidence | undefined {
  if (node.tagName !== "a") return
  const href = String(node.properties?.href ?? "").trim()
  if (!href || href.startsWith("#")) return
  const label = homeText(node).split("|")[0].trim()
  let url: URL
  try {
    url = new URL(href, "https://prajwal.is-a.dev/")
  } catch {
    return
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return

  const host = url.hostname.replace(/^www\./, "")
  const path = url.pathname
  if (host === "prajwal.is-a.dev" && /^\/(?:projects|awards)\//.test(path)) return
  if (
    (host === "youtube.com" && (url.searchParams.has("v") || /^\/(shorts|embed)\//.test(path))) ||
    (host === "youtu.be" && path.length > 1) ||
    (host === "loom.com" && /^\/(share|embed)\//.test(path)) ||
    (host === "vimeo.com" && /^\/\d+/.test(path)) ||
    /\.(?:mp4|webm|mov)$/i.test(path) ||
    /\bdemo[ -]video\b/i.test(label + " " + path)
  )
    return "video"
  if (/\breport\b/i.test(label)) return "report"
  if (/^(?:github\.com|gitlab\.com|codeberg\.org)$/.test(host) && /^\/[^/]+\/[^/]+/.test(path))
    return "source"
  if (/^(?:website|live (?:site|demo)|open timetable|published resume)$/i.test(label)) return "live"
}

/** Run on the rendered tree after unpublished content and template debt are removed. */
export function collectProjectDiscovery(tree: HomeNode): PublishedProjectDiscovery {
  const evidence = new Set<ProjectEvidence>()
  const text: string[] = []
  const prosePassages: string[] = []
  const linkPassages: string[] = []
  let section = ""
  function findEvidence(node: HomeNode) {
    const kind = linkEvidence(node)
    if (kind) evidence.add(kind)
    for (const child of node.children ?? []) findEvidence(child)
  }
  for (const node of tree.children ?? []) {
    const value = publishedText(node).replace(/\s+/g, " ").trim()
    if (/^h[12]$/.test(node.tagName ?? "")) {
      section = value.toLowerCase()
      if (
        value &&
        !/^(overview|role and constraints|process|result|reflection|gallery|links)$/.test(section)
      )
        text.push(value)
      continue
    }
    if (section === "engineering notebook" && value) evidence.add("notebook")
    if (section === "links") {
      findEvidence(node)
      collectPassages(node, linkPassages)
    } else if (section !== "gallery") {
      collectPassages(node, prosePassages)
    }
    if (value && section !== "gallery") text.push(value)
  }
  return {
    text: text.join(" "),
    evidence: [...evidence],
    passages: [...prosePassages, ...linkPassages],
  }
}
