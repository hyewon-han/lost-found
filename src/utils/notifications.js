import { getToken, onMessage } from 'firebase/messaging'
import { doc, setDoc } from 'firebase/firestore'
import { messaging, db } from '../firebase'

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY

export async function registerFcmToken(userId) {
  try {
    if (!messaging) return null
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return null

    const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js')

    // SW에 Firebase config 전달
    const config = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }
    swReg.active?.postMessage({ type: 'FIREBASE_CONFIG', config })

    const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: swReg })
    if (!token) return null

    await setDoc(doc(db, 'fcmTokens', userId), { token, updatedAt: new Date().toISOString() })
    return token
  } catch (e) {
    console.warn('FCM 토큰 등록 실패:', e)
    return null
  }
}

export function onForegroundMessage(callback) {
  if (!messaging) return () => {}
  return onMessage(messaging, (payload) => {
    const { title, body } = payload.notification ?? {}
    callback({ title, body })
  })
}
