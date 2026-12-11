import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import Lid from '@/app/components/advent/sealed-jars/Lid'

function Harness() {
  const [armed, setArmed] = useState(false)
  return (
    <ul>
      <li>
        <Lid
          step={12}
          jar={12}
          armed={armed}
          onToggle={() => setArmed(a => !a)}
          onClose={() => setArmed(false)}
          onReveal={vi.fn()}
          onPrefetch={vi.fn()}
          onWarned={vi.fn()}
        />
      </li>
    </ul>
  )
}

describe('Lid popover focus', () => {
  test('moves focus to the dialog across stages and restores focus to the trigger on dismiss', () => {
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Open Dec 12 early' })
    fireEvent.click(trigger)

    const askDialog = screen.getByRole('dialog', { name: 'Open Dec 12 early?' })
    expect(askDialog).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Open it' }))
    const warnDialog = screen.getByRole('dialog', { name: 'Spoiler ahead' })
    expect(warnDialog).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Nevermind' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  test('closes and restores focus to the trigger on Escape', () => {
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Open Dec 12 early' })
    fireEvent.click(trigger)

    const askDialog = screen.getByRole('dialog', { name: 'Open Dec 12 early?' })
    fireEvent.keyDown(askDialog, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
