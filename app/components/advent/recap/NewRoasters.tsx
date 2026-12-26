import { KICKER } from './styles'

const sizeFor = (count: number) => (count > 12 ? 'text-[5.2cqw] sm:text-[min(3.6cqw,2.5rem)]' : 'text-[10.5cqw] sm:text-[min(7cqw,4.5rem)]')

export default function NewRoasters({ names }: { names: string[] }) {
  return (
    <>
      <div>
        <p className={KICKER}>New to you this December</p>
        <p className="mt-1">
          {names.length === 1
            ? 'A Pittsburgh roaster you hadn\u2019t heard of before the box.'
            : `${names.length} Pittsburgh roasters you hadn\u2019t heard of before the box.`}
        </p>
      </div>
      <ul className={`font-serif leading-[1.12] tracking-tight text-yellow-300 ${sizeFor(names.length)}`}>
        {names.map((name, i) => (
          <li key={name} className="inline">
            {name}
            {i < names.length - 1 && <span aria-hidden className="text-white"> / </span>}
          </li>
        ))}
      </ul>
    </>
  )
}
