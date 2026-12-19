'use client'

import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { MapPinIcon } from '@heroicons/react/24/outline'
import { TShop } from '@/types/shop-types'
import ShopPhoto from '@/app/components/ShopPhoto'
import CafeTiles, { useShopInteractions } from '@/app/components/CafeTiles'
import useShopsStore from '@/stores/coffeeShopsStore'

const shortRoasterName = (name: string) => name.replace(/ Coffee$/, '')

function PartnerRow({ shop }: { shop: TShop }) {
  const { photo, name, neighborhood } = shop.properties
  return (
    <li>
      <button
        type="button"
        {...useShopInteractions(shop)}
        className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg p-2 text-left transition-colors ease-out hover:bg-gray-100 active:scale-[0.99] motion-reduce:active:scale-100"
      >
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-yellow-200">
          {photo && <ShopPhoto src={photo} alt="" sizes="48px" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-gray-900">{name}</span>
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{neighborhood}</span>
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition-transform ease-out group-hover:translate-x-0.5" />
      </button>
    </li>
  )
}

function PartnerCafes({ shops, roasterName }: { shops: TShop[]; roasterName: string }) {
  return (
    <>
      <p className="mt-4 mb-2 border-b border-gray-200 pb-2 text-sm text-gray-500">
        Independent cafés that use {shortRoasterName(roasterName)} coffee
      </p>
      <ul>
        {shops.map(shop => (
          <PartnerRow key={shop.properties.uuid} shop={shop} />
        ))}
      </ul>
    </>
  )
}

function TabSwitch({ tabs, active, onChange }: { tabs: { label: string; count: number }[]; active: number; onChange: (i: number) => void }) {
  return (
    <div role="tablist" className="relative grid grid-cols-2 rounded-lg bg-gray-100 p-1">
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-md bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ transform: `translateX(${active * 100}%)` }}
      />
      {tabs.map(({ label, count }, i) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={active === i}
          onClick={() => onChange(i)}
          className={`relative py-1.5 text-sm font-medium transition-colors ease-out ${active === i ? 'text-gray-950' : 'text-gray-500 hover:text-gray-700'}`}
        >
          {label} <span className="text-gray-400">{count}</span>
        </button>
      ))}
    </div>
  )
}

export function partitionRoasterShops(shops: TShop[]) {
  return {
    own: shops.filter(s => s.properties.roaster?.inHouse),
    partners: shops.filter(s => !s.properties.roaster?.inHouse),
  }
}

function useMapShops(shops: TShop[]) {
  const setOverrideShops = useShopsStore(s => s.setOverrideShops)
  useEffect(() => {
    setOverrideShops({ type: 'FeatureCollection', features: shops })
    return () => setOverrideShops(null)
  }, [shops, setOverrideShops])
}

export default function RoasterShops({ shops, roasterName }: { shops: TShop[]; roasterName: string }) {
  const [tab, setTab] = useState(0)
  const { own, partners } = partitionRoasterShops(shops)
  const tabbed = own.length > 0 && partners.length > 0
  useMapShops(tabbed ? [own, partners][tab] : shops)

  if (own.length === 0) return <PartnerCafes shops={partners} roasterName={roasterName} />
  if (partners.length === 0) return <CafeTiles shops={own} />

  return (
    <>
      <TabSwitch tabs={[
          { label: 'Cafés', count: own.length },
          { label: 'Served at', count: partners.length },
        ]}
        active={tab} onChange={setTab} />
      <div role="tabpanel" className="mt-3">
        {tab === 0 ? <CafeTiles shops={own} /> : <PartnerCafes shops={partners} roasterName={roasterName} />}
      </div>
    </>
  )
}
