const CATEGORIES = ['전자기기', '가방/지갑', '의류', '문구류', '스포츠용품', '기타']

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function extractJson(text) {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  return JSON.parse(match ? match[1] : text)
}

async function callGemini(apiKey, mimeType, base64, retries = 2) {
  const prompt = `이 이미지는 학교 분실물 게시판에 등록할 물건 사진입니다.
이미지를 분석해서 아래 JSON 형식으로만 답하세요. 다른 설명은 절대 하지 마세요.

{"title":"물품명(15자이내)","category":"${CATEGORIES.join('|')} 중하나","description":"색상 브랜드 특징 2-3문장 한국어"}`

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: prompt },
          { inlineData: { mimeType, data: base64 } },
        ]}],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  )

  if (res.status === 503 && retries > 0) {
    await new Promise(r => setTimeout(r, 2000))
    return callGemini(apiKey, mimeType, base64, retries - 1)
  }

  if (!res.ok) {
    const errBody = await res.text()
    console.error('Gemini API 오류:', res.status, errBody)
    throw new Error(`Gemini API 오류 (${res.status})`)
  }

  return res.json()
}

export async function analyzeItemImage(file) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) throw new Error('VITE_GEMINI_API_KEY가 설정되지 않았습니다.')

  const base64 = await fileToBase64(file)
  const mimeType = file.type || 'image/jpeg'

  const data = await callGemini(apiKey, mimeType, base64)

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini 응답이 비어있습니다.')

  const result = extractJson(text)
  if (!CATEGORIES.includes(result.category)) result.category = '기타'

  return result
}
