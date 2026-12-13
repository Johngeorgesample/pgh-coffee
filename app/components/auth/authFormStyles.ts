export const ADVENT_PRESS =
  'transition-[transform,box-shadow,background-color] duration-150 ease-out active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'

export const MIN_PASSWORD_LENGTH = 6

export const EMAIL_FORM_STYLES = {
  advent: {
    dividerLine: 'w-full border-t-2 border-gray-200',
    dividerLabel: 'bg-white px-2.5 text-[10px] font-bold uppercase tracking-widest text-gray-500',
    label: 'block text-[10px] font-bold uppercase tracking-widest text-gray-900 mb-1.5',
    passwordHeader: 'flex items-center justify-between mb-1.5',
    passwordLabel: 'text-[10px] font-bold uppercase tracking-widest text-gray-900',
    input:
      'block w-full rounded-lg border-2 border-gray-950 bg-white py-2.5 px-3.5 text-sm text-gray-950 placeholder:text-gray-400 outline-none focus:border-gray-950 focus:bg-yellow-50 focus:ring-0 transition-colors',
    submitBase: `w-full rounded-lg border-2 border-gray-950 py-3 px-4 text-xs font-bold uppercase tracking-widest text-gray-950 shadow-[3px_3px_0_#030712] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-950 ${ADVENT_PRESS}`,
    submitLoading: 'bg-yellow-100 cursor-not-allowed shadow-none',
    submitIdle: 'bg-yellow-300 hover:bg-yellow-400',
    switchButton: 'font-bold text-gray-950 underline decoration-2 underline-offset-2 hover:bg-yellow-200 px-0.5 rounded-xs',
  },
  default: {
    dividerLine: 'w-full border-t border-gray-300',
    dividerLabel: 'bg-white px-2 text-sm text-gray-500',
    label: 'block text-sm font-medium text-gray-900 mb-2',
    passwordHeader: 'flex items-center justify-between mb-2',
    passwordLabel: 'text-sm font-medium text-gray-900',
    input:
      'block w-full rounded-lg border-0 py-3 px-4 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-yellow-400 sm:text-sm',
    submitBase:
      'w-full rounded-lg py-3 px-4 text-sm font-semibold text-black shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-400',
    submitLoading: 'bg-yellow-100 cursor-not-allowed',
    submitIdle: 'bg-yellow-300 hover:bg-yellow-400',
    switchButton: 'font-semibold text-yellow-600 hover:text-yellow-500',
  },
} as const
