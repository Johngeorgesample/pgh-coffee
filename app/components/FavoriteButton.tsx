'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Heart } from 'lucide-react'
import { useAnalytics } from '@/hooks'
import { useJsonResource } from '@/hooks/useJsonResource'
import FavoriteToast from './FavoriteToast'
import { useAuth } from './AuthProvider'

const LoginPromptModal = dynamic(() => import('./LoginPromptModal'), { ssr: false })

interface FavoriteButtonProps {
  shopUUID: string
  shopName: string
}

type FavoriteRecord = { shop?: { uuid?: string } | null }

export default function FavoriteButton({ shopUUID, shopName }: FavoriteButtonProps) {
  const { user, loading: authLoading } = useAuth()
  const plausible = useAnalytics()
  const favoritesUrl = !authLoading && user ? '/api/favorites' : null
  const {
    data: favorites,
    loading: favoritesLoading,
    setData: setFavorites,
  } = useJsonResource<FavoriteRecord[]>(favoritesUrl, { key: user?.id })
  const [isSaving, setIsSaving] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const isFavorited = Array.isArray(favorites) && favorites.some(fav => fav.shop?.uuid === shopUUID)
  const isLoading = authLoading || favoritesLoading || isSaving

  const handleToggle = async () => {
    if (!user) {
      setShowLoginModal(true)
      return
    }

    setIsSaving(true)
    const wasAlreadyFavorited = isFavorited
    const targetShopUUID = shopUUID
    const targetShopName = shopName

    try {
      const method = wasAlreadyFavorited ? 'DELETE' : 'POST'
      const response = await fetch('/api/favorites', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopUUID: targetShopUUID }),
      })

      if (response.ok) {
        const newState = !wasAlreadyFavorited
        setFavorites(prev => {
          const list = Array.isArray(prev) ? prev : []
          return newState
            ? [...list.filter(fav => fav.shop?.uuid !== targetShopUUID), { shop: { uuid: targetShopUUID } }]
            : list.filter(fav => fav.shop?.uuid !== targetShopUUID)
        })
        plausible('favorite', {
          props: { shopName: targetShopName, shopUUID: targetShopUUID, status: newState },
        })
        if (!wasAlreadyFavorited) {
          setShowToast(true)
          setJustAdded(true)
        }
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <button
        onClick={handleToggle}
        disabled={isLoading}
        aria-label={isFavorited ? 'Favorited' : 'Favorite'}
        aria-pressed={isFavorited}
        title={isFavorited ? 'Favorited' : 'Favorite'}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 transition ease-out active:scale-95 disabled:opacity-50"
      >
        <Heart
          onAnimationEnd={() => setJustAdded(false)}
          className={`size-[18px] transition-colors ${isFavorited ? 'fill-red-500 text-red-500' : ''} ${justAdded ? 'animate-pop motion-reduce:animate-none' : ''}`}
        />
      </button>

      <FavoriteToast isOpen={showToast} onClose={() => setShowToast(false)} shopName={shopName} />
      {showLoginModal && <LoginPromptModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />}
    </>
  )
}
