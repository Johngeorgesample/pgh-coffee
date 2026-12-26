import Skyline from './Skyline'

export default function CupsLogged({ count }: { count: number }) {
  return (
    <>
      <Skyline />
      <div className="flex flex-col gap-7 px-6 pt-4 pb-8 sm:flex-row sm:items-end sm:gap-8 sm:px-10 sm:pb-10">
        <p className="-ml-[0.04em] animate-rise font-serif text-[66cqw] leading-[0.95] tracking-tighter text-yellow-300 lining-nums motion-reduce:animate-none sm:text-[min(36cqw,19rem)]">
          {count}
        </p>
        <p className="font-serif text-3xl leading-tight tracking-tight text-balance sm:pb-6 sm:text-5xl">of 25 jars, brewed and logged.</p>
      </div>
    </>
  )
}
