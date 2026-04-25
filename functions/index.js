const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { getMessaging } = require('firebase-admin/messaging')

initializeApp()

exports.notifyNewItem = onDocumentCreated('lostItems/{id}', async (event) => {
  const item = event.data?.data()
  if (!item) return

  const db = getFirestore()
  const snapshot = await db.collection('fcmTokens').get()
  const tokens = snapshot.docs.map((d) => d.data().token).filter(Boolean)
  if (tokens.length === 0) return

  const typeLabel = item.type === 'lost' ? '분실물' : '습득물'

  const { responses } = await getMessaging().sendEachForMulticast({
    tokens,
    notification: {
      title: `새 ${typeLabel}이 등록됐어요`,
      body: `${item.title} — ${item.location}`,
    },
    webpush: {
      notification: { icon: 'https://inchang-lost-found.vercel.app/favicon.svg' },
      fcmOptions: { link: 'https://inchang-lost-found.vercel.app' },
    },
  })

  // 만료된 토큰 정리
  const expired = snapshot.docs.filter((_, i) => !responses[i].success)
  await Promise.all(expired.map((d) => d.ref.delete()))
})
