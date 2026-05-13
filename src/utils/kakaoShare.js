const BASE_URL = 'https://inchang-lost-found.vercel.app'
const OG_IMAGE = `${BASE_URL}/og-image.png`

export function initKakao() {
  if (window.Kakao && !window.Kakao.isInitialized()) {
    window.Kakao.init(import.meta.env.VITE_KAKAO_JS_KEY)
  }
}

export function shareItem(item) {
  if (!window.Kakao?.Share) return
  const { id, type, title, category, location, date, image } = item
  const typeLabel = type === 'lost' ? '분실물' : '습득물'
  const itemUrl = `${BASE_URL}/?item=${id}`

  window.Kakao.Share.sendDefault({
    objectType: 'feed',
    content: {
      title: `[${typeLabel}] ${title}`,
      description: `${category} · ${location} · ${date}`,
      imageUrl: image || OG_IMAGE,
      link: { mobileWebUrl: itemUrl, webUrl: itemUrl },
    },
    buttons: [
      {
        title: '자세히 보기',
        link: { mobileWebUrl: itemUrl, webUrl: itemUrl },
      },
    ],
  })
}
