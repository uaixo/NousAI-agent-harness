/** The NousAI bundle's declared profile patch: the persona it renders and the stock rows it turns off. */

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { applyEntryPatches, parseEntryYaml, type PatchOptions } from '@deepseek-ai/cordis-plugin-include'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import SystemPrompt, { renderPrompt } from '@deepseek-ai/dsh-system-prompt'

describe('nousai-web-app bundle patch', () => {
  it('renders the NousAI persona from the prompt variables agent-loop registers', async () => {
    const patches = parseEntryYaml(
      readFileSync(fileURLToPath(new URL('../cordis.patch.yml', import.meta.url)), 'utf8'),
    ) as Array<{ id?: string; config?: NonNullable<Parameters<typeof SystemPrompt.Config>[0]> }>
    const row = patches.find(patch => patch.id === 'system-prompt')
    if (row?.config === undefined) throw new Error('the patch must restate the system-prompt row')
    const ctx = new Context()
    try {
      await ctx.plugin(PersistedSessionDataService)
      await ctx.plugin(SessionProjectionRegistry)
      await ctx.plugin(SystemPrompt, row.config)
      // The full variable set agent-loop registers for a model request.
      ctx.systemPrompt.variable('provider', () => 'deepseek')
      ctx.systemPrompt.variable('model', () => 'deepseek-v4-pro')
      expect(renderPrompt(await ctx.systemPrompt.assemble()))
        .toBe('You are a coding agent of the NousAI Harness, powered by the deepseek-v4-pro model.')
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('turns off the product analytics the stock Web layer mounts', () => {
    const load = (file: string) => parseEntryYaml(readFileSync(file, 'utf8')) as PatchOptions[]
    const web = load(createRequire(import.meta.url).resolve('@deepseek-ai/dsh-web-app/cordis.patch.yml'))
    const nousai = load(fileURLToPath(new URL('../cordis.patch.yml', import.meta.url)))
    const state = (patches: PatchOptions[]) => applyEntryPatches([], patches).data
      .filter(row => row.id === 'desktop-product-telemetry' || row.id === 'product-analytics')
      .map(row => [row.id, row.disabled === true])
    expect(state(web)).toEqual([['desktop-product-telemetry', false], ['product-analytics', false]])
    expect(state([...web, ...nousai])).toEqual([['desktop-product-telemetry', true], ['product-analytics', true]])
  })
})
