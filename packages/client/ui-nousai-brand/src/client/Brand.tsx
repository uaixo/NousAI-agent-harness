import type { HeroBrandMarkOwnerProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SidebarBrandMarkOwnerProps } from '@deepseek-ai/dsh-client-ui-sidebar/client'
import { NousAiLogo } from './NousAiLogo.tsx'
import { NousAiWordmark } from './NousAiWordmark.tsx'

type NousAiBrandMarkProps = HeroBrandMarkOwnerProps & SidebarBrandMarkOwnerProps

/**
 * Render the NousAI mark with the presentation requested by its host surface.
 * @param props - Host-supplied mark presentation.
 * @returns the NousAI N mark.
 */
export function NousAiBrandMark({ size }: NousAiBrandMarkProps) {
  return <NousAiLogo size={size} />
}

/**
 * Render the NousAI name artwork without its independently slotted mark.
 * @returns the NousAI name wordmark.
 */
export function NousAiBrandName() {
  return <NousAiWordmark includeMark={false} />
}
