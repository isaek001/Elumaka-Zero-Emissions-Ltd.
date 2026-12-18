import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../data'
import { seedSettings } from '../data/seed'

const SettingsContext = createContext(null)

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(seedSettings)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const loaded = await api.catalog.getSettings()
      setSettings({ ...seedSettings, ...(loaded ?? {}) })
    } catch {
      setSettings(seedSettings)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(
    () => ({
      settings,
      loading,
      refresh,
      setSettings,
      companyName: settings.company_name ?? seedSettings.company_name,
    }),
    [settings, loading, refresh],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used inside SettingsProvider')
  return context
}
