import Image from 'next/image'
import { isOptimizableImageUrl } from '@/app/utils/imageUrl'

interface ShopPhotoProps {
  src: string
  alt: string
  sizes: string
  className?: string
  priority?: boolean
  draggable?: boolean
}

export default function ShopPhoto({ src, alt, sizes, className = '', priority, draggable }: ShopPhotoProps) {
  if (isOptimizableImageUrl(src)) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} draggable={draggable} className={`object-cover ${className}`} />
  return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" draggable={draggable} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
}
