const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { beforeUserSignedIn } = require('firebase-functions/v2/identity')
const { onSchedule } = require('firebase-functions/v2/scheduler')
const { defineSecret } = require('firebase-functions/params')
const { initializeApp } = require('firebase-admin/app')
const { getFirestore, Timestamp } = require('firebase-admin/firestore')
const { getMessaging } = require('firebase-admin/messaging')

initializeApp()

exports.beforeSignIn = beforeUserSignedIn((event) => {
  const email = event.data.email
  if (!email || !email.endsWith('@inchang.hs.kr')) {
    throw new HttpsError('permission-denied', '인창고등학교 계정만 로그인할 수 있습니다.')
  }
})

const geminiApiKey = defineSecret('GEMINI_API_KEY')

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

exports.notifyMatchingUsers = onDocumentCreated(
  { document: 'lostItems/{id}', secrets: [geminiApiKey] },
  async (event) => {
    const newItem = event.data?.data()
    if (!newItem || !newItem.authorEmail) return

    const db = getFirestore()
    const oppositeType = newItem.type === 'lost' ? 'found' : 'lost'
    const newTypeLabel = newItem.type === 'lost' ? '분실물' : '습득물'
    const oppositeLabel = oppositeType === 'lost' ? '분실물' : '습득물'

    // 반대 타입 미해결 게시글 조회
    const snapshot = await db.collection('lostItems')
      .where('type', '==', oppositeType)
      .get()

    const candidates = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(d => !d.resolved)
      .slice(0, 30)

    if (candidates.length === 0) return

    const candidateList = candidates.map(c => ({
      id: c.id,
      title: c.title,
      category: c.category,
      location: c.location,
      description: c.description || '',
    }))

    const prompt = `학교 분실물 게시판에서 방금 등록된 ${newTypeLabel}과 기존 ${oppositeLabel} 목록을 비교해서 같은 물건일 가능성이 있는 항목들을 찾아주세요.

새로 등록된 ${newTypeLabel}:
제목: ${newItem.title}
카테고리: ${newItem.category}
위치: ${newItem.location}
설명: ${newItem.description || '없음'}

기존 ${oppositeLabel} 목록 (JSON):
${JSON.stringify(candidateList)}

위 목록 중 새 ${newTypeLabel}과 같은 물건일 가능성이 있는 항목만 선택하세요.
카테고리, 물품 특징(색상/브랜드/종류), 위치 등이 일치하거나 유사한 항목만 포함하세요.
전혀 관련 없는 항목은 절대 포함하지 마세요.

아래 JSON 배열 형식으로만 답하세요. 매칭 항목이 없으면 빈 배열 []을 반환하세요:
[{"id":"항목id","reason":"매칭 이유를 한국어로 한 문장"}]`

    let matches
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey.value()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      )
      if (!res.ok) return
      const data = await res.json()
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text
      if (!text) return
      const m = text.match(/```(?:json)?\s*([\s\S]*?)```/)
      matches = JSON.parse(m ? m[1] : text)
      if (!Array.isArray(matches) || matches.length === 0) return
    } catch {
      return
    }

    const messaging = getMessaging()
    const newItemUrl = `https://inchang-lost-found.vercel.app/?item=${event.params.id}`

    for (const match of matches) {
      const candidate = candidates.find(c => c.id === match.id)
      if (!candidate || !candidate.authorEmail) continue
      if (candidate.authorEmail === newItem.authorEmail) continue

      // 이메일로 FCM 토큰 조회
      const tokenSnap = await db.collection('fcmTokens')
        .where('email', '==', candidate.authorEmail)
        .limit(1)
        .get()
      if (tokenSnap.empty) continue

      const tokenDoc = tokenSnap.docs[0]
      const token = tokenDoc.data().token
      if (!token) continue

      try {
        await messaging.send({
          token,
          notification: {
            title: `내 ${oppositeLabel}과 관련있는 ${newTypeLabel}이 등록됐어요`,
            body: `${newItem.title} — ${match.reason}`,
          },
          webpush: {
            notification: { icon: 'https://inchang-lost-found.vercel.app/favicon.svg' },
            fcmOptions: { link: newItemUrl },
          },
        })
      } catch (e) {
        if (e.code === 'messaging/registration-token-not-registered') {
          await tokenDoc.ref.delete()
        }
      }
    }
  }
)

const CATEGORIES = ['전자기기', '가방/지갑', '의류', '문구류', '스포츠용품', '기타']

async function callGemini(apiKey, body) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  )
  if (!res.ok) throw new HttpsError('internal', `Gemini API 오류 (${res.status})`)
  const data = await res.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new HttpsError('internal', 'Gemini 응답이 비어있습니다.')
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  return JSON.parse(match ? match[1] : text)
}

exports.analyzeImage = onCall(
  { secrets: [geminiApiKey] },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', '로그인이 필요합니다.')
    const { mimeType, base64 } = request.data
    const prompt = `이 이미지는 학교 분실물 게시판에 등록할 물건 사진입니다.
이미지를 분석해서 아래 JSON 형식으로만 답하세요. 다른 설명은 절대 하지 마세요.

{"title":"물품명(15자이내)","category":"${CATEGORIES.join('|')} 중하나","description":"색상 브랜드 특징 2-3문장 한국어"}`
    const result = await callGemini(geminiApiKey.value(), {
      contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }] }],
      generationConfig: { responseMimeType: 'application/json' },
    })
    if (!CATEGORIES.includes(result.category)) result.category = '기타'
    return result
  }
)

exports.autoExpireItems = onSchedule(
  { schedule: 'every 24 hours', timeZone: 'Asia/Seoul' },
  async () => {
    const db = getFirestore()
    const now = new Date()
    const thirtyDaysAgo = Timestamp.fromDate(new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000))

    // expiresAt이 있는 항목 중 만료된 것
    const expiredSnap = await db.collection('lostItems')
      .where('resolved', '==', false)
      .where('expiresAt', '<=', Timestamp.fromDate(now))
      .get()

    // expiresAt 없는 구형 항목 중 30일 이상 된 것
    const oldSnap = await db.collection('lostItems')
      .where('resolved', '==', false)
      .where('createdAt', '<=', thirtyDaysAgo)
      .get()
    const oldDocs = oldSnap.docs.filter((d) => !d.data().expiresAt)

    const allDocs = [...expiredSnap.docs, ...oldDocs]
    if (allDocs.length === 0) return

    const batch = db.batch()
    allDocs.forEach((doc) => batch.update(doc.ref, { resolved: true, autoExpired: true }))
    await batch.commit()
  }
)

exports.findMatches = onCall(
  { secrets: [geminiApiKey] },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', '로그인이 필요합니다.')
    const { newItem, candidates } = request.data
    if (!candidates?.length) return []
    const typeLabel = newItem.type === 'lost' ? '분실물' : '습득물'
    const oppositeLabel = newItem.type === 'lost' ? '습득물' : '분실물'
    const candidateList = candidates.slice(0, 30).map(c => ({
      id: c.id, title: c.title, category: c.category, location: c.location, description: c.description || '',
    }))
    const prompt = `학교 분실물 게시판에서 방금 등록된 ${typeLabel}과 기존 ${oppositeLabel} 목록을 비교해서 같은 물건일 가능성이 있는 항목들을 찾아주세요.

새로 등록된 ${typeLabel}:
제목: ${newItem.title}
카테고리: ${newItem.category}
위치: ${newItem.location}
설명: ${newItem.description || '없음'}

기존 ${oppositeLabel} 목록 (JSON):
${JSON.stringify(candidateList)}

카테고리, 물품 특징(색상/브랜드/종류), 위치 등이 일치하거나 유사한 항목만 선택하세요.
전혀 관련 없는 항목은 절대 포함하지 마세요.

아래 JSON 배열 형식으로만 답하세요. 매칭 항목이 없으면 빈 배열 []을 반환하세요:
[{"id":"항목id","reason":"매칭 이유를 한국어로 한 문장"}]`
    try {
      const parsed = await callGemini(geminiApiKey.value(), {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      })
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
)
