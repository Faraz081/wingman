import { createContext, useContext, useEffect, useMemo, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import activeLocale from '@current-locale'

const RegionContext = createContext(null)

export function RegionProvider({ children }) {
  const location = useLocation()

  // Build-time static region selection
  const region = (import.meta.env.VITE_REGION || 'pk').toLowerCase()
  const isUS = region === 'us'
  const code = region
  const t = activeLocale

  // Helper to generate internal links (links are direct/root-relative on both domains)
  const link = useCallback((targetPath = '/') => {
    if (!targetPath) return '/'
    return targetPath
  }, [])

  // Switch region by navigating to the respective production domain preserving current path, search, and hash
  const switchTo = useCallback(
    (newCode) => {
      const targetCode = newCode.toLowerCase()
      if (targetCode === code) return

      const suffix = location.pathname + location.search + location.hash
      if (targetCode === 'us') {
        window.location.href = `https://www.gowingman.org${suffix}`
      } else {
        window.location.href = `https://www.wingman-llc.com${suffix}`
      }
    },
    [code, location.pathname, location.search, location.hash]
  )

  // Currency & price formatter per region
  const formatPrice = useCallback(
    (amount) => {
      if (typeof amount !== 'number') return `${amount}`
      if (isUS) {
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 0,
        }).format(amount)
      }
      return new Intl.NumberFormat('en-PK', {
        style: 'currency',
        currency: 'PKR',
        maximumFractionDigits: 0,
      }).format(amount)
    },
    [isUS]
  )

  // Sync document head metadata, canonical URL, and hreflang tags
  useEffect(() => {
    const siteUrl = (
      import.meta.env.VITE_SITE_URL ||
      (isUS ? 'https://www.gowingman.org' : 'https://www.wingman-llc.com')
    ).replace(/\/$/, '')
    const currentPath = location.pathname || '/'

    // 1. Update <link rel="canonical">
    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', `${siteUrl}${currentPath === '/' ? '' : currentPath}`)

    // 2. Add/update hreflang en-PK
    let hreflangPK = document.querySelector('link[rel="alternate"][hreflang="en-PK"]')
    if (!hreflangPK) {
      hreflangPK = document.createElement('link')
      hreflangPK.setAttribute('rel', 'alternate')
      hreflangPK.setAttribute('hreflang', 'en-PK')
      document.head.appendChild(hreflangPK)
    }
    hreflangPK.setAttribute(
      'href',
      `https://www.wingman-llc.com${currentPath === '/' ? '' : currentPath}`
    )

    // 3. Add/update hreflang en-US
    let hreflangUS = document.querySelector('link[rel="alternate"][hreflang="en-US"]')
    if (!hreflangUS) {
      hreflangUS = document.createElement('link')
      hreflangUS.setAttribute('rel', 'alternate')
      hreflangUS.setAttribute('hreflang', 'en-US')
      document.head.appendChild(hreflangUS)
    }
    hreflangUS.setAttribute(
      'href',
      `https://www.gowingman.org${currentPath === '/' ? '' : currentPath}`
    )
  }, [isUS, location.pathname])

  // Sync document title, description, and html lang
  useEffect(() => {
    if (t?.meta?.title) {
      document.title = t.meta.title
    }

    if (t?.meta?.description) {
      let metaDesc = document.querySelector('meta[name="description"]')
      if (!metaDesc) {
        metaDesc = document.createElement('meta')
        metaDesc.setAttribute('name', 'description')
        document.head.appendChild(metaDesc)
      }
      metaDesc.setAttribute('content', t.meta.description)
    }

    if (t?.meta?.lang) {
      document.documentElement.lang = t.meta.lang
    }
  }, [t])

  const contextValue = useMemo(
    () => ({
      t,
      code,
      isUS,
      link,
      switchTo,
      formatPrice,
    }),
    [t, code, isUS, link, switchTo, formatPrice]
  )

  return <RegionContext.Provider value={contextValue}>{children}</RegionContext.Provider>
}

export function useRegion() {
  const context = useContext(RegionContext)
  if (!context) {
    throw new Error('useRegion must be used within a <RegionProvider>')
  }
  return context
}
