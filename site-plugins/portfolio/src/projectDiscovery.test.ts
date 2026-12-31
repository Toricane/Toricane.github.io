import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import path from "node:path"
import test from "node:test"
import { fromHtml } from "hast-util-from-html"
import * as sass from "sass"
import { collectProjectDiscovery } from "./projectDiscovery"
import { projectFocus, projectFocuses } from "./projectFocus"

test("published evidence comes from usable artifacts and the populated notebook section", () => {
  const tree = fromHtml(
    `<h2>Overview</h2>
    <p>Public description <!--private source note--> with an <a href="https://youtube.com/watch?v=ignore">example</a>.</p>
    <h2>Engineering notebook <a role="anchor" href="#engineering-notebook">§</a></h2>
    <h3>Measurement</h3><p>Motor speed at different settings.</p>
    <h2>Gallery</h2><p>Gallery-only captions.</p>
    <h2>Links</h2><ul>
      <li><a href="https://www.loom.com/share/recording">MVP demo</a></li>
      <li><a href="https://project.example/">Website</a></li>
      <li><a href="https://github.com/org/project">GitHub</a></li>
      <li><a href="/assets/report.pdf">Final lab report (PDF)</a></li>
    </ul>`,
    { fragment: true },
  )
  const discovery = collectProjectDiscovery(tree)
  assert.deepEqual(discovery.evidence, ["notebook", "video", "live", "source", "report"])
  assert.match(discovery.text, /Public description with an example/)
  assert.match(discovery.text, /Motor speed at different settings/)
  assert.doesNotMatch(discovery.text, /private source note|Gallery-only captions|§/)
  assert.ok(discovery.passages.includes("Public description with an example."))
  assert.ok(discovery.passages.includes("Motor speed at different settings."))
  assert.ok(discovery.passages.every((passage) => !/private source note|Gallery-only captions|§/.test(passage)))
})

test("reference links and empty sections do not count as project artifacts", () => {
  const tree = fromHtml(
    `<h2>Engineering notebook</h2>
    <h2>Links</h2><ul>
      <li><a href="https://devpost.com/software/example">Devpost</a></li>
      <li><a href="https://hackathon.example/">Hackathon Website</a></li>
      <li><a href="https://association.example/">Current association website</a></li>
      <li><a href="https://github.com/organization">Organization</a></li>
      <li><a href="https://docs.google.com/presentation/d/slides">Presentation</a></li>
      <li><a href="/awards/example">Award</a></li>
    </ul>`,
    { fragment: true },
  )
  assert.deepEqual(collectProjectDiscovery(tree).evidence, [])
})

test("interest picks reference distinct project notes and allow overlapping interests", () => {
  for (const { projects } of Object.values(projectFocus)) {
    assert.ok(projects.length >= 3)
    assert.equal(new Set(projects).size, projects.length)
    for (const slug of projects)
      assert.ok(existsSync(new URL(`../../../content/projects/${slug}.md`, import.meta.url)), slug)
  }
  assert.deepEqual(projectFocuses("handy-andy"), ["embedded", "accessibility", "leadership"])
  assert.deepEqual(projectFocuses("forgex-trading"), ["software", "data", "leadership"])
  assert.deepEqual(projectFocuses("unknown"), [])
})

test("compiled styles show interest chips on mobile and hide the mobile interest select", () => {
  const scssPath = path.resolve(import.meta.dirname, "styles", "portfolio.scss")
  const { css } = sass.compile(scssPath)
  assert.match(css, /\.archive-interest-chips\s*\{\s*display:\s*none;?\s*\}/)
  assert.match(
    css,
    /@media\s*\(max-width:\s*900px\)[\s\S]*?\.archive-interest\s*\{\s*display:\s*none;?\s*\}/,
  )
  assert.match(
    css,
    /@media\s*\(max-width:\s*900px\)[\s\S]*?\.archive-interest-chips\s*\{[^}]*display:\s*flex[^}]*overflow-x:\s*auto/,
  )
})
