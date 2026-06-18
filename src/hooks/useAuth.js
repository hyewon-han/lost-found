import { useState, useEffect } from "react"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { auth } from "../firebase"

export function useAuth() {
  const [user, setUser] = useState(undefined)
  const [authError, setAuthError] = useState("")

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      if (u && !u.email.endsWith("@inchang.hs.kr")) {
        signOut(auth)
        setUser(null)
        setAuthError("인창고등학교 계정(@inchang.hs.kr)으로만 로그인할 수 있습니다.")
      } else {
        setUser(u ?? null)
      }
    })
  }, [])

  const logout = () => signOut(auth)

  return { user, authError, setAuthError, logout }
}
