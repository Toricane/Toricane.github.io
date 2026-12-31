export type CuratedRelatedPick = {
  /** Project slug without the `projects/` prefix. */
  slug: string
  /** Concise, specific explanation of why this project is related. */
  reason: string
}

export type RelatedProjectCandidate = {
  slug: string
  title?: string
  description?: string
  tags: string[]
  parent?: string
  series?: string
  recency: number
}

export type RelatedProjectSelection<T extends RelatedProjectCandidate> = {
  item: T
  reason?: string
  source: "curated" | "lineage" | "topic"
  score: number
}

export type SelectRelatedOptions = {
  limit?: number
  curated?: Record<string, readonly CuratedRelatedPick[]>
}

export const GENERIC_HACKATHON_TAGS = new Set([
  "hackathon",
  "in-person",
  "winner",
  "second-place",
  "honourable-mention",
])

export const BROAD_TOPIC_TAGS = new Set(["javascript", "python", "typescript", "web", "ai"])

export const MIN_FALLBACK_SCORE = 1.0

const GENERIC_HACKATHON_WEIGHT = 0.15
const BROAD_TOPIC_MULTIPLIER = 0.28
const LINEAGE_SCORE = 5.0

export function normalizeProjectSlug(slug: string | undefined): string {
  if (!slug) return ""
  const trimmed = slug.trim().replace(/^\/+|\/+$/g, "")
  if (!trimmed) return ""
  return trimmed.startsWith("projects/") ? trimmed.slice("projects/".length) : trimmed
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, "-")
}

export const relatedByProject: Record<string, readonly CuratedRelatedPick[]> = {
  "this-website": [
    {
      slug: "vancouver-transit-tracker",
      reason:
        "Another static-first web project built around custom client interactivity and fast data loading.",
    },
    {
      slug: "buildplate",
      reason:
        "Another portfolio platform designed to present engineering work beyond a bullet list.",
    },
  ],
  "closed-loop-motor-speed-controller": [
    {
      slug: "handy-andy",
      reason:
        "Another hardware build turning sensor and control feedback into smooth physical motion.",
    },
    {
      slug: "paperclip-collecting-car",
      reason: "Earlier motorized vehicle prototype built and tuned through physical iteration.",
    },
  ],
  "google-internal-announcements-rag-mvp": [
    {
      slug: "vancouver-ai-data-storytelling",
      reason:
        "Another AI system organizing large text collections for grounded exploration and Q&A.",
    },
    {
      slug: "student-survey-analysis",
      reason: "Earlier text-clustering prototype making unstructured feedback searchable by theme.",
    },
  ],
  "forgex-trading": [
    {
      slug: "buildplate",
      reason:
        "Another full-stack product combining a custom web interface with a dedicated backend database.",
    },
    {
      slug: "cell-safe",
      reason:
        "Another data-heavy analytical dashboard built to inspect large time-indexed records.",
    },
  ],
  buildplate: [
    {
      slug: "forgex-trading",
      reason:
        "Another full-stack web product built with structured data storage and real-time user workflows.",
    },
    {
      slug: "resume-workflow",
      reason:
        "Companion career tooling focused on presenting engineering work cleanly to recruiters.",
    },
  ],
  "cell-safe": [
    {
      slug: "vancouver-ai-data-storytelling",
      reason:
        "Another data-storytelling hackathon build turning raw records into clear public scenarios.",
    },
    {
      slug: "vancouver-transit-tracker",
      reason:
        "Companion Vancouver transit map exploring Waterfront and regional commuter movement.",
    },
  ],
  "handy-andy": [
    {
      slug: "jarvis-for-the-visually-impaired",
      reason:
        "Another assistive hardware prototype pairing speech interfaces with embedded computing.",
    },
    {
      slug: "closed-loop-motor-speed-controller",
      reason:
        "Hardware control lab focused on precise motor behavior rather than open-loop motion.",
    },
  ],
  "jarvis-for-the-visually-impaired": [
    {
      slug: "handy-andy",
      reason:
        "Another assistive hardware build translating between spoken language and physical output.",
    },
    {
      slug: "hack-the-north-deaf-leppard",
      reason:
        "Wearable accessibility prototype using edge vision to turn surroundings into live cues.",
    },
  ],
  "vancouver-ai-data-storytelling": [
    {
      slug: "vancouver-ai-semantic-maps",
      reason: "Round 2 entry turning 1,000 Canadians’ open-ended answers into 3D semantic maps.",
    },
    {
      slug: "cell-safe",
      reason:
        "Another hackathon project turning large urban datasets into an inspectable decision tool.",
    },
  ],

  "1alrdy": [
    {
      slug: "soda-carrying-car",
      reason: "Earlier student-built vehicle tuned for mechanical load and straight-line distance.",
    },
    {
      slug: "paperclip-collecting-car",
      reason: "Earlier prebuild car iterated around drivetrain mechanics and physical testing.",
    },
  ],
  "a-note-of-gratitude": [
    {
      slug: "boreal-express-visual-story",
      reason: "Another personal web story pairing custom visual pacing with optional audio.",
    },
    {
      slug: "this-website",
      reason:
        "Another Markdown-driven web project designed around quiet typography and custom reading UX.",
    },
  ],
  "bc-ai-roundtable-dialogues": [
    {
      slug: "platoai",
      reason:
        "Next round in the series, shifting from narrated roundtables to citation-grounded Q&A.",
    },
    {
      slug: "cursor-hackathon-societyai",
      reason:
        "Later hackathon build extending multi-persona policy debate into an interactive civic simulation.",
    },
  ],
  "bcjca-website": [
    {
      slug: "chess-tournament-manager",
      reason: "Companion browser tool built for running Swiss-system chess tournaments locally.",
    },
    {
      slug: "a-note-of-gratitude",
      reason:
        "Another handcrafted static web project focused on clean reading and custom visual presentation.",
    },
  ],
  "boreal-express-visual-story": [
    {
      slug: "a-note-of-gratitude",
      reason:
        "Another narrative web piece combining custom page pacing with optional audio storytelling.",
    },
    {
      slug: "vancouver-ai-data-storytelling",
      reason:
        "Another storytelling project structuring real-world events into an interactive visual narrative.",
    },
  ],
  calendai: [
    {
      slug: "hack-for-youth-timecraft-1st-place",
      reason:
        "Follow-up six-hour hackathon rebuild turning conversational scheduling into a standalone Flask app.",
    },
    {
      slug: "scoped",
      reason:
        "Another browser extension augmenting an everyday web workflow with integrated AI tools.",
    },
  ],
  "chess-tournament-manager": [
    {
      slug: "bcjca-website",
      reason: "Companion chess web project built for the BC Junior Chess Association community.",
    },
    {
      slug: "langara-etp-schedule",
      reason:
        "Another zero-backend JavaScript utility organizing structured rounds and schedules in the browser.",
    },
  ],
  "cursor-hackathon-societyai": [
    {
      slug: "bc-ai-roundtable-dialogues",
      reason:
        "Another multi-perspective dialogue prototype surfacing contrasting viewpoints on public questions.",
    },
    {
      slug: "platoai",
      reason:
        "Structured AI dialogue system built to explore nuanced opinions through back-and-forth debate.",
    },
  ],
  "hack-for-youth-timecraft-1st-place": [
    {
      slug: "calendai",
      reason:
        "Earlier Chrome extension exploring conversational Google Calendar planning with Gemini.",
    },
    {
      slug: "yvrhacks-yeetup-honourable-mention",
      reason:
        "Another solo Flask and Groq prototype built to handle natural-language student requests.",
    },
  ],
  "hack-the-north-2024-davinci-solve": [
    {
      slug: "nwhacks-2025-genimo",
      reason:
        "Another technical learning prototype using LLMs to clarify math and CS problem solving.",
    },
    {
      slug: "journeyhacks-latent-loop",
      reason: "Later hackathon build working with live spoken explanations and structured notes.",
    },
  ],
  "hack-the-north-deaf-leppard": [
    {
      slug: "jarvis-for-the-visually-impaired",
      reason:
        "Earlier wearable accessibility build pairing an edge camera with real-time sensory feedback.",
    },
    {
      slug: "handy-andy",
      reason:
        "Assistive hardware project bridging spoken English and accessible physical communication.",
    },
  ],
  "journeyhacks-latent-loop": [
    {
      slug: "the-catalyst",
      reason:
        "Another AI assistant updating structured personal notes and memory across evolving conversations.",
    },
    {
      slug: "hack-the-north-2024-davinci-solve",
      reason: "Voice-first AI prototype built around listening to spoken reasoning in real time.",
    },
  ],
  "langara-etp-schedule": [
    {
      slug: "web-summit-pack-coordinator",
      reason:
        "Another timetable interface organizing overlapping sessions and group schedules visually.",
    },
    {
      slug: "ubc-engineering-gpa-analysis",
      reason: "Another engineering-transfer student tool analyzing real local program data.",
    },
  ],
  "nwhacks-2025-genimo": [
    {
      slug: "hack-the-north-2024-davinci-solve",
      reason:
        "Another study-focused AI prototype helping learners work through technical concepts step by step.",
    },
    {
      slug: "spelling-garden",
      reason:
        "Another educational web app built for active, repeatable learning outside the classroom.",
    },
  ],
  "nwhacks-pulsera": [
    {
      slug: "peter-pan-longevity-for-everyone",
      reason:
        "Another health-focused AI prototype turning personal biometric context into conversational guidance.",
    },
    {
      slug: "stormhacks-pet-maker",
      reason:
        "Another hackathon build combining live webcam computer vision with an interactive web UI.",
    },
  ],
  "paperclip-collecting-car": [
    {
      slug: "soda-carrying-car",
      reason: "Follow-up MacNeill club car prebuild solving a heavier payload constraint.",
    },
    {
      slug: "1alrdy",
      reason: "Later 3D-printed mechanical car refined through timed speed and distance trials.",
    },
  ],
  "peter-pan-longevity-for-everyone": [
    {
      slug: "nwhacks-pulsera",
      reason:
        "Later health hackathon prototype combining physiological signals with conversational AI.",
    },
    {
      slug: "scrapyard-vancouver-itemon-2nd-place",
      reason:
        "Another Gemini prototype turning everyday photos into structured interactive outputs.",
    },
  ],
  platoai: [
    {
      slug: "bc-ai-roundtable-dialogues",
      reason:
        "Previous round exploring survey themes through generated multi-voice roundtable scripts.",
    },
    {
      slug: "google-internal-announcements-rag-mvp",
      reason:
        "Another retrieval-grounded Q&A app linking generated answers back to source records.",
    },
  ],
  "resume-workflow": [
    {
      slug: "this-website",
      reason:
        "Another Markdown-first publishing pipeline automating static output from structured source notes.",
    },
    {
      slug: "ubc-engineering-gpa-analysis",
      reason: "Another project using LaTeX to generate clean, reproducible technical documents.",
    },
  ],
  scoped: [
    {
      slug: "calendai",
      reason:
        "Another browser extension embedding AI workflows directly into an existing web portal.",
    },
    {
      slug: "vancouver-ai-semantic-maps",
      reason:
        "Another project using text embeddings to explore and filter large collections by meaning.",
    },
  ],
  "scrapyard-vancouver-itemon-2nd-place": [
    {
      slug: "stormhacks-pet-maker",
      reason:
        "Later hackathon build taking photo-to-character generation into interactive 3D with webcam input.",
    },
    {
      slug: "nwhacks-2025-genimo",
      reason:
        "Another Gemini-powered creative hackathon prototype turning user inputs into generated media.",
    },
  ],
  "soda-carrying-car": [
    {
      slug: "paperclip-collecting-car",
      reason:
        "Earlier MacNeill club vehicle prebuild using a similar battery-powered chassis approach.",
    },
    {
      slug: "1alrdy",
      reason: "Later Langara car build pushing drivetrain efficiency with 3D-printed parts.",
    },
  ],
  "spelling-garden": [
    {
      slug: "nwhacks-2025-genimo",
      reason:
        "Another educational tool turning study prompts into clear, self-paced practice material.",
    },
    {
      slug: "langara-etp-schedule",
      reason:
        "Another lightweight JavaScript web tool built to support everyday student workflows.",
    },
  ],
  "stormhacks-pet-maker": [
    {
      slug: "scrapyard-vancouver-itemon-2nd-place",
      reason:
        "Earlier hackathon game turning everyday photos into interactive AI-generated characters.",
    },
    {
      slug: "nwhacks-pulsera",
      reason:
        "Another webcam-driven hackathon app pairing real-time vision with a Next.js interface.",
    },
  ],
  "student-survey-analysis": [
    {
      slug: "vancouver-ai-semantic-maps",
      reason:
        "Direct continuation applying the same semantic map workflow to a 1,000-person national survey.",
    },
    {
      slug: "vancouver-ai-data-storytelling",
      reason: "Full four-round competition series that grew out of this school survey prototype.",
    },
  ],
  "the-catalyst": [
    {
      slug: "journeyhacks-latent-loop",
      reason:
        "Voice note prototype sharing the same challenge of revising structured memory over time.",
    },
    {
      slug: "peter-pan-longevity-for-everyone",
      reason:
        "Earlier AI coaching prototype pairing personal context with actionable daily suggestions.",
    },
  ],
  "ubc-engineering-gpa-analysis": [
    {
      slug: "vancouver-transit-tracker",
      reason:
        "Another Python data pipeline turning public Vancouver data into structured visual outputs.",
    },
    {
      slug: "resume-workflow",
      reason:
        "Another automated LaTeX workflow producing clean, repeatable publication-ready documents.",
    },
  ],
  "vancouver-ai-semantic-maps": [
    {
      slug: "bc-ai-roundtable-dialogues",
      reason:
        "Next round in the series, adding narrated multi-voice dialogues to the semantic maps.",
    },
    {
      slug: "student-survey-analysis",
      reason:
        "Earlier school survey map that established the clustering and hover-inspection layout.",
    },
  ],
  "vancouver-transit-tracker": [
    {
      slug: "cell-safe",
      reason:
        "Emergency-response model built around the same Waterfront Station transit corridors.",
    },
    {
      slug: "ubc-engineering-gpa-analysis",
      reason:
        "Another Python data pipeline extracting structured local stats into an inspectable view.",
    },
  ],
  "web-summit-pack-coordinator": [
    {
      slug: "yvrhacks-yeetup-honourable-mention",
      reason: "Earlier event-discovery prototype focused on helping people find relevant sessions.",
    },
    {
      slug: "langara-etp-schedule",
      reason:
        "Another interactive schedule tool organizing overlapping timetables into a clear shared view.",
    },
  ],
  "yvrhacks-yeetup-honourable-mention": [
    {
      slug: "hack-for-youth-timecraft-1st-place",
      reason:
        "Another solo Flask and Groq hackathon app built around structured natural-language queries.",
    },
    {
      slug: "web-summit-pack-coordinator",
      reason:
        "Another event-focused prototype helping attendees discover and plan sessions together.",
    },
  ],
}

function tagDocumentFrequencies(projects: readonly RelatedProjectCandidate[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const project of projects) {
    const unique = new Set(project.tags.map(normalizeTag).filter(Boolean))
    for (const tag of unique) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return counts
}

function sharedTagWeight(tag: string, totalProjects: number, docFreq: number): number {
  if (GENERIC_HACKATHON_TAGS.has(tag)) return GENERIC_HACKATHON_WEIGHT
  const idf = Math.log2((totalProjects + 1) / Math.max(docFreq, 1))
  if (BROAD_TOPIC_TAGS.has(tag)) return idf * BROAD_TOPIC_MULTIPLIER
  return idf
}

function isLineageRelated(
  current: RelatedProjectCandidate,
  other: RelatedProjectCandidate,
): boolean {
  const currentSlug = normalizeProjectSlug(current.slug)
  const otherSlug = normalizeProjectSlug(other.slug)
  if (normalizeProjectSlug(current.parent) === otherSlug) return true
  if (normalizeProjectSlug(other.parent) === currentSlug) return true
  const currentSeries = current.series?.trim().toLowerCase()
  const otherSeries = other.series?.trim().toLowerCase()
  return Boolean(currentSeries && otherSeries && currentSeries === otherSeries)
}

export function selectRelatedProjects<T extends RelatedProjectCandidate>(
  current: T,
  allProjects: readonly T[],
  options: SelectRelatedOptions = {},
): RelatedProjectSelection<T>[] {
  const limit = options.limit ?? 2
  if (limit <= 0) return []

  const curatedMap = options.curated ?? relatedByProject
  const currentSlug = normalizeProjectSlug(current.slug)
  const candidateBySlug = new Map<string, T>()

  for (const project of allProjects) {
    const shortSlug = normalizeProjectSlug(project.slug)
    if (!shortSlug || shortSlug === currentSlug || candidateBySlug.has(shortSlug)) continue
    candidateBySlug.set(shortSlug, project)
  }

  const selected: RelatedProjectSelection<T>[] = []
  const pickedSlugs = new Set<string>()

  for (const pick of curatedMap[currentSlug] ?? []) {
    if (selected.length >= limit) break
    const targetSlug = normalizeProjectSlug(pick.slug)
    if (!targetSlug || targetSlug === currentSlug || pickedSlugs.has(targetSlug)) continue
    const target = candidateBySlug.get(targetSlug)
    if (!target) continue
    pickedSlugs.add(targetSlug)
    selected.push({
      item: target,
      reason: pick.reason.trim() || undefined,
      source: "curated",
      score: 100 - selected.length,
    })
  }

  if (selected.length >= limit) return selected

  const docFreqs = tagDocumentFrequencies(allProjects)
  const totalProjects = Math.max(allProjects.length, 1)
  const currentTags = new Set(current.tags.map(normalizeTag).filter(Boolean))

  const fallback: RelatedProjectSelection<T>[] = []
  for (const [otherSlug, other] of candidateBySlug.entries()) {
    if (pickedSlugs.has(otherSlug)) continue
    const lineage = isLineageRelated(current, other)
    let topicScore = 0
    const otherTags = new Set(other.tags.map(normalizeTag).filter(Boolean))
    for (const tag of otherTags) {
      if (!currentTags.has(tag)) continue
      topicScore += sharedTagWeight(tag, totalProjects, docFreqs.get(tag) ?? 1)
    }

    const totalScore = (lineage ? LINEAGE_SCORE : 0) + topicScore
    if (totalScore < MIN_FALLBACK_SCORE) continue

    fallback.push({
      item: other,
      reason: lineage ? "Part of the same multi-part project series." : undefined,
      source: lineage ? "lineage" : "topic",
      score: totalScore,
    })
  }

  fallback.sort(
    (a, b) =>
      b.score - a.score ||
      b.item.recency - a.item.recency ||
      (a.item.title ?? a.item.slug).localeCompare(b.item.title ?? b.item.slug, undefined, {
        sensitivity: "base",
      }),
  )

  return [...selected, ...fallback.slice(0, limit - selected.length)]
}
