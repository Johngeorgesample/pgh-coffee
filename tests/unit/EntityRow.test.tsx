import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import EntityRow from '@/app/components/EntityRow'

let pathname = '/'
const setPanelContent = vi.fn()
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))
vi.mock('@/stores/coffeeShopsStore', () => ({
  __esModule: true,
  default: (selector: (s: unknown) => unknown) => selector({ setSearchValue: () => {} }),
}))
vi.mock('@/stores/panelStore', () => ({
  __esModule: true,
  default: (selector: (s: unknown) => unknown) => selector({ setPanelContent }),
}))

const renderRow = () =>
  render(<EntityRow entity={{ name: 'La Prima', slug: 'la-prima' }} href="/roasters/la-prima" icon={null} panel={<p>panel</p>} mode="roaster" />)

describe('EntityRow', () => {
  beforeEach(() => setPanelContent.mockClear())

  it('reopens the panel when already on that entity page, since the route will not change', () => {
    pathname = '/roasters/la-prima'
    renderRow()
    fireEvent.click(screen.getByText('La Prima'))
    expect(setPanelContent).toHaveBeenCalledWith(<p>panel</p>, 'roaster')
  })

  it('leaves the panel to route sync when navigating to a new page', () => {
    pathname = '/shops/x'
    renderRow()
    fireEvent.click(screen.getByText('La Prima'))
    expect(setPanelContent).not.toHaveBeenCalled()
  })
})
