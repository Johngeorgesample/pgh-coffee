const SUPABASE_PUBLIC_STORAGE = /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//

export function isOptimizableImageUrl(src: string) {
  return src.startsWith('/') || SUPABASE_PUBLIC_STORAGE.test(src)
}
