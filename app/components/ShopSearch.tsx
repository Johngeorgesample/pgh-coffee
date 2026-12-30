'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { MapPinIcon } from '@heroicons/react/24/outline'
import useShopsStore, { useDisplayedShops, useIsClosed, useIsNaturalSearch, useSearchNote } from '@/stores/coffeeShopsStore'
import ShopList from '@/app/components/ShopList'
import EntitySearchResults from '@/app/components/EntitySearchResults'
import { useMatchedEntities } from '@/hooks/useMatchedEntities'
import { NEAR_ME, retryNear } from '@/hooks/useNearRouteSync'
import { useSearchTracking } from '@/hooks/useSearchTracking'
import { isNearMeSearch, mentionsNearMe } from '@/app/utils/shopSearch'
import { looksLikeAddressOrZip } from '@/app/utils/utils'

const AmenityFilterList = dynamic(() => import('./AmenityFilterList').then(m => ({ default: m.AmenityFilterList })), {
  ssr: false,
})

export default function ShopSearch() {
  const displayedShops = useDisplayedShops()
  const isClosed = useIsClosed()
  const listedShops = [...displayedShops.features].sort(
    (a, b) => Number(isClosed(a.properties.uuid)) - Number(isClosed(b.properties.uuid)),
  )
  const searchValue = useShopsStore(s => s.searchValue)
  const areaFilter = useShopsStore(s => s.areaFilter)
  const shopsLoaded = useShopsStore(s => (s.allShops?.features.length ?? 0) > 0)
  const isSearching = searchValue.length > 0
  const { loaded: entitiesLoaded, ...entities } = useMatchedEntities(searchValue)
  const entityCount = isSearching ? entities.roasters.length + entities.companies.length : 0
  const shopCount = listedShops.length
  const setSearchValue = useShopsStore(s => s.setSearchValue)
  const fetchShopHours = useShopsStore(s => s.fetchShopHours)
  const { note: searchNote, isLoading: isLoadingHours, hasFailed: hoursFailed } = useSearchNote()
  const isMissingHours = isLoadingHours || hoursFailed
  const nearMe = !areaFilter && mentionsNearMe(searchValue)
  const nearTarget = nearMe ? NEAR_ME : searchValue
  const onlyNearMe = nearMe && isNearMeSearch(searchValue)
  const isEmpty = shopsLoaded && !isMissingHours && isSearching && !onlyNearMe && shopCount === 0 && entityCount === 0
  const isNaturalSearch = useIsNaturalSearch()
  const isAddressPrompt = isEmpty && looksLikeAddressOrZip(searchValue)

  useSearchTracking({
    searchValue,
    shopCount,
    entityCount,
    disabled: Boolean(areaFilter) || onlyNearMe || isMissingHours || !shopsLoaded || !entitiesLoaded,
  })

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 sm:px-6">
      <div className="mt-12">
        {!isSearching && <AmenityFilterList />}
        {isSearching && (nearMe || !isNaturalSearch) && (
          <Link
            href={`/?near=${encodeURIComponent(nearTarget)}`}
            onClick={() => {
              setSearchValue('')
              retryNear(nearTarget)
            }}
            className={
              isAddressPrompt
                ? 'mb-2 flex w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-left font-medium text-gray-900 hover:bg-amber-100'
                : 'mb-2 flex w-full items-center gap-2 border-b border-stone-200 py-3 text-left text-gray-900 hover:text-amber-700'
            }
          >
            <MapPinIcon className="size-4 shrink-0" />
            <span className="truncate">{nearMe ? 'Shops near you' : <>Shops near &ldquo;{searchValue}&rdquo;</>}</span>
          </Link>
        )}
        {searchNote && <p className="mt-3 text-sm text-gray-600">{searchNote}</p>}
        {hoursFailed && (
          <button type="button" onClick={fetchShopHours} className="mt-1 text-sm underline">
            Try again
          </button>
        )}
        {entityCount > 0 && <EntitySearchResults {...entities} />}
        {entityCount > 0 && shopCount > 0 && (
          <h2 className="mt-6 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Shops</h2>
        )}
        <ShopList coffeeShops={listedShops} isClosed={isClosed} />
        {isEmpty && !isAddressPrompt && (
          <div className="mt-6 text-center text-gray-500">
            <p className="font-medium text-gray-700">Nothing matches &ldquo;{searchValue}&rdquo;</p>
            <p className="mt-1 text-sm">
              Try a different shop, roaster, neighborhood, or amenity, or{' '}
              <Link href="/submit-a-shop" className="underline">
                tell me about a shop I&rsquo;m missing
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
