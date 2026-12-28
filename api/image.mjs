import { fetchPublic, fail } from '../lib/blink-guard.mjs'
import { safePageUrl } from '../lib/blink-viewer.mjs'


const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp'])

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Method not allowed')
  const params = new URL(req.url, 'http://127.0.0.1').searchParams
  const url = safePageUrl(params.get('url'))
  if (!url) return fail(res, 400, 'Expected a public HTTP or HTTPS URL')
  try {
    const image = await fetchPublic(url, {
      accept: 'image/png,image/jpeg,image/webp', maxBytes: 8 * 1024 * 1024, redirects: 4,
    })
    if (!ALLOWED.has(image.mime)) return fail(res, 502, 'Unsupported image type')
    res.statusCode = 200
    res.setHeader('Content-Type', image.mime)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.end(req.method === 'HEAD' ? undefined : image.data)
  } catch {
    return fail(res, 502, 'Could not load this image')
  }
}
