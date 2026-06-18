import { useState, useEffect } from "react"

export function usePWA() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [showIosInstall, setShowIosInstall] = useState(false)
  const [installed, setInstalled] = useState(() => localStorage.getItem("pwa-installed") === "1")
  const [showUpdateBanner, setShowUpdateBanner] = useState(false)

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
      setInstalled(false)
      localStorage.removeItem("pwa-installed")
    }
    window.addEventListener("beforeinstallprompt", handler)
    return () => window.removeEventListener("beforeinstallprompt", handler)
  }, [])

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker.ready.then((registration) => {
      const tryShow = () => {
        if (!sessionStorage.getItem("update-dismissed")) setShowUpdateBanner(true)
      }
      if (registration.waiting) { tryShow(); return }
      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing
        if (!newWorker) return
        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            sessionStorage.removeItem("update-dismissed")
            setShowUpdateBanner(true)
          }
        })
      })
    })
  }, [])

  const promptInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt()
      const { outcome } = await installPrompt.userChoice
      if (outcome === "accepted") {
        setInstallPrompt(null)
        setInstalled(true)
        localStorage.setItem("pwa-installed", "1")
      }
    } else if (isIOS) {
      setShowIosInstall(true)
    }
  }

  const applyUpdate = async () => {
    const reg = await navigator.serviceWorker.getRegistration()
    if (reg?.waiting) {
      reg.waiting.postMessage({ type: "SKIP_WAITING" })
      navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true })
    } else {
      window.location.reload()
    }
  }

  const dismissUpdate = () => {
    sessionStorage.setItem("update-dismissed", "1")
    setShowUpdateBanner(false)
  }

  return {
    installPrompt, showIosInstall, setShowIosInstall,
    installed, isIOS, isStandalone,
    showUpdateBanner, promptInstall, applyUpdate, dismissUpdate,
  }
}
