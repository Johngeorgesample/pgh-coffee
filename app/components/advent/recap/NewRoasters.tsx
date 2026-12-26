import { TITLE } from './styles'

export default function NewRoasters({ names }: { names: string[] }) {
  return (
    <>
      <p className={TITLE}>New to you this December</p>
      <p className="mt-2 text-lg">
        {names.length === 1
          ? 'A Pittsburgh roaster you hadn\u2019t heard of before the box.'
          : `${names.length} Pittsburgh roasters you hadn\u2019t heard of before the box.`}
      </p>
      <ul className="mt-6 font-serif text-xl leading-snug sm:text-2xl">
        {names.map(name => (
          <li key={name} className="border-t-2 border-gray-950/20 py-1.5">{name}</li>
        ))}
      </ul>
    </>
  )
}
