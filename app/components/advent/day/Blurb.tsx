import { splitMarked } from '@/app/utils/advent'

export const prose = 'max-w-2xl text-lg leading-relaxed text-gray-800 text-pretty'

const Highlight = ({ text }: { text: string }) => (
  <mark className="relative isolate bg-transparent font-semibold whitespace-nowrap text-gray-950">
    <span
      data-reveal
      aria-hidden
      className="absolute -inset-x-0.5 top-1 bottom-0.5 -z-10 origin-left -rotate-1 animate-sweep rounded-sm [animation-delay:200ms] bg-yellow-300 motion-reduce:animate-none"
    />
    {text}
  </mark>
)

const Blurb = ({ text }: { text: string }) => {
  const occurrences = new Map<string, number>()
  const parts = splitMarked(text).map(part => {
    if (!part.marked) return part.text

    const occurrence = (occurrences.get(part.text) ?? 0) + 1
    occurrences.set(part.text, occurrence)
    return <Highlight key={`${part.text}#${occurrence}`} text={part.text} />
  })

  return <p className={prose}>{parts}</p>
}

export default Blurb
