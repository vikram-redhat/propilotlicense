interface Props {
  title: string
  description: string
  url: string
  publishedAt: string
  updatedAt: string
  about?: Record<string, unknown> // e.g. the Book a chapter page covers
  // The reviewer named in the schema. Most guides are reviewed by the Captain Panel (the
  // default); pass null for a page that hasn't been reviewed, and the schema names no reviewer.
  reviewedBy?: string | null
}

export function ArticleSchema({ title, description, url, publishedAt, updatedAt, about, reviewedBy = 'ProPilotLicence Captain Panel' }: Props) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    url,
    datePublished: publishedAt,
    dateModified: updatedAt,
    ...(about ? { about } : {}),
    author: { '@type': 'Organization', name: 'ProPilotLicence', url: 'https://www.propilotlicence.com' },
    publisher: { '@type': 'Organization', name: 'ProPilotLicence', url: 'https://www.propilotlicence.com' },
    ...(reviewedBy ? {
      reviewedBy: {
        '@type': 'Organization',
        name: reviewedBy,
        description: 'ProPilotLicence Captain Panel, airline captains who review questions and guides.',
      },
    } : {}),
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}
