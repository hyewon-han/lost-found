export const CATEGORIES = [
  "전자기기",
  "가방/지갑",
  "의류",
  "문구류",
  "스포츠용품",
  "기타",
]

export const ADMINS = (import.meta.env.VITE_ADMIN_EMAILS ?? "").split(",").filter(Boolean)
