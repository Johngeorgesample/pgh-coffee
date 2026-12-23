const SUPABASE_PUBLIC_STORAGE = /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//

export function isOptimizableImageUrl(src: string) {
  return src.startsWith('/') || SUPABASE_PUBLIC_STORAGE.test(src)
}

export const SHOP_HERO_SIZES = '(min-width: 1024px) 34vw, 100vw'
