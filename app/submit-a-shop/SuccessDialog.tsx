'use client'

import SubmissionSuccessDialog from '@/app/components/SubmissionSuccessDialog'

interface TProps {
  handleClose: () => void
  isOpen: boolean
}

export default function SuccessDialog({ isOpen, handleClose }: TProps) {
  return (
    <SubmissionSuccessDialog
      isOpen={isOpen}
      handleClose={handleClose}
      title="Success!"
      message="Your submission has been received. I manually check each submission, so it might take a few days to see your submission on the site."
    />
  )
}
