interface LoadNoticeProps {
  message: string
  action: string
  onAction: () => void
}

export default function LoadNotice({ message, action, onAction }: LoadNoticeProps) {
  return (
    <div role="alert" className="rounded-xl bg-white p-4 text-center text-sm text-gray-700 shadow-md">
      <p className="font-medium">{message}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-3 rounded-lg bg-yellow-300 px-4 py-2 font-semibold text-black hover:bg-yellow-400"
      >
        {action}
      </button>
    </div>
  )
}
