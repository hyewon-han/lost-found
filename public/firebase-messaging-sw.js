importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: "AIzaSyC0Z-xqSdVQ4xfzFniawaITAKWGKgogRJs",
  authDomain: "lost-found-f6f44.firebaseapp.com",
  projectId: "lost-found-f6f44",
  storageBucket: "lost-found-f6f44.firebasestorage.app",
  messagingSenderId: "672062448940",
  appId: "1:672062448940:web:7ea4bad373067798dff889",
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification ?? {}
  self.registration.showNotification(title ?? '분실물 알림', {
    body: body ?? '',
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    data: payload.data,
  })
})

self.addEventListener('push', (e) => {
  let title = '분실물 알림'
  let body = ''
  try {
    const data = e.data?.json()
    title = data?.notification?.title ?? title
    body = data?.notification?.body ?? ''
  } catch {
    body = e.data?.text() ?? ''
  }
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
    })
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = e.notification.data?.FCM_MSG?.fcmOptions?.link
    || e.notification.data?.link
    || '/'
  e.waitUntil(clients.openWindow(url))
})
