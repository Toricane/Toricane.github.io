import { componentRegistry } from "./quartz/components/registry"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { portfolioOgImage } from "./ogImage"
import {
  createNewsletterPlugins,
  createPublicVisitsPlugin,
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
          if (page.filePath || page.frontmatter?.socialImage) return item(page)
          const slug = page.slug?.startsWith("tags/") ? page.slug : "index"
          const socialImage = `https://${ctx.cfg.configuration.baseUrl}/${slug}-og-image.webp`
          return item({ ...page, frontmatter: { title: "", ...page.frontmatter, socialImage } })
        }
      }),
    }
  }
}
// The package loader selects one emitter from a multi-export plugin. Register
// this additional site emitter explicitly alongside the Markdown emitter.
const newsletter = createNewsletterPlugins()
config.plugins.transformers.push(newsletter.transformer)
config.plugins.transformers.push(createPublicVisitsPlugin())
config.plugins.emitters.push(newsletter.emitter)
export default config
export const layout = await loadQuartzLayout()
