import { useId } from 'react'
import Field from './Field'

const OPTIONS = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
]

const HeardOfRoaster = ({ value, onChange }: { value: boolean | null; onChange: (heard: boolean | null) => void }) => {
  const name = useId()
  return (
    <Field label="Have you heard of this roaster before?">
      <div role="radiogroup" aria-label="Have you heard of this roaster before?" className="flex flex-wrap gap-2">
        {OPTIONS.map(({ label, value: option }) => (
          <label
            key={label}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border-2 border-gray-950 px-3.5 text-sm font-bold text-gray-950 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gray-950 has-[:focus-visible]:ring-offset-2 ${
              value === option ? 'bg-yellow-300 shadow-[2px_2px_0_#030712]' : 'bg-white'
            }`}
          >
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} onClick={() => value === option && onChange(null)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </Field>
  )
}

export default HeardOfRoaster
