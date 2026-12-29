import { buildStaticMapUrl } from '@/app/utils/maps'

export default function ShopMapPreview({ coordinates: [lng, lat] }: { coordinates: [number, number] }) {
  const src = buildStaticMapUrl(lng, lat)
  if (!src) return null

  return (
    <div
      data-testid="shop-map-preview"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(40vh-4rem)] overflow-hidden bg-[#191a1a] lg:hidden"
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        className="absolute left-1/2 top-1/2 h-full min-h-80 w-full min-w-[600px] -translate-x-1/2 -translate-y-1/2 object-cover"
      />
      <span className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
  )
}
