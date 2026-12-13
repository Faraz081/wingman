// Is ?next=... a page on OUR site? Returns the path, or '' if it isn't safe.
// Blocks open redirects: "//evil.com", "/\evil.com", "https://evil.com", "javascript:..."
export function safeNextPath(value) {
  if (typeof value !== 'string' || value.length > 500) return ''
  if (!/^\/(?![/\\])/.test(value)) return '' // must start with ONE "/" (not "//" or "/\")
  // no control characters (tabs, newlines, …): browsers silently remove some of them
  if ([...value].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127)) return ''
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin) return ''
    return url.pathname + url.search + url.hash
  } catch {
    return ''
  }
}
