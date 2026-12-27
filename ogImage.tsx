import sharp from "sharp"
import { readFileSync } from "node:fs"
import type { SocialImageOptions } from "@quartz-community/og-image"
import type { Theme } from "./quartz/util/theme"
import { displayPeriod, type PortfolioFrontmatter } from "./site-plugins/portfolio/src/dates"
import { bitmap } from "./site-plugins/portfolio/src/bitmap"

function fontName(spec: string | { name: string } | undefined): string {
  if (!spec) return "sans-serif"
  return typeof spec === "string" ? spec : spec.name
}

// Read each local illustration only once per build. Satori needs data URLs.
const scene = (name: string) =>
  "data:image/png;base64," + readFileSync("content/assets/" + name + ".png").toString("base64")
// Keep the mountains and downtown in frame without stretching the footer panorama.
const harbour = await sharp("content/assets/vancouver-footer.webp")
  .resize(1200, 470, { fit: "cover", position: "centre", kernel: "nearest" })
  .png()
  .toBuffer()
const rooms = {
  projects: scene("projects-room"),
  awards: scene("awards-room"),
  tags: scene("tags-room"),
  home: "data:image/png;base64," + harbour.toString("base64"),
}
const cream = "#fff1ce",
  orange = "#ffab6b"

export const portfolioOgImage: SocialImageOptions["imageStructure"] = ({
  cfg,
  title,
  description,
  fileData,
}) => {
  const theme = cfg.theme as Theme
  const fm = (fileData.frontmatter ?? {}) as PortfolioFrontmatter & { description?: string }
  const slug = String(fileData.slug ?? "index").replace(/\/index$/, "")
  const group = slug.split("/")[0]
  const room = group === "projects" || group === "awards" || group === "tags" ? group : "home"
  const home = slug === "index" || !slug
  const heading = home ? "Prajwal Prashanth" : String(fileData.frontmatter?.title || title)
  const pixel = home || ["Projects", "Awards", "Tags"].includes(heading) ? bitmap(heading) : null
  const photo = (fileData as { ogCoverBase64?: string }).ogCoverBase64
  const section = room === "home" ? "Portfolio" : room[0].toUpperCase() + room.slice(1)
  const date = displayPeriod(fm)
  const summary = home
    ? "Engineering Physics at UBC · Software and robotics"
    : room === "tags"
      ? "Projects and awards by topic"
      : String(fm.description || description || "")
  const size = heading.length > 56 ? 48 : heading.length > 40 ? 54 : heading.length > 24 ? 64 : 78
  const limit = photo ? (heading.length > 40 ? 104 : 136) : 86
  const excerpt =
    summary.length <= limit ? summary : summary.slice(0, limit).replace(/\s+\S*$/, "") + "…"
  const wide = home || room === "home"
  return (
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        position: "relative",
        backgroundColor: "#0c1321",
        color: cream,
        fontFamily: fontName(theme.typography.body),
        overflow: "hidden",
      }}
    >
      {!photo && (
        <img
          alt=""
          src={rooms[room]}
          width={wide ? 1200 : 900}
          height={wide ? 470 : 293}
          style={{ position: "absolute", bottom: 0, right: 0 }}
        />
      )}
      {!photo && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            right: 0,
            width: 1200,
            height: wide ? 472 : 295,
            backgroundImage: wide
              ? "linear-gradient(180deg, #0c1321 0%, rgba(12,19,33,0) 14%)"
              : "linear-gradient(180deg, #0c1321 0%, rgba(12,19,33,0) 40%)",
          }}
        />
      )}
      {!photo && !wide && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 300,
            width: 450,
            height: 295,
            backgroundImage: "linear-gradient(90deg, #0c1321 0%, rgba(12,19,33,0) 100%)",
          }}
        />
      )}
      {photo && (
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: 48,
            top: 122,
            padding: 10,
            backgroundColor: cream,
            transform: "rotate(3deg)",
          }}
        >
          <img src={photo} alt="" width={480} height={400} />
        </div>
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: photo ? 645 : 1200,
          padding: home ? "18px 0 0 58px" : "50px 0 0 58px",
        }}
      >
        {!home && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 28,
              color: orange,
              letterSpacing: 2,
            }}
          >
            <div style={{ width: 18, height: 18, backgroundColor: orange, marginRight: 16 }} />
            {"Prajwal Prashanth / " + section}
          </div>
        )}
        <div style={{ display: "flex", marginTop: home ? 0 : 42 }}>
          {pixel ? (
            <svg
              width={home ? 1070 : 540}
              height={home ? 100 : 110}
              viewBox={"0 0 " + pixel.width + " 11"}
              preserveAspectRatio="xMinYMid meet"
            >
              <path fill={cream} d={pixel.path} />
            </svg>
          ) : (
            <div
              style={{
                fontFamily: fontName(theme.typography.header),
                fontSize: size,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: -1,
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 3,
                overflow: "hidden",
              }}
            >
              {heading}
            </div>
          )}
        </div>
        {summary && (
          <div
            style={{
              color: "#dfebfb",
              width: photo ? 570 : home ? 1080 : 740,
              marginTop: home ? 4 : 24,
              fontSize: home ? 31 : 29,
              lineHeight: 1.32,
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: home ? 1 : photo ? 3 : 2,
              overflow: "hidden",
            }}
          >
            {excerpt}
          </div>
        )}
      </div>
      {!home && (
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 58,
            bottom: 44,
            fontSize: 24,
            color: orange,
          }}
        >
          {[cfg.baseUrl, date].filter(Boolean).join("   /   ")}
        </div>
      )}
    </div>
  )
}
