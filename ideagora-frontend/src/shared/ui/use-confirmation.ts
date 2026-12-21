import { createContext, useContext } from 'react'

export interface ConfirmationOptions {
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

export type ConfirmAction = (options: ConfirmationOptions) => Promise<boolean>

export const ConfirmationContext = createContext<ConfirmAction | null>(null)

export function useConfirmation(): ConfirmAction {
  const confirm = useContext(ConfirmationContext)
  if (!confirm) {
    throw new Error('useConfirmation requiere ConfirmationProvider.')
  }
  return confirm
}
