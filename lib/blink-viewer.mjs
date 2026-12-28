// Tags, platform rules and export for the public Blink viewer.
// Mirrors blink's core/meta.blood and core/platforms.blood closely enough that
// the hosted cards match the local ones. Remote HTML is untrusted input: every
// value is escaped before it reaches meta or HTML output.
import { Parser } from 'htmlparser2'

const MAX_TAGS = 20000
const SCAN_LIMIT = 512 * 1024

function normKey(key) {
  let text = String(key || '').trim().toLowerCase()
  for (const prefix of ['meta:', 'property:', 'name:', 'link:', 'rel:'])
    if (text.startsWith(prefix)) text = text.slice(prefix.length)
  return text
}

function absolute(value) {
  try {
    const url = new URL(String(value || '').trim())
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function resolveUrl(page, raw) {
  try {
    const url = new URL(String(raw || '').trim(), page)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function parseSize(text) {
  const match = String(text || '').match(/(\d{1,5})x(\d{1,5})/)
  if (match) return Number(match[1]) * Number(match[2])
  const single = String(text || '').match(/(\d{1,5})/)
  return single ? Number(single[1]) ** 2 : 0
}

export function domainOf(page) {
  try { return new URL(page).hostname } catch { return '' }
}

export function parseTags(html) {
  const tags = []
  const title = { open: false, text: '' }
  let scanned = 0
  const push = (key, value, sizes) => {
    if (tags.length >= MAX_TAGS) return
    tags.push({ key, value: String(value || ''), sizes: sizes || '' })
  }
  const parser = new Parser({
    onopentag(name, attrs) {
      if (tags.length >= MAX_TAGS) return
      if (name === 'title') { title.open = true; return }
      if (name === 'meta') {
        const key = normKey(attrs.property || attrs.name || '')
        if (key && attrs.content != null) push(key, attrs.content)
        return
      }
      if (name === 'link') {
        const rel = String(attrs.rel || '').toLowerCase().trim()
        const href = attrs.href
        if (!href) return
        if (rel.split(/\s+/).includes('canonical')) push('canonical', href)
        if (['icon', 'shortcut icon', 'shortcut-icon', 'apple-touch-icon', 'apple-touch-icon-precomposed']
          .some(token => rel.split(/\s+/).includes(token))) push('icon', href, attrs.sizes || '')
      }
    },
    ontext(text) {
      if (title.open) {
        title.text += text
        scanned += text.length
      }
    },
    onclosetag(name) {
      if (name === 'title') { title.open = false; push('title', title.text) }
      scanned += 1
    },
  })
  parser.end(html)
  if (title.text.trim() && !tags.some(tag => tag.key === 'title')) push('title', title.text)
  return tags
}

function firstNonempty(tags, keys) {
  for (const key of keys) {
    const want = normKey(key)
    for (const tag of tags) {
      if (normKey(tag.key) !== want) continue
      const value = String(tag.value || '').trim()
      if (value) return { key: want, value }
    }
  }
  return null
}

function select(tags, keys) {
  const found = firstNonempty(tags, keys)
  return found ? [found.value, found.key] : ['', '']
}

function editValue(edits, field) {
  const want = normKey(field)
  for (const item of edits) {
    if (normKey(item.key) !== want) continue
    const value = String(item.value || '').trim()
    if (value) return value
  }
  return ''
}

function platformId(name) {
  const text = String(name || '').trim().toLowerCase()
  if (text === 'x' || text === 'twitter') return 'x'
  if (text === 'facebook' || text === 'fb') return 'facebook'
  if (text === 'linkedin' || text === 'linked-in') return 'linkedin'
  if (text === 'google') return 'google'
  return 'slack'
}

const RULES = {
  facebook: { title: 60, description: 155, order: ['og', 'twitter', 'html'] },
  x: { title: 70, description: 200, order: ['twitter', 'og', 'html'] },
  linkedin: { title: 70, description: 150, order: ['og', 'twitter', 'html'] },
  google: { title: 60, description: 160, order: ['html', 'og', 'twitter'] },
  slack: { title: 100, description: 300, order: ['og', 'twitter', 'html'] },
}

function keysFor(field, source) {
  if (field === 'title')
    return source === 'og' ? ['og:title'] : source === 'twitter' ? ['twitter:title'] : ['title', 'html:title']
  if (field === 'description')
    return source === 'og' ? ['og:description'] : source === 'twitter' ? ['twitter:description'] : ['description', 'html:description']
  if (field === 'image_url')
    return source === 'og' ? ['og:image', 'og:image:url'] : source === 'twitter' ? ['twitter:image', 'twitter:image:src'] : []
  return []
}

function fieldKeys(field, platform) {
  return RULES[platformId(platform)].order.flatMap(source => keysFor(field, source))
}

function iconRank(url) {
  const lower = String(url || '').toLowerCase()
  if (lower.includes('.svg')) return 1
  if (lower.includes('.png')) return 2
  return 3
}

function chooseIcon(tags, page) {
  let best = null
  for (const item of tags) {
    const key = normKey(item.key)
    if (key !== 'icon' && !key.startsWith('icon:') && key !== 'favicon' && key !== 'favicon_url' &&
      key !== 'icon_url' && key !== 'apple-touch-icon' && key !== 'apple-touch-icon-precomposed') continue
    const raw = String(item.value || '').trim()
    const lower = raw.toLowerCase()
    if (!raw || lower.startsWith('data:') || lower.startsWith('javascript:')) continue
    const relative = !absolute(raw)
    const target = relative ? resolveUrl(page, raw) : raw
    if (!target) continue
    const rank = iconRank(target)
    const area = parseSize(item.sizes) || parseSize(target) || (key.startsWith('apple-touch-icon') ? 32400 : 1024)
    if (!best || rank < best.rank || (rank === best.rank && area > best.area))
      best = { rank, area, url: target, source: key, relative, insecure: target.toLowerCase().startsWith('http://') }
  }
  return best || { url: '', source: '', relative: false, insecure: false }
}

function charCount(text) {
  return Array.from(String(text || '')).length
}

function safeText(text) {
  return Array.from(String(text || '')).filter(c => {
    const code = c.codePointAt(0)
    return !(code < 32 || (code >= 127 && code <= 159))
  }).slice(0, 100).join('')
}

function ogConflicts(tags) {
  const out = []
  const seen = new Map()
  for (const item of tags) {
    const key = normKey(item.key)
    const value = String(item.value || '').trim()
    if (!key.startsWith('og:') || !value) continue
    if (seen.has(key) && seen.get(key) !== value && !out.some(line => line.startsWith(`conflicting ${key}:`)))
      out.push(`conflicting ${key}: "${safeText(seen.get(key))}" vs "${safeText(value)}"`)
    if (!seen.has(key)) seen.set(key, value)
  }
  return out
}

export function preview(tags, page, platform = 'slack', edits = []) {
  const id = platformId(platform)
  const limits = RULES[id]
  const host = domainOf(page)
  const audit = []

  const [scrapedTitle, titleSourceRaw] = select(tags, fieldKeys('title', id))
  const editedTitle = editValue(edits, 'title')
  const title = editedTitle || scrapedTitle || host
  const titleSource = editedTitle ? 'edit' : scrapedTitle ? titleSourceRaw : 'domain'

  const [scrapedSite, siteSourceRaw] = select(tags, ['og:site_name', 'application-name'])
  const editedSite = editValue(edits, 'site')
  const site = editedSite || scrapedSite || host
  const siteSource = editedSite ? 'edit' : scrapedSite ? siteSourceRaw : 'domain'

  const [scrapedDesc, descSourceRaw] = select(tags, fieldKeys('description', id))
  const editedDesc = editValue(edits, 'description')
  const description = editedDesc || scrapedDesc
  const descSource = editedDesc ? 'edit' : descSourceRaw

  const [scrapedImage, imageSourceRaw] = select(tags, fieldKeys('image_url', id))
  const editedImage = editValue(edits, 'image_url')
  const rawImage = editedImage || scrapedImage
  const imageRelative = Boolean(rawImage) && !absolute(rawImage)
  const imageUrl = imageRelative ? resolveUrl(page, rawImage) : rawImage
  const imageSource = editedImage ? 'edit' : imageSourceRaw

  const [scrapedCanonical, canonicalSourceRaw] = select(tags, ['canonical', 'link:canonical', 'canonical_url', 'og:url'])
  const editedCanonical = editValue(edits, 'canonical_url')
  const rawCanonical = editedCanonical || scrapedCanonical
  const canonicalRelative = Boolean(rawCanonical) && !absolute(rawCanonical)
  const canonicalUrl = canonicalRelative ? resolveUrl(page, rawCanonical) : rawCanonical
  const canonicalSource = editedCanonical ? 'edit' : canonicalSourceRaw

  const icon = chooseIcon(tags, page)
  const editedFavicon = editValue(edits, 'favicon_url')
  const faviconRelative = Boolean(editedFavicon) && !absolute(editedFavicon)
  const faviconUrl = editedFavicon ? (faviconRelative ? resolveUrl(page, editedFavicon) : editedFavicon) : icon.url
  const faviconSource = editedFavicon ? 'edit' : icon.source
  const faviconInsecure = faviconUrl.toLowerCase().startsWith('http://')

  const [scrapedVariant, variantSourceRaw] = select(tags, ['twitter:card'])
  const editedVariant = editValue(edits, 'card_variant')
  const cardVariant = editedVariant || scrapedVariant || (imageUrl ? 'summary_large_image' : 'summary')
  const variantSource = editedVariant ? 'edit' : scrapedVariant ? variantSourceRaw : 'inferred'

  const truncatedTitle = charCount(title) > limits.title
  const truncatedDesc = charCount(description) > limits.description

  audit.push(`title from ${titleSource}`)
  audit.push(`site from ${siteSource}`)
  if (descSource) audit.push(`description from ${descSource}`)
  if (imageSource) audit.push(`image_url from ${imageSource}`)
  if (faviconSource) audit.push(`favicon_url from ${faviconSource}`)
  if (canonicalSource) audit.push(`canonical_url from ${canonicalSource}`)
  audit.push(`card_variant from ${variantSource}`)
  if (!firstNonempty(tags, ['og:title'])) audit.push('missing og:title')
  if (!firstNonempty(tags, ['og:description'])) audit.push('missing og:description')
  if (!firstNonempty(tags, ['og:image'])) audit.push('missing og:image')
  if (!firstNonempty(tags, ['twitter:card'])) audit.push('missing twitter:card')
  if (!firstNonempty(tags, ['canonical', 'link:canonical', 'canonical_url', 'og:url'])) audit.push('missing canonical')
  if (imageRelative) audit.push('relative image_url resolved against page URL')
  if (canonicalRelative) audit.push('relative canonical_url resolved against page URL')
  if (icon.relative && !editedFavicon) audit.push('relative favicon_url resolved against page URL')
  if (imageUrl.toLowerCase().startsWith('http://')) audit.push('insecure image_url: plain HTTP')
  if (canonicalUrl.toLowerCase().startsWith('http://')) audit.push('insecure canonical_url: plain HTTP')
  if (faviconInsecure) audit.push('insecure favicon_url: plain HTTP')
  if (truncatedTitle) audit.push(`title exceeds ${id} limit of ${limits.title} characters (${charCount(title)})`)
  if (truncatedDesc) audit.push(`description exceeds ${id} limit of ${limits.description} characters (${charCount(description)})`)
  const hasTitle = Boolean(firstNonempty(tags, ['title', 'html:title', 'og:title', 'twitter:title']))
  const hasDesc = Boolean(firstNonempty(tags, ['description', 'html:description', 'og:description', 'twitter:description']))
  if (!hasTitle && !hasDesc) audit.push('empty SPA shell: no title or description tags')
  for (const line of ogConflicts(tags)) audit.push(line)

  const sources = [
    { key: 'domain', value: 'url' },
    { key: 'site', value: siteSource },
    { key: 'title', value: titleSource },
    { key: 'description', value: descSource },
    { key: 'image_url', value: imageSource },
    { key: 'favicon_url', value: faviconSource },
    { key: 'canonical_url', value: canonicalSource },
    { key: 'card_variant', value: variantSource },
  ]

  return {
    domain: host, site, title, description, image_url: imageUrl, favicon_url: faviconUrl,
    canonical_url: canonicalUrl, card_variant: cardVariant, truncated_title: truncatedTitle,
    truncated_desc: truncatedDesc, sources, audit,
  }
}

function htmlEscape(text) {
  return String(text || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]))
}

function metaTag(out, attr, name, value) {
  if (value) out.push(`<meta ${attr}="${htmlEscape(name)}" content="${htmlEscape(value)}">`)
}

export function exportMeta(card) {
  const out = []
  if (card.title) out.push(`<title>${htmlEscape(card.title)}</title>`)
  metaTag(out, 'name', 'description', card.description)
  if (card.canonical_url) out.push(`<link rel="canonical" href="${htmlEscape(card.canonical_url)}">`)
  metaTag(out, 'property', 'og:title', card.title)
  metaTag(out, 'property', 'og:description', card.description)
  metaTag(out, 'property', 'og:image', card.image_url)
  metaTag(out, 'property', 'og:url', card.canonical_url)
  metaTag(out, 'property', 'og:site_name', card.site)
  metaTag(out, 'name', 'twitter:card', card.card_variant)
  metaTag(out, 'name', 'twitter:title', card.title)
  metaTag(out, 'name', 'twitter:description', card.description)
  metaTag(out, 'name', 'twitter:image', card.image_url)
  return out.join('\n') + '\n'
}

export function editsFromParams(searchParams) {
  const fields = ['title', 'description', 'image_url', 'site', 'favicon_url', 'canonical_url', 'card_variant']
  const edits = []
  for (const field of fields) {
    const value = searchParams.get(field)
    if (!value || value.length > 1024 || /[\u0000-\u001f\u007f]/.test(value)) continue
    edits.push({ key: field, value })
  }
  return edits
}

export function safePageUrl(raw) {
  const url = absolute(raw)
  if (!url) return ''
  try {
    const parsed = new URL(url)
    if (!parsed.hostname || parsed.username || parsed.password || parsed.port) return ''
    return parsed.href
  } catch { return '' }
}

export { SCAN_LIMIT }
