/** The NousAI bundle's declared profile patch, rendered through the system-prompt row it restates. */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { parseEntryYaml } from '@deepseek-ai/cordis-plugin-include'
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
})
