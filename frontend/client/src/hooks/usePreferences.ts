import { useEffect, useState } from "react"
import type { Language } from "../i18n/dictionary"

function savedValue(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

export function usePreferences() {
  const [lang, setLang] = useState<Language>(() => savedValue("lamset-language") === "en" ? "en" : "ar")
  const [dark, setDark] = useState(() => {
    const saved = savedValue("lamset-dark")
    if (saved !== null) return saved === "true"
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  })

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.dataset.theme = dark ? "dark" : "light"
    try {
      localStorage.setItem("lamset-language", lang)
      localStorage.setItem("lamset-dark", String(dark))
    } catch {
      // Preferences remain available for the current session.
    }
  }, [lang, dark])

  return { lang, setLang, dark, setDark }
}
