import Link from 'next/link'

const LINK = 'font-bold underline decoration-2 underline-offset-4'

const SignIn = () => (
  <>
    <Link href="/sign-in?next=/advent" className={LINK}>Sign in</Link> to see your favorite cup, the roasters you met, and where to grab your next one.
  </>
)

const message = (signedIn: boolean, failed: boolean) => {
  if (failed) return 'Couldn’t load your journal. Refresh to try again.'
  return signedIn ? 'You haven’t logged any jars yet. Tap a lid below to rate a favorite and build your recap.' : <SignIn />
}

export default function Prompt({ signedIn, failed }: { signedIn: boolean; failed: boolean }) {
  return <p className="mt-4 text-lg">{message(signedIn, failed)}</p>
}
