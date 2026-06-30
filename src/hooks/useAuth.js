import { useState, useEffect } from "react"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { auth } from "../firebase"

const SESSION_DURATION = 8 * 60 * 60 * 1000
const LOGIN_TIME_KEY = "loginTime"

export function useAuth() {
  const [user, setUser] = useState(undefined)
  const [authError, setAuthError] = useState("")

  useEffect(() => {
    let logoutTimer = null

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (logoutTimer) clearTimeout(logoutTimer)

      if (u && !u.email.endsWith("@inchang.hs.kr")) {
        signOut(auth)
        setUser(null)
        setAuthError("인창고등학교 계정(@inchang.hs.kr)으로만 로그인할 수 있습니다.")
        return
      }

      if (u) {
        let loginTime = Number(localStorage.getItem(LOGIN_TIME_KEY))
        if (!loginTime) {
          loginTime = Date.now()
          localStorage.setItem(LOGIN_TIME_KEY, String(loginTime))
        }
        const remaining = SESSION_DURATION - (Date.now() - loginTime)
        if (remaining <= 0) {
          localStorage.removeItem(LOGIN_TIME_KEY)
          signOut(auth)
          return
        }
        setUser(u)
        logoutTimer = setTimeout(() => {
          localStorage.removeItem(LOGIN_TIME_KEY)
          signOut(auth)
        }, remaining)
      } else {
        localStorage.removeItem(LOGIN_TIME_KEY)
        setUser(null)
      }
    })

    return () => {
      unsubscribe()
      if (logoutTimer) clearTimeout(logoutTimer)
    }
  }, [])

  const logout = () => {
    localStorage.removeItem(LOGIN_TIME_KEY)
    signOut(auth)
  }

  return { user, authError, setAuthError, logout }
}
