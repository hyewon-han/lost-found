const BASE_URL = 'https://inchang-lost-found.vercel.app'
const OG_IMAGE = `${BASE_URL}/og-image.png`

const KAKAO_KEY = import.meta.env.VITE_KAKAO_JS_KEY || '6c9b92080442d77c5f315b0bd2950388'

export function initKakao() {
  if (window.Kakao && !window.Kakao.isInitialized()) {
    window.Kakao.init(KAKAO_KEY)
  }
}

export function shareItem(item) {
  if (!window.Kakao?.Share) {
    console.warn('Kakao.Share not available, isInitialized:', window.Kakao?.isInitialized())
    return
  }
  const { id, type, title, category, location, date } = item
  const typeLabel = type === 'lost' ? '분실물' : '습득물'
  const itemUrl = `${BASE_URL}/?item=${id}`

  try {
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: `[${typeLabel}] ${title}`,
        description: `${category} · ${location} · ${date}`,
        imageUrl: OG_IMAGE,
        link: { mobileWebUrl: itemUrl, webUrl: itemUrl },
      },
      buttons: [
        {
          title: '자세히 보기',
          link: { mobileWebUrl: itemUrl, webUrl: itemUrl },
        },
      ],
    })
  } catch (e) {
    console.error('Kakao share error:', e)
  }
}
