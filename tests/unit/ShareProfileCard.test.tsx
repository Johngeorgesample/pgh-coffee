// @vitest-environment node
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import ShareProfileCard from '@/app/account/components/ShareProfileCard'

vi.mock('@/hooks', () => ({
  useOwnProfile: () => ({ profile: { user_id: 'user-1', is_public: true }, loading: false }),
}))

it('server-renders a public profile card without reading window', () => {
  vi.stubGlobal('window', undefined)
  try {
    const html = renderToString(<ShareProfileCard />)

    expect(html).toContain('Share your profile')
    expect(html).not.toContain('/u/user-1')
  } finally {
    vi.unstubAllGlobals()
  }
})
