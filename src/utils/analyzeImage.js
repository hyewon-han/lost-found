import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase'

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export async function analyzeItemImage(file) {
  const base64 = await fileToBase64(file)
  const mimeType = file.type || 'image/jpeg'
  const analyze = httpsCallable(functions, 'analyzeImage')
  const result = await analyze({ mimeType, base64 })
  return result.data
}
