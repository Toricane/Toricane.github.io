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
