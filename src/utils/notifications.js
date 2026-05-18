import { getToken, onMessage, getMessaging, isSupported } from 'firebase/messaging'
import { doc, setDoc } from 'firebase/firestore'
import { app, db } from '../firebase'

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY

async function getMessagingInstance() {
  if (!(await isSupported())) return null
  return getMessaging(app)
}

export async function registerFcmToken(userId, email) {
  try {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return null
    const messaging = await getMessagingInstance()
    if (!messaging) return null

    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return null

    await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const swReg = await navigator.serviceWorker.ready
    const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: swReg })
    if (!token) return null

    await setDoc(doc(db, 'fcmTokens', userId), { token, email: email ?? null, updatedAt: new Date().toISOString() })
    return token
  } catch (e) {
    console.warn('FCM 토큰 등록 실패:', e)
    return null
  }
}

export async function onForegroundMessage(callback) {
  const messaging = await getMessagingInstance()
  if (!messaging) return () => {}
  return onMessage(messaging, (payload) => {
    const { title, body } = payload.notification ?? {}
    callback({ title, body })
  })
}
