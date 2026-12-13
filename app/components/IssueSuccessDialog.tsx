'use client'

import SubmissionSuccessDialog from './SubmissionSuccessDialog'

interface IProps {
  isOpen: boolean
  handleClose: () => void
}

export default function IssueSuccessDialog({ isOpen, handleClose }: IProps) {
  return (
    <SubmissionSuccessDialog
      isOpen={isOpen}
      handleClose={handleClose}
      title="Thank you!"
      message="Your correction is appreciated and will be reviewed. Updates may take a few days to appear on the site."
      showCheckIcon={false}
      backdropClassName="bg-gray-500/50"
    />
  )
}
