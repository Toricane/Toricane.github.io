import type { Element, Root, RootContent } from "hast"
import { homeText } from "./homeContent"

function isSection(node: RootContent): boolean {
  return node.type === "element" && /^h[12]$/.test(node.tagName)
}

// Prefer a usable artifact, then evidence of what was built. Event links,
// related entries, coverage, and additional versions stay in the references.
function actionPriority(anchor: Element): number | undefined {
  const href = String(anchor.properties.href ?? "")
  const label = homeText(anchor).split("|")[0].trim()
  if (!href || /^(?:#|\/\/?(?:projects|awards)\/)/i.test(href)) return
  if (/^(?:website|open timetable|live site|live demo|published resume)$/i.test(label)) return 0
  if (/\bdemo\b/i.test(label)) return 1
  if (/^(?:final lab report|report\b)/i.test(label)) return 2
  if (/^github$/i.test(label)) return 3
  if (/^https:\/\/(?:www\.)?devpost\.com\/software\//i.test(href)) return 4
}

/** Extract the strongest actions from the HTML clone. The Markdown export uses the source tree. */
export function extractProjectActions(tree: Root, award = false): Element[] {
  const nodes = tree.children
  const start = nodes.findIndex(
    (node) => node.type === "element" && node.tagName === "h2" && node.properties.id === "links",
  )
  if (start < 0) return []

  let end = start + 1
  while (end < nodes.length && !isSection(nodes[end])) end++
  const list = nodes
    .slice(start + 1, end)
    .find((node): node is Element => node.type === "element" && /^(ul|ol)$/.test(node.tagName))
  if (!list) return []

  const candidates = new Map<number, { item: Element; anchor: Element }>()
  for (const item of list.children) {
    if (item.type !== "element" || item.tagName !== "li") continue
    const children = item.children.filter((node) => node.type !== "text" || node.value.trim())
    const [child] = children
    if (children.length !== 1 || child.type !== "element") continue
    const content = child.tagName === "p" ? child.children : [child]
    const [anchor] = content
    if (content.length !== 1 || anchor.type !== "element" || anchor.tagName !== "a") continue
    if (award && !/^valedictorian speech$/i.test(homeText(anchor).trim())) continue
    const priority = award ? 1 : actionPriority(anchor)
    if (priority !== undefined && !candidates.has(priority))
      candidates.set(priority, { item, anchor })
  }

  const promoted = [...candidates]
    .sort(([a], [b]) => a - b)
    .slice(0, 3)
    .map(([, action]) => action)
  if (!promoted.length) return []
  const removed = new Set(promoted.map(({ item }) => item))
  list.children = list.children.filter((node) => node.type !== "element" || !removed.has(node))
  if (!list.children.some((node) => node.type !== "text" || node.value.trim())) {
    nodes.splice(nodes.indexOf(list), 1)
    end--
    const hasReferences = nodes
      .slice(start + 1, end)
      .some((node) => node.type !== "text" || node.value.trim())
    if (!hasReferences) nodes.splice(start, end - start)
  }
  return promoted.map(({ anchor }) => anchor)
}

/** Return true when the rendered HTML tree still contains a non-empty `## Links` section. */
export function hasLinksSection(tree: Root): boolean {
  const nodes = tree.children
  const start = nodes.findIndex(
    (node) => node.type === "element" && node.tagName === "h2" && node.properties.id === "links",
  )
  if (start < 0) return false

  let end = start + 1
  while (end < nodes.length && !isSection(nodes[end])) end++
  return nodes.slice(start + 1, end).some((node) => {
    if (node.type === "text") return node.value.trim().length > 0
    if (node.type === "element") {
      if (node.tagName === "ul" || node.tagName === "ol") {
        return node.children.some((child) => child.type === "element" && child.tagName === "li")
      }
      return homeText(node).trim().length > 0
    }
    return false
  })
}
