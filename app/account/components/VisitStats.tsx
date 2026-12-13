'use client'

import { Stamp, MapPin, Map } from 'lucide-react'
import { computeStats, type Visit } from '@/app/utils/visitStats'
import { useJsonResource } from '@/hooks/useJsonResource'

type ShopsGeoJson = { features?: { properties?: { neighborhood?: string } }[] }

export default function VisitStats({ visits: visitsProp }: { visits?: Visit[] }) {
  const visits = useJsonResource<Visit[]>(visitsProp ? null : '/api/visits')
  const shops = useJsonResource<ShopsGeoJson>('/api/shops/geojson')

  if (visits.loading || shops.loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    )
  }

  if (visits.error || shops.error) return null

  const visitList = visitsProp ?? (Array.isArray(visits.data) ? visits.data : [])
  const features = shops.data?.features ?? []
  const totalNeighborhoods = new Set(features.map(f => f.properties?.neighborhood).filter(Boolean)).size
  const stats = computeStats(visitList, features.length, totalNeighborhoods)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard
        icon={<Stamp className="h-5 w-5 text-yellow-600" />}
        label="Shops visited"
        value={`${stats.visited} of ${stats.total}`}
      />
      <StatCard
        icon={<Map className="h-5 w-5 text-yellow-600" />}
        label="Neighborhoods explored"
        value={`${stats.neighborhoodsVisited} of ${stats.totalNeighborhoods}`}
      />
      <StatCard
        icon={<MapPin className="h-5 w-5 text-yellow-600" />}
        label="Top neighborhood"
        value={stats.topNeighborhood ?? '—'}
      />
    </div>
  )
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-9 h-9 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <p className="text-sm font-medium text-gray-500">{label}</p>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
}

function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 animate-pulse">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-9 h-9 bg-gray-200 rounded-full flex-shrink-0" />
        <div className="h-4 w-28 rounded bg-gray-200" />
      </div>
      <div className="h-8 w-20 rounded bg-gray-200" />
    </div>
  )
}
