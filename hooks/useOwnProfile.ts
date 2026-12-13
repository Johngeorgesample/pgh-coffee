import { useJsonResource } from './useJsonResource'

export interface Profile {
  user_id: string
  display_name: string | null
  avatar_url: string | null
  is_public: boolean
}

// Loads the signed-in user's own profile from /api/profiles. `profile` is null
// while loading, on error, or when the user has no profile row yet.
export function useOwnProfile() {
  const { data: profile, setData: setProfile, loading, error } = useJsonResource<Profile | null>('/api/profiles')
  return { profile, setProfile, loading, error: error ? 'Could not load your profile.' : null }
}
