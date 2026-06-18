import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase'

export async function findMatches(newItem, candidates) {
  if (!candidates?.length) return []
  const match = httpsCallable(functions, 'findMatches')
  const result = await match({ newItem, candidates })
  return result.data
}
