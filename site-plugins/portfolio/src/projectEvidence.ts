export const evidenceLabels = {
  video: "Video",
  live: "Live site",
  source: "Source code",
  report: "Report",
  notebook: "Notebook",
} as const

export type ProjectEvidence = keyof typeof evidenceLabels

export function readProjectEvidence(value: string): value is ProjectEvidence {
  return Object.hasOwn(evidenceLabels, value)
}
