import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import { h } from "preact"
import renderToString from "preact-render-to-string"
import * as esbuild from "esbuild"
import * as sass from "sass"

const srcDir = path.resolve(import.meta.dirname)
const portfolioPath = path.join(srcDir, "components", "Portfolio.tsx")
const scssPath = path.join(srcDir, "styles", "portfolio.scss")

let cachedPortfolio: ReturnType<typeof Object> | null = null

async function loadPortfolioComponent() {
  if (cachedPortfolio) return cachedPortfolio
  const tempFile = path.join(srcDir, "..", `.portfolio-test-${process.pid}.mjs`)
  try {
    await esbuild.build({
      entryPoints: [portfolioPath],
      bundle: true,
      outfile: tempFile,
      format: "esm",
      platform: "node",
      target: "node22",
      external: ["preact", "preact/*", "sharp"],
      jsx: "automatic",
      jsxImportSource: "preact",
      plugins: [
        {
          name: "stub-assets",
          setup(build) {
            build.onLoad({ filter: /\.scss$/ }, () => ({ contents: "", loader: "text" }))
            build.onLoad({ filter: /\.inline\.ts$/ }, () => ({ contents: "", loader: "text" }))
          },
        },
      ],
    })
    const mod = await import(pathToFileURL(tempFile).href)
    cachedPortfolio = mod.default()
    return cachedPortfolio
  } finally {
    fs.rmSync(tempFile, { force: true })
  }
}

function makeProject(
  slug: string,
  {
    title,
    description,
    date = "2026-01-01",
    modified = "2026-04-01",
    from = "Independent",
    significance = "spotlight",
    tags = ["Robotics"],
    galleryImages = [],
    homeProjectStory,
  }: {
    title: string
    description: string
    date?: string
    modified?: string
    from?: string
    significance?: "spotlight" | "featured" | "standard"
    tags?: string[]
    galleryImages?: Array<{ src: string; alt: string }>
    homeProjectStory?: { contribution?: string; result?: string }
  },
) {
  return {
    slug,
    frontmatter: {
      title,
      description,
      date,
      modified,
      from,
      significance,
      tags,
    },
    galleryImages,
    homeProjectStory,
  }
}

test("RelatedProjects renders preview/small lazy decorative thumbnails and omits thumb when missing", async () => {
  const Portfolio = await loadPortfolioComponent()
  const handyAndy = makeProject("projects/handy-andy", {
    title: "Handy Andy ASL Robotic Hand",
    description: "Robotic hand prototype.",
    galleryImages: [{ src: "/assets/tab-panels/handy-andy.webp", alt: "Handy Andy photo" }],
  })
  const jarvis = makeProject("projects/jarvis-for-the-visually-impaired", {
    title: "JARVIS for the Visually Impaired",
    description: "Wearable camera assistant.",
    galleryImages: [{ src: "/assets/tab-panels/jarvis.webp", alt: "JARVIS wearable" }],
  })
  const motor = makeProject("projects/closed-loop-motor-speed-controller", {
    title: "Closed-loop motor speed controller",
    description: "Optical feedback circuit.",
    galleryImages: [],
  })

  const html = renderToString(
    h(Portfolio, {
      fileData: handyAndy,
      allFiles: [handyAndy, jarvis, motor],
      tree: { type: "root", children: [] },
    } as never),
  )

  const relatedMatch = html.match(/<nav class="portfolio-related"[\s\S]*?<\/nav>/)
  assert.ok(relatedMatch, "expected .portfolio-related nav")
  const relatedHtml = relatedMatch[0]

  // JARVIS link has preview/small srcset, decorative alt="", reserved 256x160 lazy image inside the same link
  const jarvisLink = relatedHtml.match(
    /<a href="\/projects\/jarvis-for-the-visually-impaired"[\s\S]*?<\/a>/,
  )
  assert.ok(jarvisLink, "expected JARVIS related link")
  assert.match(jarvisLink[0], /data-portfolio-open="projects\/jarvis-for-the-visually-impaired"/)
  assert.match(jarvisLink[0], /class="portfolio-related__thumb"/)
  assert.match(jarvisLink[0], /src="\/assets\/tab-panels\/preview\/jarvis\.webp"/)
  assert.match(
    jarvisLink[0],
    /srcset="\/assets\/tab-panels\/preview\/jarvis\.webp 256w, \/assets\/tab-panels\/small\/jarvis\.webp 800w"/i,
  )
  assert.match(jarvisLink[0], /\salt(?:="")?(?=[\s/>])/)
  assert.match(jarvisLink[0], /width="256"/)
  assert.match(jarvisLink[0], /height="160"/)
  assert.match(jarvisLink[0], /loading="lazy"/)
  assert.match(jarvisLink[0], /class="portfolio-related__title"/)
  assert.match(jarvisLink[0], /class="portfolio-related__description"/)

  // Motor link has no gallery image -> no thumb wrapper emitted
  const motorLink = relatedHtml.match(
    /<a href="\/projects\/closed-loop-motor-speed-controller"[\s\S]*?<\/a>/,
  )
  assert.ok(motorLink, "expected motor related link")
  assert.doesNotMatch(motorLink[0], /portfolio-related__thumb/)
  assert.doesNotMatch(motorLink[0], /<img/)
  assert.match(motorLink[0], /class="portfolio-related__title"/)
  assert.match(motorLink[0], /class="portfolio-related__description"/)
})

test("More selected work renders matching thumbnails and omits thumb when gallery image is missing", async () => {
  const Portfolio = await loadPortfolioComponent()
  const withPhoto = makeProject("projects/forgex-trading", {
    title: "ForgeX Trading",
    description: "Simulated trading platform.",
    date: "2026-05-01",
    modified: "2026-08-01",
    galleryImages: [{ src: "/assets/tab-panels/forgex.webp", alt: "ForgeX UI" }],
    homeProjectStory: {
      contribution: "Built the React terminal.",
      result: "Reached 150 users.",
    },
  })
  const withoutPhoto = makeProject("projects/buildplate", {
    title: "Buildplate",
    description: "Portfolio builder.",
    date: "2026-06-01",
    modified: "2026-08-01",
    galleryImages: [],
    homeProjectStory: {
      contribution: "Co-founded and built auth.",
      result: "66 portfolios published.",
    },
  })

  const html = renderToString(
    h(Portfolio, {
      fileData: { slug: "index", frontmatter: { title: "Home" } },
      allFiles: [withPhoto, withoutPhoto],
      tree: {
        type: "root",
        children: [
          { type: "element", tagName: "p", properties: {}, children: [{ type: "text", value: "Intro." }] },
          {
            type: "element",
            tagName: "h2",
            properties: { id: "more-selected-work" },
            children: [{ type: "text", value: "More selected work" }],
          },
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [{ type: "text", value: "My role and the results of each project." }],
          },
        ],
      },
    } as never),
  )

  const sectionMatch = html.match(/<section[^>]*home-additional-work[\s\S]*?<\/section>/)
  assert.ok(sectionMatch, "expected More selected work section")
  const sectionHtml = sectionMatch[0]

  const forgexLink = sectionHtml.match(/<a class="home-project__link" href="\/projects\/forgex-trading"[\s\S]*?<\/a>/)
  assert.ok(forgexLink, "expected ForgeX link")
  assert.match(forgexLink[0], /class="home-project__thumb"/)
  assert.match(forgexLink[0], /src="\/assets\/tab-panels\/preview\/forgex\.webp"/)
  assert.match(
    forgexLink[0],
    /srcset="\/assets\/tab-panels\/preview\/forgex\.webp 256w, \/assets\/tab-panels\/small\/forgex\.webp 800w"/i,
  )
  assert.match(forgexLink[0], /\salt(?:="")?(?=[\s/>])/)
  assert.match(forgexLink[0], /width="256"/)
  assert.match(forgexLink[0], /height="160"/)
  assert.match(forgexLink[0], /loading="lazy"/)

  const buildplateLink = sectionHtml.match(
    /<a class="home-project__link" href="\/projects\/buildplate"[\s\S]*?<\/a>/,
  )
  assert.ok(buildplateLink, "expected Buildplate link")
  assert.doesNotMatch(buildplateLink[0], /home-project__thumb/)
  assert.doesNotMatch(buildplateLink[0], /<img/)
})

test("Compiled styles keep More selected work thumbnails visible on mobile and match Related projects layout", () => {
  assert.ok(fs.existsSync(scssPath), `missing ${pathToFileURL(scssPath)}`)
  const { css } = sass.compile(scssPath)

  // More selected work must no longer hide .home-project__thumb on narrow screens
  assert.doesNotMatch(css, /\.home-project__thumb\s*\{[^}]*display:\s*none/)

  // Mobile media query keeps thumbnail beside heading/date for More selected work
  assert.match(
    css,
    /@media\s*\(max-width:\s*720px\)[\s\S]*?\.home-project__link:has\(\.home-project__thumb\)\s*\{[^}]*grid-template-columns:/,
  )

  // Related projects only allocates a thumbnail column when a thumbnail is present
  assert.match(css, /\.portfolio-related a:has\(\.portfolio-related__thumb\)/)
  assert.match(css, /\.portfolio-related \.portfolio-related__description\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/)
})
