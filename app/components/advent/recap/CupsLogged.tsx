import { RISE, TITLE } from './styles'

export default function CupsLogged({ count }: { count: number }) {
  return (
    <>
      <p className={`font-serif text-[11rem] leading-[0.8] tracking-tighter sm:text-[17rem] ${RISE}`}>{count}</p>
      <p className={`mt-16 ${TITLE}`}>of 25 jars, brewed and logged.</p>
    </>
  )
}
