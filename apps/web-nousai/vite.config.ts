// NousAI shell build: the stock apps/web build config with two deltas —
// (1) this directory is the root, so the NousAI index.html and public assets
// (favicon, PWA manifest) ship; (2) the kernel boot/failure page's wordmark
// text is swapped (it is a literal in boot-page.ts, deliberately outside every
// plugin seam — see that file's shell self-sufficiency note). Everything else
// (vendor chunking, React rejection, loader browserization) is the stock
// config, imported so the two builds cannot drift. The brand marks are not
// part of the shell: the dsh-client-ui-nousai-brand Client row renders them.

import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import type { Plugin, UserConfig } from 'vite'
import base from '../web/vite.config.ts'
import { productWebBundleIsolation } from '../web/product-isolation.ts'

const here = (rel: string): string => fileURLToPath(new URL(rel, import.meta.url))

/**
 * Swap the boot/failure page wordmark text served before plugins load. The
 * literal lives in dsh-client-web's boot page, which this build consumes as a
 * built lib product, so the match covers both compiler planes of that one
 * package rather than naming a source file.
 */
function nousaiBootWordmark(): Plugin {
  return {
    name: 'dsh-nousai-boot-wordmark',
    transform(code, id) {
      if (!/packages\/client\/web\/(?:src|lib)\//.test(id)) return undefined
      if (!code.includes('HARNESS')) return undefined
      return code.replaceAll('HARNESS', 'NousAI')
    },
  }
}

const baseConfig = base as UserConfig

// The stock config's worker-preview surface is anchored on apps/web: its
// rollup input names the stock index.html and preview bootstrap, and its
// dsh-emit-preview-page plugin rewrites apps/web/dist. The NousAI surface
// ships no worker preview, so the input is replaced below and that plugin is
// dropped here (plugin arrays concatenate under mergeConfig, so it must not
// reach the merge).
//
// The product-isolation pair is dropped for a different reason: it is
// constructed in the stock config with webRoot = apps/web, and every check it
// makes resolves against that root — the emitted index.html's original input,
// asset original file names, and public/ references. Under this build the root
// is apps/web-nousai, so the inherited instance fails on the first assertion
// ("emitted index.html is missing its original HTML input"). It is re-added to
// the overlay below, rebound to this directory.
//
// .flat() is required: productWebBundleIsolation returns an array of two
// plugins, and a nested array carries no `name` for the filter to match.
const basePlugins = (baseConfig.plugins ?? []).flat(Infinity).filter(
  plugin => !(typeof plugin === 'object' && plugin !== null && 'name' in plugin
    && (plugin.name === 'dsh-emit-preview-page' || String(plugin.name).startsWith('dsh-product-web-'))),
)

const merged: UserConfig = mergeConfig(
  {
    ...baseConfig,
    plugins: basePlugins,
  },
  {
    root: here('.'),
    publicDir: here('./public'),
    plugins: [nousaiBootWordmark(), ...productWebBundleIsolation(here('../..'), here('.'))],
    build: {
      outDir: here('./dist'),
      emptyOutDir: true,
    },
  },
)

// mergeConfig deep-merges rollupOptions.input, which would keep the stock
// bootstrap entry alive; the NousAI page is the only entry, so the input is
// replaced after the merge.
merged.build ??= {}
merged.build.rollupOptions ??= {}
merged.build.rollupOptions.input = { index: here('./index.html') }

export default merged
