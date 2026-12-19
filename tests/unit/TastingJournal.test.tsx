import { StrictMode } from 'react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import TastingJournal from '@/app/components/advent/TastingJournal'

global.fetch = vi.fn().mockResolvedValue({ ok: true })

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }))

const plausible = vi.hoisted(() => vi.fn())
vi.mock('next-plausible', () => ({ usePlausible: () => plausible }))

vi.mock('@/app/components/AuthProvider', () => ({ useAuth: () => ({ user: auth.user }) }))

const signUp = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { signUp } }) }))

const renderJournal = () => render(<TastingJournal day={1} step={1} notes={['Red apple', 'Cocoa']} returnTo="/advent/1" />)

describe('TastingJournal', () => {
  beforeEach(() => {
    localStorage.clear()
    auth.user = null
    signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: {} }, error: null })
    plausible.mockClear()
  })

  // Signed-out visitors are sent to sign-up mid-entry, so the draft has to
  // survive the round trip or the CTA destroys what it is asking them to keep.
  it('restores a signed-out draft after the page is left and reopened', () => {
    renderJournal()

    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: /Cocoa/ }))

    cleanup()
    renderJournal()

    expect(screen.getByRole('button', { name: '4 out of 5' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Cocoa/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps a custom note visible after a reopen', () => {
    renderJournal()

    fireEvent.click(screen.getByRole('button', { name: /Add your own note/ }))
    const input = screen.getByLabelText('Add your own tasting note')
    fireEvent.change(input, { target: { value: 'Dried cherry' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    cleanup()
    renderJournal()

    expect(screen.getByRole('button', { name: /Dried cherry/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('logs a signed-out visitor’s cup once they sign up from the save dialog', async () => {
    renderJournal()

    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: /Cocoa/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Espresso' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))

    expect(await screen.findByText('Jar #01 draft')).toBeInTheDocument()
    expect(screen.getByText('Espresso · 1 tasting note')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Google & save' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Continue with email/i }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.co' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'hunter22' } })
    auth.user = { id: 'u1' }
    fireEvent.click(screen.getByRole('button', { name: 'Create account & save' }))

    await waitFor(() => expect(screen.getByText('Logged · Day 01')).toBeInTheDocument())
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ rating: 4, logged: true })
    expect(plausible.mock.calls.filter(([event]) => event === 'AdventSaveAuthCompleted')).toHaveLength(1)
  })

  it('clears the pending flag when the save dialog is closed without signing in', async () => {
    renderJournal()

    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ pending: true })

    fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ pending: false })
  })

  it('keeps the cup pending when the dialog is closed after a confirmation email went out', async () => {
    signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null })
    renderJournal()
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))
    fireEvent.click(await screen.findByRole('button', { name: /Continue with email/i }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.co' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'hunter22' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account & save' }))
    await screen.findByText(/check your email/i)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ pending: true })
  })

  it('logs the cup when a visitor comes back signed in from a Google or email-confirmation redirect', async () => {
    renderJournal()
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))

    cleanup()
    auth.user = { id: 'u1' }
    renderJournal()

    expect(await screen.findByText('Logged · Day 01')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ rating: 4, logged: true, pending: false })
  })

  // The draft is the only copy until the server has it, so a failed save after
  // sign-up must leave it pending for the next visit to retry.
  it('keeps the cup pending when the server rejects the save', async () => {
    renderJournal()
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))

    cleanup()
    auth.user = { id: 'u1' }
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response)
    renderJournal()

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/journal/advent-2026-1', expect.objectContaining({ method: 'PUT' })))
    expect(screen.queryByText('Logged · Day 01')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ logged: false, pending: true })
  })

  it('tells a signed-in user when their save fails', async () => {
    auth.user = { id: 'u1' }
    renderJournal()
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response)
    fireEvent.click(screen.getByRole('button', { name: 'Save tasting note' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save your cup')
  })

  it('saves the heard-of-roaster answer with the cup', async () => {
    auth.user = { id: 'u1' }
    renderJournal()
    fireEvent.click(screen.getByLabelText('4 out of 5'))
    fireEvent.click(screen.getByLabelText('Yes'))
    fireEvent.click(screen.getByText('Save tasting note'))
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        '/api/journal/advent-2026-1',
        expect.objectContaining({ body: expect.stringContaining('"heard_of_roaster":true') }),
      ),
    )
  })

  it('clears the heard-of-roaster answer when the selected option is clicked again', () => {
    renderJournal()
    fireEvent.click(screen.getByLabelText('No'))
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ heard: false })
    fireEvent.click(screen.getByLabelText('No'))
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ heard: null })
  })

  it('aborts an in-flight saved-cup lookup on unmount and ignores late responses', async () => {
    let resolveFetch!: (res: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { resolveFetch = resolve }))
    auth.user = { id: 'u1' }

    const { unmount } = renderJournal()
    const [url, init] = vi.mocked(fetch).mock.calls.at(-1)!
    expect(url).toBe('/api/journal')
    expect(init?.signal).toBeInstanceOf(AbortSignal)

    unmount()
    expect(init?.signal?.aborted).toBe(true)

    await act(async () => {
      resolveFetch(Response.json([{ coffee_id: 'advent-2026-1', rating: 5, tasted: ['Cocoa'], method: 'Espresso', body: null, heard_of_roaster: null }]))
    })
    expect(localStorage.getItem('journal:advent-2026-1')).toBeNull()
  })

  it('does not overwrite local edits with a slower saved-cup response', async () => {
    let resolveFetch!: (res: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { resolveFetch = resolve }))
    auth.user = { id: 'u1' }

    renderJournal()
    fireEvent.click(screen.getByRole('button', { name: '5 out of 5' }))

    await act(async () => {
      resolveFetch(Response.json([{ coffee_id: 'advent-2026-1', rating: 2, tasted: [], method: null, body: null, heard_of_roaster: null }]))
    })

    expect(screen.getByRole('button', { name: '5 out of 5' })).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ rating: 5, logged: false })
  })

  it('completes a pending save once under StrictMode and clears pending storage if unmounted mid-save', async () => {
    localStorage.setItem(
      'journal:advent-2026-1',
      JSON.stringify({ rating: 4, tasted: ['Cocoa'], method: 'Espresso', body: '', heard: null, logged: false, pending: true }),
    )
    auth.user = { id: 'u1' }

    let resolvePut!: (res: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { resolvePut = resolve }))

    const { unmount } = render(
      <StrictMode>
        <TastingJournal day={1} step={1} notes={['Red apple', 'Cocoa']} returnTo="/advent/1" />
      </StrictMode>,
    )

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith('/api/journal/advent-2026-1', expect.objectContaining({ method: 'PUT' })),
    )
    expect(plausible.mock.calls.filter(([event]) => event === 'AdventSaveAuthCompleted')).toHaveLength(1)

    unmount()
    await act(async () => {
      resolvePut({ ok: true } as Response)
    })

    expect(JSON.parse(localStorage.getItem('journal:advent-2026-1')!)).toMatchObject({ rating: 4, logged: true, pending: false })
  })
})
