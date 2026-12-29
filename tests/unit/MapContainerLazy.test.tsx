import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import MapContainerLazy from '@/app/components/MapContainerLazy'

vi.mock('@/app/components/MapContainer', () => ({
  default: ({ onSettled }: { onSettled: () => void }) => (
    <button data-testid="map-real" onClick={onSettled}>
      map
    </button>
  ),
}))

let pathname = '/'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

// Capture the idle callback so the test controls when "first paint" idle fires.
let idleCallback: (() => void) | null = null

beforeEach(() => {
  idleCallback = null
  pathname = '/'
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
    render(<MapContainerLazy currentShopCoordinates={[0, 0]} />)

    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()
    expect(screen.queryByTestId('map-real')).not.toBeInTheDocument()
  })

  it('mounts the map once the browser is idle', async () => {
    render(<MapContainerLazy currentShopCoordinates={[0, 0]} />)

    expect(idleCallback).toBeTypeOf('function')
    idleCallback!()

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
    expect(screen.queryByTestId('map-placeholder')).not.toBeInTheDocument()
  })

  it('defers mounting on mobile while the sheet is presented until first interaction', async () => {
    stubMobileViewport()

    render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)

    expect(idleCallback).toBeNull()
    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()

    fireEvent.pointerDown(window)

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })

  it('shows a static map on a mobile shop page until the real map has settled', async () => {
    stubMobileViewport()

    render(<MapContainerLazy currentShopCoordinates={[-79.93, 40.44]} sheetPresented />)

    expect(idleCallback).toBeNull()
    expect(screen.getByTestId('shop-map-preview')).toBeInTheDocument()

    fireEvent.touchStart(window)
    const map = await screen.findByTestId('map-real')
    expect(screen.getByTestId('shop-map-preview')).toBeInTheDocument()

    fireEvent.click(map)
    expect(screen.queryByTestId('shop-map-preview')).not.toBeInTheDocument()
  })

  it('shows the city map on mobile until the real map has settled', async () => {
    stubMobileViewport()

    render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)
    expect(screen.getByTestId('home-map-preview')).toBeInTheDocument()

    fireEvent.touchStart(window)
    const map = await screen.findByTestId('map-real')
    expect(screen.getByTestId('home-map-preview')).toBeInTheDocument()

    fireEvent.click(map)
    expect(screen.queryByTestId('home-map-preview')).not.toBeInTheDocument()
  })

  it('keeps the city map up when the sheet closes before the real map is ready', () => {
    stubMobileViewport()

    const { rerender } = render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)
    rerender(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented={false} />)

    expect(screen.getByTestId('home-map-preview')).toBeInTheDocument()
  })

  it('does not flash the city map while a shop page is still loading its shop', () => {
    pathname = '/shops/margaux'
    stubMobileViewport()

    render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)

    expect(screen.queryByTestId('home-map-preview')).not.toBeInTheDocument()
  })

  it('keeps the shop map up when the sheet closes before the real map is ready', () => {
    stubMobileViewport()

    const { rerender } = render(<MapContainerLazy currentShopCoordinates={[-79.93, 40.44]} sheetPresented />)
    fireEvent.touchStart(window)
    rerender(<MapContainerLazy currentShopCoordinates={[undefined!, undefined!]} sheetPresented={false} />)

    expect(screen.getByTestId('shop-map-preview')).toBeInTheDocument()
  })

  it('mounts on mobile when the sheet is dismissed', async () => {
    stubMobileViewport()

    const { rerender } = render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)
    expect(idleCallback).toBeNull()

    rerender(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented={false} />)
    expect(idleCallback).toBeTypeOf('function')
    idleCallback!()

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })

  it('mounts on mobile when the viewport widens into the desktop layout', async () => {
    const query = stubMobileViewport()

    render(<MapContainerLazy currentShopCoordinates={[0, 0]} sheetPresented />)
    expect(screen.getByTestId('map-placeholder')).toBeInTheDocument()

    query.dispatchEvent(Object.assign(new Event('change'), { matches: true }))

    await waitFor(() => expect(screen.getByTestId('map-real')).toBeInTheDocument())
  })
})
