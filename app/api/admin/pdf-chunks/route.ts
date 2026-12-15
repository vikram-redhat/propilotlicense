import { createServiceClient } from '@/lib/supabase'
import { isAdminRequest } from '@/lib/admin-auth'

// A book's extracted PDF text (pdf_chunks) for the admin book page: GET ?bookId= counts it,
// DELETE ?bookId= removes it. pdf_chunks has RLS with no policies (book text isn't public), so
// the browser can't reach it directly.
export const dynamic = 'force-dynamic'

async function bookId(req: Request): Promise<string | Response> {
  if (!await isAdminRequest(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const id = new URL(req.url).searchParams.get('bookId')
  return id || Response.json({ error: 'bookId required' }, { status: 400 })
}

export async function GET(req: Request) {
  const id = await bookId(req)
  if (id instanceof Response) return id
  const { count, error } = await createServiceClient().from('pdf_chunks').select('*', { count: 'exact', head: true }).eq('book_id', id)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ count: count ?? 0 })
}

export async function DELETE(req: Request) {
  const id = await bookId(req)
  if (id instanceof Response) return id
  const { error } = await createServiceClient().from('pdf_chunks').delete().eq('book_id', id)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
