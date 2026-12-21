import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { useState } from 'react'
import {
  ConfirmationProvider,
} from './confirmation-dialog'
import { useConfirmation } from './use-confirmation'

function ConfirmationExample() {
  const confirm = useConfirmation()
  const [result, setResult] = useState('')

  return (
    <>
      <button
        type="button"
        onClick={() => {
          void confirm({
            title: 'Eliminar registro',
            description: 'Esta acción no se puede deshacer.',
            confirmLabel: 'Eliminar',
            destructive: true,
          }).then((accepted) => setResult(accepted ? 'Confirmado' : 'Cancelado'))
        }}
      >
        Abrir confirmación
      </button>
      {result && <p>{result}</p>}
    </>
  )
}

afterEach(cleanup)

describe('ConfirmationProvider', () => {
  it('shows a centered confirmation dialog and resolves only after a choice', async () => {
    const user = userEvent.setup()
    render(
      <ConfirmationProvider>
        <ConfirmationExample />
      </ConfirmationProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Abrir confirmación' }))

    const dialog = screen.getByRole('alertdialog', {
      name: 'Eliminar registro',
    })
    expect(dialog).toHaveAttribute('aria-modal', 'true')

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByText('Cancelado')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir confirmación' }))
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Confirmado')).toBeInTheDocument()
  })
})
