'use client'

import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { Check } from 'lucide-react'

interface SubmissionSuccessDialogProps {
  isOpen: boolean
  handleClose: () => void
  title: string
  message: string
  showCheckIcon?: boolean
  backdropClassName?: string
}

export default function SubmissionSuccessDialog({
  isOpen,
  handleClose,
  title,
  message,
  showCheckIcon = true,
  backdropClassName = 'bg-gray-500 bg-opacity-75',
}: SubmissionSuccessDialogProps) {
  return (
    <Dialog open={isOpen} onClose={handleClose} className="relative z-10">
      <DialogBackdrop
        transition
        className={`fixed inset-0 ${backdropClassName} transition-opacity data-closed:opacity-0 data-enter:duration-300 data-leave:duration-200 data-enter:ease-out data-leave:ease-in`}
      />

      <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
        <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
          <DialogPanel
            transition
            className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-[opacity,transform,translate,scale] data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-leave:duration-200 data-enter:ease-out data-leave:ease-in sm:my-8 sm:w-full sm:max-w-lg sm:data-closed:translate-y-0 sm:data-closed:scale-95"
          >
            <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
              <div className="sm:flex sm:items-start">
                {showCheckIcon && (
                  <div className="mx-auto flex size-12 shrink-0 items-center justify-center rounded-full bg-green-100 animate-stamp motion-reduce:animate-none sm:mx-0 sm:size-10">
                    <Check aria-hidden="true" className="size-6 text-green-600" />
                  </div>
                )}
                <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                  <DialogTitle as="h3" className="text-base font-semibold leading-6 text-gray-900">
                    {title}
                  </DialogTitle>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">{message}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-xs ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:ml-3 sm:w-auto"
              >
                Close dialog
              </button>
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  )
}
