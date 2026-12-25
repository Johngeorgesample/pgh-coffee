import '@testing-library/jest-dom'

process.env.SUPABASE_URL ??= 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  Object.defineProperty(window, 'CSS', {
    writable: true,
    value: {
      supports: vi.fn().mockReturnValue(true),
    },
  })
}
