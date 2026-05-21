export async function findMatches(newItem, candidates) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey || candidates.length === 0) return []

  const typeLabel = newItem.type === 'lost' ? '분실물' : '습득물'
  const oppositeLabel = newItem.type === 'lost' ? '습득물' : '분실물'

  const candidateList = candidates.slice(0, 30).map(c => ({
    id: c.id,
    title: c.title,
    category: c.category,
    location: c.location,
    description: c.description || '',
  }))

  const prompt = `학교 분실물 게시판에서 방금 등록된 ${typeLabel}과 기존 ${oppositeLabel} 목록을 비교해서 같은 물건일 가능성이 있는 항목들을 찾아주세요.

새로 등록된 ${typeLabel}:
제목: ${newItem.title}
카테고리: ${newItem.category}
위치: ${newItem.location}
설명: ${newItem.description || '없음'}

기존 ${oppositeLabel} 목록 (JSON):
${JSON.stringify(candidateList)}

위 목록 중 새 ${typeLabel}과 같은 물건일 가능성이 있는 항목을 찾아주세요.
카테고리, 물품 특징(색상/브랜드/종류), 위치 등이 일치하거나 유사한 항목만 선택하세요.
전혀 관련 없는 항목은 절대 포함하지 마세요.

아래 JSON 배열 형식으로만 답하세요. 매칭되는 항목이 없으면 빈 배열 []을 반환하세요:
[{"id":"항목id","reason":"매칭 이유를 한국어로 한 문장"}]`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    )
    if (!res.ok) return []
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) return []
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    const parsed = JSON.parse(match ? match[1] : text)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
