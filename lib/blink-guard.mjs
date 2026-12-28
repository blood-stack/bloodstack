// Public fetch guard for viewer functions: resolve, check every destination,
// then pin the checked address while keeping TLS and Host. No credentials,
// ports or non-unicast addresses.
import { lookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import ipaddr from 'ipaddr.js'

const UA = 'Blink/1.0 (+https://bloodstack.dev/blink/)'

function checkedUrl(raw) {
  const url = new URL(raw)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Expected a public HTTP or HTTPS URL')
  if (url.port || url.username || url.password || url.href.length > 4096)
    throw new Error('Expected a public HTTP or HTTPS URL')
  if (!url.hostname) throw new Error('Expected a public host')
  return url
}

async function pinned(url, signal) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const { address, family } = await lookup(host)
  if (ipaddr.process(address).range() !== 'unicast') throw new Error('Expected a public address')
  return { address, family }
}

export async function fetchPublic(raw, { accept = 'text/html', maxBytes = 524288, redirects = 4, signal } = {}) {
  let url = checkedUrl(raw)
  for (;;) {
    const { address, family } = await pinned(url, signal)
    const client = url.protocol === 'https:' ? https : http
    const response = await new Promise((resolve, reject) => {
      const request = client.get(url, {
        signal, agent: false, family,
        lookup: (_host, _options, done) => done(null, address, family),
        headers: { Accept: accept, 'User-Agent': UA },
      }, resolve)
      request.on('error', reject)
    })
    const { statusCode, headers } = response
    if (statusCode >= 300 && statusCode < 400 && headers.location && redirects > 0) {
      response.destroy()
      url = checkedUrl(new URL(headers.location, url).href)
      redirects -= 1
      continue
    }
    const mime = String(headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (statusCode < 200 || statusCode >= 300) {
      response.destroy()
      throw new Error(`HTTP ${statusCode}`)
    }
    const chunks = []
    let size = 0
    for await (const chunk of response) {
      chunks.push(chunk)
      size += chunk.length
      if (size >= maxBytes) {
        response.destroy()
        break
      }
    }
    return { url: url.href, mime, data: Buffer.concat(chunks) }
  }
}

export function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(body))
}

export function fail(res, status, message) {
  json(res, status, { error: message })
}
