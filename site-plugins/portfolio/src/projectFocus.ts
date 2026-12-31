// The first three published entries in each list are the home preview.
// Include projects where the interest is central to the work or contribution.
export const projectFocus = {
  software: {
    label: "Software",
    intro: "Web products, browser tools, and the systems behind them.",
    projects: [
      "buildplate",
      "forgex-trading",
      "scoped",
      "this-website",
      "resume-workflow",
      "vancouver-transit-tracker",
      "spelling-garden",
      "chess-tournament-manager",
      "bcjca-website",
      "langara-etp-schedule",
      "a-note-of-gratitude",
      "web-summit-pack-coordinator",
      "calendai",
      "hack-for-youth-timecraft-1st-place",
    ],
  },
  embedded: {
    label: "Embedded & hardware",
    intro: "Circuits, wearables, and mechanisms tested on the bench or in prototypes.",
    projects: [
      "closed-loop-motor-speed-controller",
      "jarvis-for-the-visually-impaired",
      "handy-andy",
      "hack-the-north-deaf-leppard",
      "1alrdy",
      "soda-carrying-car",
      "paperclip-collecting-car",
    ],
  },
  ai: {
    label: "AI",
    intro: "Experiments with retrieval, language models, and computer vision.",
    projects: [
      "google-internal-announcements-rag-mvp",
      "jarvis-for-the-visually-impaired",
      "vancouver-ai-data-storytelling",
      "scoped",
      "platoai",
      "bc-ai-roundtable-dialogues",
      "vancouver-ai-semantic-maps",
      "hack-the-north-deaf-leppard",
      "nwhacks-2025-genimo",
      "journeyhacks-latent-loop",
      "hack-for-youth-timecraft-1st-place",
      "calendai",
      "cursor-hackathon-societyai",
      "hack-the-north-2024-davinci-solve",
      "peter-pan-longevity-for-everyone",
      "scrapyard-vancouver-itemon-2nd-place",
      "stormhacks-pet-maker",
      "the-catalyst",
      "yvrhacks-yeetup-honourable-mention",
    ],
  },
  data: {
    label: "Data",
    intro: "Analysis, pipelines, and visualizations built around real or simulated datasets.",
    projects: [
      "cell-safe",
      "vancouver-ai-data-storytelling",
      "forgex-trading",
      "ubc-engineering-gpa-analysis",
      "vancouver-ai-semantic-maps",
      "bc-ai-roundtable-dialogues",
      "platoai",
      "student-survey-analysis",
      "vancouver-transit-tracker",
    ],
  },
  accessibility: {
    label: "Accessibility",
    intro: "Prototypes for visual assistance, captioning, and sign language.",
    projects: ["jarvis-for-the-visually-impaired", "hack-the-north-deaf-leppard", "handy-andy"],
  },
  leadership: {
    label: "Leadership",
    intro:
      "Co-founding, coordinating a build team, and handing a product over to its next maintainers.",
    projects: ["buildplate", "handy-andy", "forgex-trading"],
  },
} as const

export type ProjectFocus = keyof typeof projectFocus

export function readProjectFocus(value: string | null): ProjectFocus | undefined {
  return value && Object.hasOwn(projectFocus, value) ? (value as ProjectFocus) : undefined
}

export function projectFocuses(slug: string): string[] {
  return Object.entries(projectFocus)
    .filter(([, { projects }]) => (projects as readonly string[]).includes(slug))
    .map(([focus]) => focus)
}
