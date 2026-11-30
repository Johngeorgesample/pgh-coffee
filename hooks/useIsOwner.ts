import { useEffect, useState } from 'react'
import { useAuth } from '@/app/components/AuthProvider'
import { TShop } from '@/types/shop-types'

export interface OwnerGrants {
  companyIds: string[]
  shopIds: string[]
}

let grantsRequest: { userId: string; promise: Promise<OwnerGrants | null> } | null = null

const forgetFailure = (promise: Promise<OwnerGrants | null>) =>
  promise.then(grants => {
    if (!grants && grantsRequest?.promise === promise) grantsRequest = null
  })

export const fetchGrants = (userId: string) => {
  if (grantsRequest?.userId !== userId) {
    const promise = fetch('/api/owners/me')
      .then(res => (res.ok ? res.json() : null))
      .catch(() => null)
    grantsRequest = { userId, promise }
    forgetFailure(promise)
  }
  return grantsRequest.promise
}

export const ownsShop = (shop: TShop, grants: OwnerGrants | null) => {
  const companyId = shop.properties.company?.id
  return !!grants && (grants.shopIds.includes(shop.properties.uuid) || (!!companyId && grants.companyIds.includes(companyId)))
}

export function useIsOwner(shop: TShop) {
  const { user } = useAuth()
  const [grants, setGrants] = useState<OwnerGrants | null>(null)

  useEffect(() => {
    setGrants(null)
    if (!user) return
    let live = true
    fetchGrants(user.id).then(g => live && setGrants(g))
    return () => {
      live = false
    }
  }, [user])

  return !!user && ownsShop(shop, grants)
}
