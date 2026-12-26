const SIZES = ['text-6xl sm:text-8xl', 'text-5xl sm:text-7xl', 'text-4xl sm:text-6xl']

export default function Palate({ notes }: { notes: string[] }) {
  return (
    <>
      <p className="text-lg text-white">You kept tasting</p>
      <ul className="mt-4 space-y-2 font-serif tracking-tight wrap-break-word text-yellow-300">
        {notes.map((note, i) => (
          <li key={note} className={SIZES[i]}>{note}</li>
        ))}
      </ul>
    </>
  )
}
