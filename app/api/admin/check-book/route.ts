import { callClaude } from '@/lib/ai/claude'
import { bookCheckParams } from '@/lib/ai/params'
import { createAuthClient } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/roles'

export const maxDuration = 60

export async function POST(req: Request) {
  const authClient = await createAuthClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!isAdminUser(user)) return Response.json({ error: 'Unauthorized' }, { status: 403 })

  const { bookTitle, bookAuthor, subject } = await req.json()

  if (!bookTitle || !subject) {
    return Response.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Books come from the admin's own curated database — relevance is assumed.
  // Only run the depth check to surface the amber advisory for obscure books.

  // Depth check
  const { text } = await callClaude('bookChecker', bookCheckParams(bookTitle, bookAuthor ?? null, subject))
  const depthText = text.trim().toUpperCase() || 'NOT WELL'

  const familiarity: 'WELL' | 'PARTIALLY' | 'NOT WELL' =
    depthText.includes('NOT WELL') ? 'NOT WELL' :
    depthText.includes('PARTIALLY') ? 'PARTIALLY' : 'WELL'

  return Response.json({ relevant: true, familiarity })
  // Note: relevant is always true — books come from the admin's curated DB
}
