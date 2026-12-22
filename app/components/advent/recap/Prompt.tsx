import Link from 'next/link'

const LINK = 'font-bold underline decoration-2 underline-offset-4'

const SignIn = () => (
  <>
    <Link href="/sign-in?next=/advent" className={LINK}>Sign in</Link> to see your top cup, the roasters you met, and where to drink next.
  </>
)

const message = (signedIn: boolean, failed: boolean) => {
  if (failed) return 'Couldn’t load your journal. Refresh to try again.'
  return signedIn ? 'Nothing logged yet. Pick the jar you liked best and rate it to start your recap.' : <SignIn />
}

export default function Prompt({ signedIn, failed }: { signedIn: boolean; failed: boolean }) {
  return <p className="mt-4 text-lg">{message(signedIn, failed)}</p>
}
