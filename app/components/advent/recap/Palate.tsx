import { KICKER } from './styles'

const SERIF_CHAR_WIDTH = 0.49
const WIDE_LETTER_EXTRA = 0.35
const USABLE_WIDTH = 90
const TALLEST = '36cqw, 13rem'

const widthInEms = (note: string) => note.length * SERIF_CHAR_WIDTH + (note.match(/[mw]/gi)?.length ?? 0) * WIDE_LETTER_EXTRA

const fitted = (note: string) => `min(${USABLE_WIDTH / widthInEms(note)}cqw, ${TALLEST})`

export default function Palate({ notes }: { notes: string[] }) {
  return (
    <>
      <p className={KICKER}>You kept tasting</p>
      <ul className="font-serif leading-[0.95] tracking-tight">
        {notes.map(note => (
          <li key={note} style={{ fontSize: fitted(note) }} className="whitespace-nowrap">{note}</li>
        ))}
      </ul>
    </>
  )
}
