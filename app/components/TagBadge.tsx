import { getTagLabel } from '@/types/news-types'

const sizes = {
  sm: 'px-1.5 py-0.5 text-[10px]',
  md: 'px-2 py-1 text-xs',
}

export const TagBadge = ({ tag, size = 'md' }: { tag?: string; size?: keyof typeof sizes }) => (
  <span className={`inline-block bg-yellow-400 font-extrabold uppercase tracking-widest text-black ${sizes[size]}`}>
    {getTagLabel(tag)}
  </span>
)
