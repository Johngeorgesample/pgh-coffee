import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import MapContainerLazy from '@/app/components/MapContainerLazy'

vi.mock('@/app/components/MapContainer', () => ({
  default: () => <div data-testid="map-real">map</div>,
}))

// Capture the idle callback so the test controls when "first paint" idle fires.
let idleCallback: (() => void) | null = null

beforeEach(() => {
  idleCallback = null
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
  vi.stubGlobal('requestIdleCallback', (cb: () => void) => {
    idleCallback = cb
    return 1
  })
  vi.stubGlobal('cancelIdleCallback', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubMobileViewport() {
  const query = new EventTarget() as EventTarget & { matches: boolean }
  query.matches = false
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(query))
  return query
}

describe('MapContainerLazy', () => {
  it('renders only the placeholder before the idle callback fires', () => {
    render(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)

    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()
    expect(screen.queryByTestId('map-real')).not.toBeInTheDocument()
  })

  it('mounts the map once the browser is idle', async () => {
    render(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} />)

    expect(idleCallback).toBeTypeOf('function')
    idleCallback!()

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
    expect(screen.queryByTestId('map-placeholder')).not.toBeInTheDocument()
  })

  it('defers mounting on mobile while the sheet is presented until first interaction', async () => {
    stubMobileViewport()

    render(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} sheetPresented />)

    expect(idleCallback).toBeNull()
    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()

    fireEvent.pointerDown(window)

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })

  it('mounts on mobile when the sheet is dismissed', async () => {
    stubMobileViewport()

    const { rerender } = render(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} sheetPresented />)
    expect(idleCallback).toBeNull()

    rerender(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} sheetPresented={false} />)
    expect(idleCallback).toBeTypeOf('function')
    idleCallback!()

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })

  it('mounts on mobile when the viewport widens into the desktop layout', async () => {
    const query = stubMobileViewport()

    render(<MapContainerLazy onBrowseShops={() => {}} currentShopCoordinates={[0, 0]} sheetPresented />)
    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()

    query.dispatchEvent(Object.assign(new Event('change'), { matches: true }))

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })
})
