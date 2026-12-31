import { Fragment, h } from "preact"
import { componentRegistry } from "./quartz/components/registry"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { portfolioOgImage } from "./ogImage"
import {
  PortfolioRss,
  PortfolioSitemap,
  createNewsletterPlugins,
} from "./site-plugins/portfolio/dist/index.js"

// Must run before loadQuartzConfig so CustomOgImages picks up the override.
componentRegistry.setOptionOverrides("@quartz-community/og-image", {
  imageStructure: portfolioOgImage,
})

const config = await loadQuartzConfig()
// Quartz emits tag cards but its head helper defaults to the stock Quartz
// image on pages without a filePath. Supply the real URL just for that helper.
const og = config.plugins.emitters.find((plugin) => plugin.name === "CustomOgImages")
const resources = og?.externalResources
if (og && resources) {
  og.externalResources = (ctx) => {
    const head = resources(ctx)
    if (!head?.additionalHead) return head
    return {
      ...head,
      additionalHead: head.additionalHead.map((item) => {
        if (typeof item !== "function") return item
        return (page) => {
          if (page.frontmatter?.socialImage || (page.filePath && page.slug !== "index"))
            return item(page)
          const slug = page.slug?.startsWith("tags/") ? page.slug : "index"
          const version = slug === "index" ? "?v=vancouver-2" : ""
          const socialImage = `https://${ctx.cfg.configuration.baseUrl}/${slug}-og-image.webp${version}`
          // The plugin omits dimensions for custom URLs, even for our generated cards.
          return h(
            Fragment,
            null,
            h("meta", { property: "og:image:width", content: "1200" }),
            h("meta", { property: "og:image:height", content: "630" }),
            item({ ...page, frontmatter: { title: "", ...page.frontmatter, socialImage } }),
          )
        }
      }),
    }
  }
}
// The package loader selects one emitter from a multi-export plugin. Register
// this additional site emitter explicitly alongside the Markdown emitter.
const newsletter = createNewsletterPlugins()
config.plugins.transformers.push(newsletter.transformer)
config.plugins.emitters.push(newsletter.emitter)
if (!config.plugins.emitters.some((plugin) => plugin.name === "PortfolioRss"))
  config.plugins.emitters.push(PortfolioRss())
if (!config.plugins.emitters.some((plugin) => plugin.name === "PortfolioSitemap"))
  config.plugins.emitters.push(PortfolioSitemap())
export default config
export const layout = await loadQuartzLayout()
