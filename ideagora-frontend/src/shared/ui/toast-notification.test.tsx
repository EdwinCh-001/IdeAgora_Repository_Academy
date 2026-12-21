import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { ToastNotification } from './toast-notification'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ToastNotification', () => {
  it('announces success as a toast and dismisses it automatically', async () => {
    vi.useFakeTimers()
    const onClose = vi.fn()

    render(
      <ToastNotification
        successMessage="Cambios guardados."
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Cambios guardados.')
    expect(screen.queryByText('Entendido')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4500)
    })

    expect(onClose).toHaveBeenCalledOnce()
  })
})
