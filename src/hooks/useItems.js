import { useState, useEffect, useRef } from "react"
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, serverTimestamp, limit, Timestamp,
} from "firebase/firestore"
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage"
import { db, storage } from "../firebase"
import { resizeImage } from "../utils/resizeImage"
import { findMatches } from "../utils/geminiMatch"

export function useItems(user) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [pageSize, setPageSize] = useState(20)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [matchResults, setMatchResults] = useState(null)
  const sentinelRef = useRef(null)

  useEffect(() => {
    setLoadingMore(true)
    const q = query(collection(db, "lostItems"), orderBy("createdAt", "desc"), limit(pageSize))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
          expiresAt: docSnap.data().expiresAt?.toDate?.()?.toISOString() ?? null,
        }))
        setItems(data)
        setHasMore(snapshot.docs.length >= pageSize)
        setLoading(false)
        setLoadingMore(false)
      },
      () => { setLoading(false); setLoadingMore(false) },
    )
    return unsubscribe
  }, [pageSize])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          setPageSize((prev) => prev + 20)
        }
      },
      { threshold: 0.1 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loadingMore])

  const addItem = async (formData) => {
    const { imageFile, ...data } = formData
    let image = null
    let imagePath = null
    if (imageFile) {
      const resized = await resizeImage(imageFile)
      imagePath = `items/${Date.now()}_${resized.name}`
      const storageRef = ref(storage, imagePath)
      await uploadBytes(storageRef, resized)
      image = await getDownloadURL(storageRef)
    }
    await addDoc(collection(db, "lostItems"), {
      ...data, image, imagePath, resolved: false,
      authorEmail: user.email,
      authorName: user.displayName || user.email,
      authorPhoto: user.photoURL || null,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    })

    const newItem = { ...data, image }
    const oppositeType = data.type === "lost" ? "found" : "lost"
    const candidates = items.filter((i) => i.type === oppositeType && !i.resolved)
    if (candidates.length > 0) {
      findMatches(newItem, candidates).then((results) => {
        if (!results.length) return
        const matched = results
          .map((r) => ({ ...r, item: candidates.find((c) => c.id === r.id) }))
          .filter((r) => r.item)
        if (matched.length > 0) setMatchResults(matched)
      })
    }
  }

  const updateItem = async (formData, editItem) => {
    const { imageFile, ...data } = formData
    const updates = { ...data }
    if (imageFile) {
      const resized = await resizeImage(imageFile)
      const imagePath = `items/${Date.now()}_${resized.name}`
      const storageRef = ref(storage, imagePath)
      await uploadBytes(storageRef, resized)
      updates.image = await getDownloadURL(storageRef)
      updates.imagePath = imagePath
      if (editItem.imagePath) {
        try { await deleteObject(ref(storage, editItem.imagePath)) } catch (e) { console.error("이전 이미지 삭제 실패:", e) }
      }
    }
    await updateDoc(doc(db, "lostItems", editItem.id), updates)
    return updates
  }

  const resolveItem = async (id) => {
    await updateDoc(doc(db, "lostItems", id), { resolved: true })
  }

  const deleteItem = async (id) => {
    const item = items.find((i) => i.id === id)
    if (item?.imagePath) {
      try { await deleteObject(ref(storage, item.imagePath)) } catch (e) { console.error("이미지 삭제 실패:", e) }
    }
    await deleteDoc(doc(db, "lostItems", id))
  }

  const loadMore = () => setPageSize((prev) => prev + 20)

  return {
    items, loading, hasMore, loadingMore, sentinelRef,
    matchResults, setMatchResults,
    addItem, updateItem, resolveItem, deleteItem, loadMore,
  }
}
