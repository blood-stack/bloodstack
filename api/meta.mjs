import { fetchPublic, fail } from '../lib/blink-guard.mjs'
import { parseTags, preview, exportMeta, safePageUrl, editsFromParams } from '../lib/blink-viewer.mjs'


export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Method not allowed')
  const params = new URL(req.url, 'http://127.0.0.1').searchParams
  const url = safePageUrl(params.get('url'))
  if (!url) return fail(res, 400, 'Expected a public HTTP or HTTPS URL')
  try {
    const page = await fetchPublic(url, { accept: 'text/html', maxBytes: 524288 })
    if (!['text/html', 'application/xhtml+xml'].includes(page.mime))
      return fail(res, 502, 'Expected HTML')
    const tags = parseTags(page.data.toString('utf8'))
    const card = preview(tags, page.url, params.get('platform') || 'slack', editsFromParams(params))
    res.statusCode = 200
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.end(req.method === 'HEAD' ? undefined : exportMeta(card))
  } catch (error) {
    return fail(res, 502, error.message === 'Expected a public HTTP or HTTPS URL' ? error.message : 'Could not read this page')
  }
}
