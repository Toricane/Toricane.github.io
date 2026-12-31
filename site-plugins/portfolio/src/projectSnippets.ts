import {
  commonSearchWords,
  matchesCollectionText,
  normalizeProjectSearch,
  projectIntentPhrases,
} from "./collectionSearch"

export type SnippetSegment = { text: string; match: boolean }
export type ProjectSnippet = { segments: SnippetSegment[] }

type WordToken = {
  start: number
  end: number
  norm: string
}

const WORD_PATTERN = /[\p{L}\p{N}]+/gu
const SENTENCE_SPLIT_PATTERN = /(?<=[.!?]["”’)\]]?)\s+(?=[A-Z0-9"“‘(\[])/u

function splitSentences(passage: string): string[] {
  const cleaned = passage.replace(/\s+/g, " ").trim()
  if (!cleaned) return []
  return cleaned
    .split(SENTENCE_SPLIT_PATTERN)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

function tokenizeWords(text: string): WordToken[] {
  const words: WordToken[] = []
  for (const match of text.matchAll(WORD_PATTERN)) {
    const start = match.index ?? 0
    const raw = match[0]
    const norm = normalizeProjectSearch(raw)
    if (!norm) continue
    words.push({ start, end: start + raw.length, norm })
  }
  return words
}

function mergeSpans(text: string, spans: Array<[number, number]>): Array<[number, number]> {
  if (spans.length <= 1) return spans
  const sorted = [...spans].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged: Array<[number, number]> = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1]
    const curr = sorted[i]
    const between = text.slice(prev[1], curr[0])
    if (curr[0] <= prev[1] || /^[\s\-/]+$/.test(between)) {
      prev[1] = Math.max(prev[1], curr[1])
    } else {
      merged.push([curr[0], curr[1]])
    }
  }
  return merged
}

function trimSentence(
  sentence: string,
  spans: Array<[number, number]>,
  maxLength: number,
): { text: string; spans: Array<[number, number]> } {
  if (sentence.length <= maxLength) {
    return { text: sentence, spans }
  }

  const firstStart = spans[0]?.[0] ?? 0
  let clusterEnd = spans[0]?.[1] ?? Math.min(sentence.length, maxLength)
  for (const [, end] of spans) {
    if (end - firstStart <= maxLength - 16) clusterEnd = end
  }

  let start = 0
  let end = sentence.length

  if (clusterEnd <= maxLength - 16) {
    start = 0
    end = Math.min(sentence.length, maxLength)
  } else {
    const center = Math.floor((firstStart + clusterEnd) / 2)
    start = Math.max(0, center - Math.floor(maxLength / 2))
    end = Math.min(sentence.length, start + maxLength)
    if (end === sentence.length) {
      start = Math.max(0, sentence.length - maxLength)
    }
    if (start > firstStart) {
      start = Math.max(0, firstStart - 12)
      end = Math.min(sentence.length, start + maxLength)
    }
  }

  if (start > 0) {
    const nextSpace = sentence.indexOf(" ", start)
    if (nextSpace > 0 && nextSpace < firstStart) {
      start = nextSpace + 1
    }
  }

  if (end < sentence.length) {
    const prevSpace = sentence.lastIndexOf(" ", end)
    if (prevSpace > start + 24 && prevSpace >= Math.min(clusterEnd, end)) {
      end = prevSpace
    }
  }

  const prefix = start > 0 ? "…" : ""
  const suffix = end < sentence.length ? "…" : ""
  const sliced = sentence.slice(start, end).trim()
  const leadTrim = sentence.slice(start, end).length - sentence.slice(start, end).trimStart().length
  const baseOffset = start + leadTrim
  const offset = prefix.length

  const adjusted: Array<[number, number]> = []
  for (const [s, e] of spans) {
    const clippedStart = Math.max(s, baseOffset)
    const clippedEnd = Math.min(e, baseOffset + sliced.length)
    if (clippedEnd > clippedStart) {
      adjusted.push([clippedStart - baseOffset + offset, clippedEnd - baseOffset + offset])
    }
  }

  return {
    text: `${prefix}${sliced}${suffix}`,
    spans: adjusted,
  }
}

function buildSegments(text: string, spans: Array<[number, number]>): SnippetSegment[] {
  const segments: SnippetSegment[] = []
  let cursor = 0
  for (const [start, end] of spans) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false })
    if (end > start) segments.push({ text: text.slice(start, end), match: true })
    cursor = Math.max(cursor, end)
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false })
  return segments
}

export function highlightSearchText(
  text: string,
  query: string,
  options?: { abbreviate?: boolean },
): SnippetSegment[] | null {
  const normalized = normalizeProjectSearch(query)
  if (!text || !normalized) return null

  const allTerms = [...new Set(normalized.split(" ").filter(Boolean))]
  const significant = allTerms.filter((term) => !commonSearchWords.has(term))
  const terms = significant.length ? significant : allTerms
  if (!terms.length) return null

  const abbreviate = Boolean(options?.abbreviate)
  const words = tokenizeWords(text)
  if (!words.length) return null

  const spans: Array<[number, number]> = []
  for (const word of words) {
    const matched = terms.some(
      (term) =>
        word.norm === term ||
        (term.length >= 2 && word.norm.startsWith(term)) ||
        (abbreviate && term.length >= 3 && matchesCollectionText(word.norm, term)),
    )
    if (matched) spans.push([word.start, word.end])
  }

  if (!spans.length) return null
  return buildSegments(text, mergeSpans(text, spans))
}

export function findProjectSnippet(options: {
  query: string
  slug: string
  visibleText: string
  visibleTitle?: string
  passages: readonly string[]
  maxLength?: number
}): ProjectSnippet | null {
  const { query, slug, visibleText, visibleTitle, passages, maxLength = 155 } = options
  const normalized = normalizeProjectSearch(query)
  if (normalized.length < 2 || !passages.length) return null

  const allTerms = [...new Set(normalized.split(" ").filter(Boolean))]
  const significant = allTerms.filter((term) => !commonSearchWords.has(term))
  const terms = significant.length ? significant : allTerms
  if (!terms.length) return null

  const visibleNorm = ` ${normalizeProjectSearch(visibleText)} `
  const titleNorm = normalizeProjectSearch(visibleTitle ?? visibleText)
  const isVisible = (term: string) =>
    visibleNorm.includes(` ${term} `) ||
    (term.length >= 2 && visibleNorm.includes(` ${term}`)) ||
    (term.length >= 3 && matchesCollectionText(titleNorm, term))

  const missingTerms = terms.filter((term) => !isVisible(term))
  if (!missingTerms.length) return null

  const phrase = ` ${normalized} `
  const intentTerms: string[] = []
  for (const alias of projectIntentPhrases(slug)) {
    const firstWord = alias.split(" ")[0]
    const matchesPartial =
      (normalized === firstWord || normalized.startsWith(`${firstWord} `)) &&
      normalized !== alias &&
      alias.startsWith(normalized)
    if (!phrase.includes(` ${alias} `) && !matchesPartial) continue
    for (const word of alias.split(" ")) {
      if (word && !commonSearchWords.has(word)) intentTerms.push(word)
    }
  }

  const requiredSet = new Set([
    ...missingTerms.filter((term) => term.length >= 2),
    ...intentTerms.filter((term) => !isVisible(term)),
  ])
  if (!requiredSet.size) {
    for (const term of missingTerms) requiredSet.add(term)
  }

  const highlightTerms = [...new Set([...terms, ...intentTerms])].filter(
    (term) => term.length >= 2 || requiredSet.has(term),
  )
  if (!highlightTerms.length) return null

  let best:
    | {
        sentence: string
        spans: Array<[number, number]>
        score: number
        order: number
      }
    | undefined

  let order = 0
  for (const passage of passages) {
    for (const sentence of splitSentences(passage)) {
      const currentOrder = order++
      const words = tokenizeWords(sentence)
      if (!words.length) continue

      const matchedTerms = new Set<string>()
      let matchedRequired = false
      let score = 0
      const spans: Array<[number, number]> = []
      const matchedIndices: number[] = []

      for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        const word = words[wordIndex]
        let wordMatched = false
        for (const term of highlightTerms) {
          const exact = word.norm === term
          const prefix = !exact && term.length >= 2 && word.norm.startsWith(term)
          if (!exact && !prefix) continue

          wordMatched = true
          const required = requiredSet.has(term)
          if (required) matchedRequired = true
          if (!matchedTerms.has(term)) {
            matchedTerms.add(term)
            score += required ? (exact ? 12 : 8) : exact ? 5 : 3
          } else {
            score += required ? 1 : 0.5
          }
        }
        if (wordMatched) {
          spans.push([word.start, word.end])
          matchedIndices.push(wordIndex)
        }
      }

      if (!matchedRequired || !spans.length) continue

      // Reward adjacent matched terms (e.g. "Google authentication", "ordered dithering").
      for (let i = 1; i < matchedIndices.length; i++) {
        if (matchedIndices[i] === matchedIndices[i - 1] + 1) score += 10
      }
      // Prefer full prose sentences over short link labels.
      if (sentence.length >= 32 && sentence.length <= 240) score += 2

      if (!best || score > best.score || (score === best.score && currentOrder < best.order)) {
        best = { sentence, spans, score, order: currentOrder }
      }
    }
  }

  if (!best) return null

  const merged = mergeSpans(best.sentence, best.spans)
  const trimmed = trimSentence(best.sentence, merged, maxLength)
  if (!trimmed.spans.length) return null
  return { segments: buildSegments(trimmed.text, trimmed.spans) }
}
