import { test, expect, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useSearchPanelSync } from '@/hooks/useSearchPanelSync'
import usePanelStore from '@/stores/panelStore'
import useShopsStore from '@/stores/coffeeShopsStore'

vi.mock('@/app/components/ShopSearch', () => ({ default: () => null }))

test('one Back press leaves a search no matter how many characters were typed', () => {
  vi.spyOn(window.history, 'replaceState').mockImplementation(() => {})
  usePanelStore.getState().reset({ mode: 'explore', content: null })
  renderHook(() => useSearchPanelSync())

  for (const value of ['e', 'es', 'esp']) act(() => useShopsStore.getState().setSearchValue(value))
  act(() => usePanelStore.getState().back())

  expect(usePanelStore.getState().panelMode).toBe('explore')
})
