export function isAppleDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const platform = navigator.platform || ''
  const touchMac = /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1
  return /iPhone|iPad|iPod/i.test(ua) || /Mac/i.test(platform) || touchMac
}

export function getMapLinks(address) {
  const query = encodeURIComponent(String(address || '').trim())
  return {
    google: `https://www.google.com/maps/search/?api=1&query=${query}`,
    apple: `https://maps.apple.com/?q=${query}`,
    embed: `https://www.google.com/maps?q=${query}&output=embed`,
  }
}
