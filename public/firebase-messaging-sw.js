importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js')

let messaging = null

self.addEventListener('message', (e) => {
  if (e.data?.type === 'FIREBASE_CONFIG' && !messaging) {
    firebase.initializeApp(e.data.config)
    messaging = firebase.messaging()

    messaging.onBackgroundMessage((payload) => {
      const { title, body } = payload.notification ?? {}
      self.registration.showNotification(title ?? '분실물 알림', {
        body: body ?? '',
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        data: payload.data,
      })
    })
  }
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(clients.openWindow('/'))
})
