export const getOptions = (locale: string, ns: string[]) => ({
  debug: process.env.NODE_ENV === 'development',
  fallbackLng: 'fr',
  supportedLngs: ['fr', 'en'],
  defaultNS: 'common',
  fallbackNS: 'common',
  ns,
  reloadOnPrerender: process.env.NODE_ENV === 'development',
})

export const getI18nProps = async (locale: string, ns: string[] = ['common']) => {
  // Import translation files
  let resources
  try {
    if (locale === 'fr') {
      resources = await import('../public/locales/fr/common.json')
    } else {
      resources = await import('../public/locales/en/common.json')
    }
  } catch (error) {
    console.error('Failed to load translation resources:', error)
    // Fallback to empty object
    resources = { default: {} }
  }

  return {
    locale,
    namespaces: ns,
    resources: {
      [locale]: {
        common: resources.default,
      },
    },
  }
}
