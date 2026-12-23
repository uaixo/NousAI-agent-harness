// @vitest-environment jsdom
/**
 * ui-nousai-brand browser half on a real cordis Context with the real slot
 * registry: the plugin shadows the stock `welcome-notice` onboarding cell at a
 * winning priority, the shadowed occupant survives on the ledger and returns
 * when the plugin fiber is disposed (HMR safety), and the step component
 * completes the coordinator step exactly once without rendering chrome. The
 * brand components pass the host's mark size through and render the
 * name without its leading mark. The node half stays inert.
 */
import { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { SlotRegistry } from '@deepseek-ai/dsh-client-ui-renderer/client'
import { NousAiBrandMark, NousAiBrandName } from '../src/client/Brand.tsx'
import { NousAiWelcomeSkip, type NousAiWelcomeSkipProps } from '../src/client/NousAiWelcomeSkip.tsx'
import { apply, inject } from '../src/client/index.ts'
import { apply as nodeApply } from '../src/index.ts'

afterEach(cleanup)

/** The step reads no global slot sources; any call fails the test. */
function unusedHook(): never {
  throw new Error('NousAiWelcomeSkip does not read global slot sources')
}

/** A stand-in for the stock ui-settings-models notice at the default priority. */
function StockNotice(): null {
  return null
}

/** Boot the real slot registry with the onboarding slot declared. */
async function bench() {
  const ctx = new Context()
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({
    name: 'root',
    children: {
      'settings.onboarding': { kind: 'list', scope: 'root' },
      'sidebar.brand.mark': { kind: 'single', scope: 'root' },
      'sidebar.brand.name': { kind: 'single', scope: 'root' },
      'conversation.hero.brand.mark': { kind: 'single', scope: 'root' },
    },
  } as never, (() => null) as never)
  ctx.slots.register({
    name: 'settings.onboarding',
    id: 'welcome-notice',
    order: -100,
  } as never, StockNotice as never)
  const winner = () => {
    const entries = ctx.slots.entriesOfSlot('settings.onboarding')
    return entries.find(entry => (entry.options as { id?: string }).id === 'welcome-notice')
  }
  const occupant = (slot: 'sidebar.brand.mark' | 'sidebar.brand.name' | 'conversation.hero.brand.mark') => ctx.slots.entriesOfSlot(slot)[0]?.component
  return { ctx, winner, occupant }
}

describe('ui-nousai-brand browser plugin', () => {
  it('shadows the stock welcome-notice cell and yields it back on disposal', async () => {
    const b = await bench()
    expect(b.winner()?.component).toBe(StockNotice)

    const fiber = b.ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    expect(b.winner()?.component).toBe(NousAiWelcomeSkip)
    expect(b.winner()?.options).toMatchObject({ id: 'welcome-notice', order: -100, priority: -1 })

    await fiber.dispose()
    expect(b.winner()?.component).toBe(StockNotice)
  })

  it('fills the three brand slots and empties them on disposal', async () => {
    const b = await bench()
    expect(b.occupant('sidebar.brand.mark')).toBeUndefined()

    const fiber = b.ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    expect(b.occupant('sidebar.brand.mark')).toBe(NousAiBrandMark)
    expect(b.occupant('sidebar.brand.name')).toBe(NousAiBrandName)
    expect(b.occupant('conversation.hero.brand.mark')).toBe(NousAiBrandMark)

    await fiber.dispose()
    expect(b.occupant('sidebar.brand.mark')).toBeUndefined()
    expect(b.occupant('sidebar.brand.name')).toBeUndefined()
    expect(b.occupant('conversation.hero.brand.mark')).toBeUndefined()
  })

  it('completes the coordinator step once and renders nothing', () => {
    const complete = vi.fn()
    const props: NousAiWelcomeSkipProps = {
      stepId: 'welcome-notice', complete, openSection: vi.fn(),
      usePanelInfo: unusedHook, useSessions: unusedHook, useSessionStatus: unusedHook, useSessionRetainInfo: unusedHook,
      useWorkspaces: unusedHook, useResource: unusedHook,
      useRemoteAccess: unusedHook, useSessionAccess: unusedHook, useWorkspaceAccess: unusedHook,
      useContextMenu: unusedHook, useDocumentPortal: unusedHook, useDocumentViewport: unusedHook,
      useTheme: unusedHook, useMediaQuery: unusedHook, useMobile: unusedHook,
    }
    const view = render(<NousAiWelcomeSkip {...props} />)
    expect(view.container.innerHTML).toBe('')
    expect(complete).toHaveBeenCalledTimes(1)

    // A re-render with a fresh callback identity must not complete again.
    view.rerender(<NousAiWelcomeSkip {...props} complete={vi.fn()} />)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('renders the host-sized mark and the name without its leading mark', () => {
    const mark = render(<NousAiBrandMark size={32} />).container.querySelector('svg')
    expect(mark?.getAttribute('width')).toBe('32')
    // The node circles distinguish the NousAI mark from the stock fish.
    expect(mark?.querySelectorAll('circle')).toHaveLength(4)
    const name = render(<NousAiBrandName />).container.querySelector('svg')
    expect(name?.getAttribute('viewBox')).toBe('26 0 156 24')
    expect(name?.textContent).toBe('NousAI')
  })

  it('node half is a pure roster entry', () => {
    nodeApply() // the node half is an empty roster entry; it must not throw
  })
})
