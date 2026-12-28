// GET /api/blink?url=https%3A%2F%2Fexample.com returns public page metadata only.
import { lookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import ipaddr from 'ipaddr.js'
import { Parser } from 'htmlparser2'

export function metadata(html) {
  const tags = {}
  let title = '', inTitle = false
  new Parser({
    onopentag(name, attrs) {
      if (name === 'title') inTitle = true
      if (name !== 'meta') return
      const key = (attrs.property || attrs.name || '').toLowerCase()
      if (/^(description|og:(title|description|image|image:alt)|twitter:image)$/.test(key) && attrs.content)
        tags[key] ||= attrs.content
    },
    ontext(text) { if (inTitle) title += text },
    onclosetag(name) { if (name === 'title') inTitle = false },
  }).end(html)
  return { title: title.trim(), tags }
}

export async function preview(url, signal = AbortSignal.timeout(8000), redirects = 4) {
  const client = url.protocol === 'https:' ? https : url.protocol === 'http:' ? http : null
  if (!client || url.port || url.username || url.password || url.href.length > 4096)
    throw new Error('Expected a public HTTP or HTTPS URL')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const { address, family } = await lookup(host)
  if (ipaddr.process(address).range() !== 'unicast')
    throw new Error('Expected a public address')

  // Pin the checked address while preserving the hostname for TLS and Host.
  const response = await new Promise((resolve, reject) => {
    client.get(url, {
      signal, agent: false, family,
      lookup: (_, options, done) => done(null, address, family),
      headers: { Accept: 'text/html', 'User-Agent': 'Blink/1.0' },
    }, resolve).on('error', reject)
  })
  const { statusCode, headers } = response
  if (statusCode >= 300 && statusCode < 400 && headers.location && redirects) {
    response.destroy()
    return preview(new URL(headers.location, url), signal, redirects - 1)
  }
  if (statusCode !== 200 || !/^text\/html\b/i.test(headers['content-type'])) {
    response.destroy()
    throw new Error('Expected HTML')
  }
  const chunks = []
  let size = 0
  for await (const chunk of response) {
    chunks.push(chunk)
    size += chunk.length
    if (size >= 512 * 1024) break
  }
  return { url: url.href, ...metadata(Buffer.concat(chunks).toString()) }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).end()
  try {
    res.json(await preview(new URL(req.query.url)))
  } catch {
    res.status(400).json({ error: 'Could not read this page. Check the public URL and try again.' })
  }
}
