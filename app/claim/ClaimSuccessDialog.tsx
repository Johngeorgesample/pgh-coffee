'use client'

import SubmissionSuccessDialog from '@/app/components/SubmissionSuccessDialog'

interface TProps {
  handleClose: () => void
  isOpen: boolean
}

export default function ClaimSuccessDialog({ isOpen, handleClose }: TProps) {
  return (
    <SubmissionSuccessDialog
      isOpen={isOpen}
      handleClose={handleClose}
      title="Claim submitted"
      message="Thanks! I review every claim by hand to confirm ownership before handing over the keys to a listing. I'll reach out at the email you provided within a few days."
    />
  )
}
