import Image from 'next/image'
import bottom from '@/public/advent/bottom.webp'

export default function Skyline() {
  return (
    <div className="relative min-h-56 flex-1 border-b-4 border-yellow-300">
      <Image
        src={bottom}
        alt=""
        fill
        sizes="(min-width: 1024px) 1800px, 1300px"
        className="object-cover object-[50%_100%] mix-blend-lighten invert"
      />
    </div>
  )
}
