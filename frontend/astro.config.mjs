import { defineConfig, fontProviders, memoryCache } from 'astro/config'
import svelte from "@astrojs/svelte"
import node from '@astrojs/node'
import yaml from "./tools/yaml.ts"

export default defineConfig({
  output: `server`,

  integrations: [
    svelte(),
  ],

  build: {
    assets: `assets`,
  },

  cache: {
    provider: memoryCache(),
  },

  adapter: node({
    mode: `standalone`,
  }),

  server: {
    port: 3000,
  },

  vite: {
    plugins: [ yaml() ],

    css: {
      modules: {
        generateScopedName: `_[hash:base64:5]-[local]`,
      },
    },
  },

  fonts: [
    {
      provider: fontProviders.google(),
      name: `Atkinson Hyperlegible`,
      cssVariable: `--font-atkinson`,
      weights: [ 400, 700 ],
      styles: [ `normal` ],
      subsets: [ `latin`, `latin-ext` ],
    },
    {
      provider: fontProviders.google(),
      name: `JetBrains Mono`,
      cssVariable: `--font-jetbrains`,
      weights: [ 700 ],
      styles: [ `normal` ],
      subsets: [ `latin`, `latin-ext` ],
      fallbacks: [ `monospace` ],
    },
    {
      // The brand's own font, for headings and names
      provider: fontProviders.local(),
      name: `cactu`,
      cssVariable: `--font-cactu-family`,
      options: {
        variants: [ { weight:400, style:`normal`, src:[ `./src/features/theme/font/cactu.woff2` ] } ],
      },
    },
  ],
})
