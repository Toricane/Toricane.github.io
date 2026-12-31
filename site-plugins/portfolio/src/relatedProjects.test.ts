import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import {
  normalizeProjectSlug,
  relatedByProject,
  selectRelatedProjects,
  type RelatedProjectCandidate,
} from "./relatedProjects"

function loadContentProjects(): RelatedProjectCandidate[] {
  const projectsDir = path.resolve(import.meta.dirname, "../../../content/projects")
  return fs
    .readdirSync(projectsDir)
    .filter((file) => file.endsWith(".md") && file !== "index.md")
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(projectsDir, file), "utf8")
      const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)
      const fmText = match ? match[1] : ""
      const tags: string[] = []
      let inTags = false
      let title = file.replace(/\.md$/, "")
      let description: string | undefined
      let parent: string | undefined
      let series: string | undefined
      let recency = 0

      for (const line of fmText.split(/\r?\n/)) {
        if (inTags) {
          if (/^\s*-\s+/.test(line)) {
            tags.push(
              line
                .replace(/^\s*-\s+/, "")
                .trim()
                .replace(/^["']|["']$/g, ""),
            )
            continue
          }
          inTags = false
        }
        const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
        if (!kv) continue
        const [, key, rawVal] = kv
        const val = rawVal.trim().replace(/^["']|["']$/g, "")
        if (key === "tags") {
          inTags = true
        } else if (key === "title") {
          title = val
        } else if (key === "description") {
          description = val
        } else if (key === "parent") {
          parent = val
        } else if (key === "series") {
          series = val
        } else if (key === "modified" || (key === "date" && recency === 0)) {
          const parsed = new Date(val).getTime()
          if (!Number.isNaN(parsed)) recency = parsed
        } else if (key === "when" && /^\d{4}\/\d{2}$/.test(val)) {
          const [year, month] = val.split("/").map(Number)
          recency = new Date(year, month - 1, 1).getTime()
        }
      }

      return {
        slug: `projects/${file.replace(/\.md$/, "")}`,
        title,
        description,
        tags,
        parent,
        series,
        recency,
      }
    })
}

test("curated picks preserve existing explicit pairs and have concise reasons", () => {
  const originalExplicit: Record<string, string[]> = {
    "this-website": ["vancouver-transit-tracker", "buildplate"],
    "closed-loop-motor-speed-controller": ["handy-andy", "paperclip-collecting-car"],
    "google-internal-announcements-rag-mvp": [
      "vancouver-ai-data-storytelling",
      "student-survey-analysis",
    ],
    "forgex-trading": ["buildplate", "cell-safe"],
    buildplate: ["forgex-trading", "resume-workflow"],
    "cell-safe": ["vancouver-ai-data-storytelling", "vancouver-transit-tracker"],
    "handy-andy": ["jarvis-for-the-visually-impaired", "closed-loop-motor-speed-controller"],
    "jarvis-for-the-visually-impaired": ["handy-andy", "hack-the-north-deaf-leppard"],
    "vancouver-ai-data-storytelling": ["vancouver-ai-semantic-maps", "cell-safe"],
  }

  for (const [slug, expected] of Object.entries(originalExplicit)) {
    const picks = relatedByProject[slug] ?? []
    assert.deepEqual(
      picks.map((pick) => pick.slug),
      expected,
      `Expected preserved explicit picks for ${slug}`,
    )
  }

  for (const [slug, picks] of Object.entries(relatedByProject)) {
    const seen = new Set<string>()
    for (const pick of picks) {
      assert.notEqual(pick.slug, slug, `Self-reference in ${slug}`)
      assert.equal(seen.has(pick.slug), false, `Duplicate pick ${pick.slug} in ${slug}`)
      seen.add(pick.slug)
      assert.ok(pick.reason.trim().length >= 20, `Reason too short for ${slug} -> ${pick.slug}`)
      assert.ok(pick.reason.trim().length <= 130, `Reason too long for ${slug} -> ${pick.slug}`)
    }
  }
})

test("curated recommendations cover all 40 content projects with balanced distribution", () => {
  const projects = loadContentProjects()
  assert.equal(projects.length, 40)

  const slugSet = new Set(projects.map((p) => normalizeProjectSlug(p.slug)))
  for (const [src, picks] of Object.entries(relatedByProject)) {
    assert.ok(slugSet.has(src), `Unknown curated source slug: ${src}`)
    for (const pick of picks) {
      assert.ok(slugSet.has(pick.slug), `Unknown curated target slug: ${src} -> ${pick.slug}`)
    }
  }

  const incoming = new Map<string, number>([...slugSet].map((slug) => [slug, 0]))
  let totalRecommendations = 0

  for (const project of projects) {
    const results = selectRelatedProjects(project, projects, { limit: 2 })
    assert.ok(results.length >= 1 && results.length <= 2)
    for (const result of results) {
      const target = normalizeProjectSlug(result.item.slug)
      incoming.set(target, (incoming.get(target) ?? 0) + 1)
      totalRecommendations += 1
    }
  }

  const unseen = [...incoming.entries()].filter(([, count]) => count === 0).map(([slug]) => slug)
  const maxIncoming = Math.max(...incoming.values())

  assert.equal(totalRecommendations, 80)
  assert.deepEqual(unseen, [])
  assert.ok(maxIncoming <= 4, `Expected max incoming <= 4, got ${maxIncoming}`)
  assert.ok((incoming.get("cell-safe") ?? 0) <= 4)
  assert.ok((incoming.get("stormhacks-pet-maker") ?? 0) <= 4)
})

test("fallback discounts generic hackathon tags and avoids forced matches", () => {
  const projects: RelatedProjectCandidate[] = [
    { slug: "projects/alpha", title: "Alpha", tags: ["hackathon", "In-Person"], recency: 100 },
    {
      slug: "projects/beta",
      title: "Beta",
      tags: ["hackathon", "In-Person", "Winner"],
      recency: 300,
    },
    { slug: "projects/gamma", title: "Gamma", tags: ["hackathon", "In-Person"], recency: 200 },
  ]

  const results = selectRelatedProjects(projects[0], projects, { curated: {} })
  assert.deepEqual(results, [])
})

test("fallback prefers rare specific shared topics over broad tags", () => {
  const projects: RelatedProjectCandidate[] = [
    {
      slug: "projects/target",
      title: "Target",
      tags: ["JavaScript", "Chess"],
      recency: 100,
    },
    {
      slug: "projects/chess-peer",
      title: "Chess Peer",
      tags: ["Chess"],
      recency: 100,
    },
    {
      slug: "projects/js-peer-1",
      title: "JS Peer 1",
      tags: ["JavaScript"],
      recency: 500,
    },
    {
      slug: "projects/js-peer-2",
      title: "JS Peer 2",
      tags: ["JavaScript"],
      recency: 400,
    },
    {
      slug: "projects/js-peer-3",
      title: "JS Peer 3",
      tags: ["JavaScript"],
      recency: 300,
    },
    {
      slug: "projects/js-peer-4",
      title: "JS Peer 4",
      tags: ["JavaScript"],
      recency: 200,
    },
  ]

  const results = selectRelatedProjects(projects[0], projects, { curated: {} })
  assert.equal(results.length, 1)
  assert.equal(results[0].item.slug, "projects/chess-peer")
  assert.equal(results[0].source, "topic")
})

test("fallback connects parent and series lineage even when only generic tags exist", () => {
  const projects: RelatedProjectCandidate[] = [
    {
      slug: "projects/round-2",
      title: "Round 2",
      tags: ["hackathon"],
      parent: "round-1",
      recency: 200,
    },
    {
      slug: "projects/round-1",
      title: "Round 1",
      tags: ["hackathon"],
      recency: 100,
    },
    {
      slug: "projects/round-3",
      title: "Round 3",
      tags: ["hackathon"],
      parent: "round-2",
      recency: 300,
    },
    {
      slug: "projects/unrelated-hack",
      title: "Unrelated Hack",
      tags: ["hackathon", "In-Person", "Winner"],
      recency: 900,
    },
  ]

  const results = selectRelatedProjects(projects[0], projects, { curated: {} })
  assert.deepEqual(
    results.map((r) => r.item.slug),
    ["projects/round-3", "projects/round-1"],
  )
  assert.ok(results.every((r) => r.source === "lineage"))
})
