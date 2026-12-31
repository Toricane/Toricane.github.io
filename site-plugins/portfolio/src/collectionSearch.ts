/** Match every term, without stitching unrelated words together across a description. */
export function matchesCollectionText(haystack: string, needle: string): boolean {
  const text = haystack.toLowerCase()
  const query = needle.trim().toLowerCase()
  if (!query || text.includes(query)) return true

  const words = text.split(/\s+/)
  return query.split(/\s+/).every((term) =>
    words.some((word) => {
      let index = 0
      for (const letter of word) {
        if (letter === term[index]) index++
        if (index === term.length) return true
      }
      return false
    }),
  )
}

export function normalizeProjectSearch(text: string): string {
  return (
    text
      .normalize("NFKD")
      .toLowerCase()
      .replace(/\p{M}/gu, "")
      .match(/[\p{L}\p{N}]+/gu)
      ?.join(" ") ?? ""
  )
}

// Each field is normalized at build time. Keep one record per project.
export type ProjectSearchFields = [title: string, topics: string, summary: string, body: string]

// These phrases describe contributions or results verified in the project notes.
const intentPhrases: Record<string, string[]> = {
  "jarvis-for-the-visually-impaired": ["assistive tech", "assistive technology", "vision aid"],
  "hack-the-north-deaf-leppard": ["xreal captions", "ar captions", "live captions"],
  "hack-for-youth-timecraft-1st-place": ["google authentication", "google auth", "google oauth"],
  buildplate: ["actual users", "real users", "user adoption"],
  "forgex-trading": ["actual users", "real users", "user adoption"],
}

export function projectIntentPhrases(slug: string): readonly string[] {
  return Object.hasOwn(intentPhrases, slug) ? intentPhrases[slug] : []
}

/** The caller orders phrases by relevance. Offer the next word from the first match. */
export function collectionCompletion(input: string, phrases: readonly string[]): string {
  const typed = input.trimStart()
  const prefix = typed.toLowerCase()
  if (!/[\p{L}\p{N}] ?$/u.test(prefix)) return ""
  for (const phrase of phrases) {
    const lower = phrase.toLowerCase()
    for (let index = lower.indexOf(prefix); index >= 0; index = lower.indexOf(prefix, index + 1)) {
      if (index && /[\p{L}\p{N}]/u.test(lower[index - 1])) continue
      const remainder = phrase.slice(index + typed.length)
      return remainder.match(/^ ?[\p{L}\p{N}]+/u)?.[0] ?? ""
    }
  }
  return ""
}

export const commonSearchWords = new Set(
  "a an are find for have in me of on projects show some that the to was were which with".split(
    " ",
  ),
)
const fieldWeights = [12, 8, 5, 2]

function scoreTerms(fields: ProjectSearchFields, terms: string[], abbreviate = false) {
  let score = 0
  for (const term of terms) {
    let best = 0
    for (const [index, field] of fields.entries()) {
      if (field.includes(` ${term} `)) best = Math.max(best, fieldWeights[index])
      else if ((term.length >= 2 || terms.length > 1 || index < 2) && field.includes(` ${term}`))
        best = Math.max(best, fieldWeights[index] / 2)
    }
    if (!best && abbreviate && term.length >= 3 && matchesCollectionText(fields[0], term)) best = 1
    if (!best) return undefined
    score += best
  }
  return score
}

export function matchesInterestPrefix(query: string, interest: string): boolean {
  return query === interest || (query.length >= 3 && interest.startsWith(query))
}

export function projectSearch(query: string) {
  const normalized = normalizeProjectSearch(query)
  const phrase = ` ${normalized} `
  const tokenize = (value: string) => [...new Set(value.trim().split(" ").filter(Boolean))]
  const allTerms = tokenize(normalized)
  const significant = allTerms.filter((term) => !commonSearchWords.has(term))
  const terms = significant.length ? significant : allTerms

  return (
    slug: string,
    fields: ProjectSearchFields,
    interests: readonly string[] = [],
  ): number | undefined => {
    if (!terms.length) return 0
    const searchable = fields.map((field) => ` ${field} `) as ProjectSearchFields
    const direct = scoreTerms(searchable, terms, true)
    const phraseScore = searchable.reduce(
      (max, field, index) => (field.includes(phrase) ? Math.max(max, fieldWeights[index]) : max),
      0,
    )
    const titleStart = fields[0].startsWith(normalized) ? 6 : 0
    let score = direct === undefined ? undefined : direct + phraseScore + titleStart
    if (interests.some((interest) => matchesInterestPrefix(normalized, interest)))
      score = (score ?? 0) + 18
    for (const alias of projectIntentPhrases(slug)) {
      const firstWord = alias.split(" ")[0]
      if (
        (normalized === firstWord || normalized.startsWith(`${firstWord} `)) &&
        normalized !== alias &&
        alias.startsWith(normalized)
      ) {
        score = Math.max(score ?? 0, normalized === firstWord ? 6 : 24)
      }
      if (!phrase.includes(` ${alias} `)) continue
      const remaining = tokenize(phrase.replace(` ${alias} `, " ")).filter(
        (term) => !commonSearchWords.has(term),
      )
      const remainderScore = scoreTerms(searchable, remaining)
      if (remainderScore !== undefined) score = Math.max(score ?? 0, 40 + remainderScore)
    }
    return score
  }
}
