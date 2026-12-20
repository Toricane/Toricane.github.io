import { bitmap, canRenderBitmap } from "../bitmap"
export function Word({ word }: { word: string }) {
  const { path, width } = bitmap(word)
  return (
    <svg
      aria-hidden="true"
      viewBox={"0 0 " + width + " 11"}
      fill="currentColor"
      shape-rendering="crispEdges"
    >
      <path d={path} />
    </svg>
  )
}

export function BitmapWords({ text }: { text: string }) {
  if (!canRenderBitmap(text)) return <>{text}</>
  const words = text.trim().split(/\s+/).filter(Boolean)
  return (
    <>
      {words.map((word, index) => (
        <>
          {index > 0 && " "}
          <Word word={word} />
        </>
      ))}
    </>
  )
}

export function HarbourTitle() {
  return (
    <h1 aria-label="Prajwal Prashanth">
      <Word word="Prajwal" /> <Word word="Prashanth" />
    </h1>
  )
}

export function HarbourMap({ awards }: { awards: string }) {
  return (
    <>
      <canvas class="harbour-scene" aria-hidden="true" />
      <nav aria-label="Explore the harbour" class="harbour-pins">
        {[
          ["Projects", "#selected-projects", "M1 4h6v2h8v8H1zM3 8v4h10V8z"],
          ["About me", "#about", "M5 1h6v6H5zM3 9h10v2h2v4H1v-4h2z"],
          [
            "Awards",
            awards,
            "M4 1h8v2h4v5h-3v2h-3v3h3v2H3v-2h3v-3H3V8H0V3h4zM2 5v2h2V5zm10 0v2h2V5z",
          ],
        ].map(([title, url, path]) => (
          <a href={url}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
              <path fill-rule="evenodd" fill="currentColor" d={path} />
            </svg>
            {title}
          </a>
        ))}
      </nav>
      <div class="harbour-controls" hidden>
        <button type="button" data-motion aria-label="Pause scene">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
            <path d="M2 1h4v12H2zm6 0h4v12H8z" />
          </svg>
        </button>
      </div>
      <a aria-label="Scroll down to About" class="harbour-scroll" href="#about">
        <span class="scroll-label">Scroll down</span> <span aria-hidden="true">↓</span>
      </a>
    </>
  )
}
