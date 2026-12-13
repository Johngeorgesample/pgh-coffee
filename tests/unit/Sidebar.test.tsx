import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import Sidebar from '@/app/account/components/Sidebar'

vi.mock('next/navigation', () => ({
  usePathname: () => '/account',
}))

describe('Sidebar', () => {
  test('labels the mobile menu toggle and updates aria-expanded', () => {
    render(<Sidebar />)

    const toggle = screen.getByRole('button', { name: 'Open account menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)
    expect(toggle).toHaveAccessibleName('Close account menu')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})
