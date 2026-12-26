// Request parameters for each Claude call on the site, shared by the routes and their tests,
// so a test sends exactly what production sends. The model comes from lib/ai/models.ts.
//
// The 5.6 models always think, and thinking counts towards max_tokens, so each limit leaves room
// for it; effort sets how much they think.

export const generatorParams = (prompt: string) => ({
  max_tokens: 16000,
  output_config: { effort: 'medium' as const },
  messages: [{ role: 'user' as const, content: prompt }],
})

export const bookCheckParams = (bookTitle: string, bookAuthor: string | null, subject: string) => ({
  max_tokens: 2000,
  output_config: { effort: 'low' as const },
  messages: [{
    role: 'user' as const,
    content:
      `The book "${bookTitle}" by ${bookAuthor} is a DGCA-prescribed aviation training textbook for ${subject}. ` +
      `How well do you know the specific contents, chapter structure, and page layout of this edition? ` +
      `Reply with only: WELL, PARTIALLY, or NOT WELL.`,
  }],
})
