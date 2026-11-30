import { TShop } from '@/types/shop-types'
import { CheckBadgeIcon } from '@heroicons/react/24/solid'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export default function OwnerNote({ shop }: { shop: TShop }) {
  const { ownerNote, ownerNoteUpdatedAt, company, name } = shop.properties
  if (!ownerNote) return null

  return (
    <div className="px-4 sm:px-6 py-5 border-b border-stone-200">
      <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
        <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
          From {company?.name || name}
          <CheckBadgeIcon className="size-4 text-amber-500" aria-label="Verified" />
        </p>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-700">{ownerNote}</p>
        {ownerNoteUpdatedAt && <p className="mt-2 text-xs text-stone-500">Updated {formatDate(ownerNoteUpdatedAt)}</p>}
      </div>
    </div>
  )
}
