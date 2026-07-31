import { useState, useEffect, useMemo, useRef } from "react"
import {
  collection, addDoc, updateDoc, deleteDoc, doc, getDocs,
  onSnapshot, query, orderBy, serverTimestamp, limit, startAfter, Timestamp,
} from "firebase/firestore"
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage"
import { db, storage } from "../firebase"
import { resizeImage } from "../utils/resizeImage"

const PAGE_SIZE = 20

const mapDoc = (docSnap) => ({
  id: docSnap.id,
  ...docSnap.data(),
  createdAt: docSnap.data().createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
  expiresAt: docSnap.data().expiresAt?.toDate?.()?.toISOString() ?? null,
})

export function useItems(user) {
  // 최신 페이지는 실시간 구독, 그 이전 페이지는 커서 기반으로 정적 로드
  const [liveItems, setLiveItems] = useState([])
  const [olderItems, setOlderItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [matchResults, setMatchResults] = useState(null)
  const sentinelRef = useRef(null)

  const liveLastDocRef = useRef(null)   // 실시간 페이지의 마지막 문서 (첫 커서)
  const olderLastDocRef = useRef(null)  // 정적으로 불러온 마지막 문서 (다음 커서)
  const pendingMatchIdRef = useRef(null) // 방금 등록한 문서 id (서버 매칭 결과 대기)
  const allItemsRef = useRef([])

  // 최신 페이지 실시간 구독 (limit 고정 → 스크롤마다 재구독하지 않음)
  useEffect(() => {
    const q = query(collection(db, "lostItems"), orderBy("createdAt", "desc"), limit(PAGE_SIZE))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setLiveItems(snapshot.docs.map(mapDoc))
        liveLastDocRef.current = snapshot.docs[snapshot.docs.length - 1] ?? null
        if (olderLastDocRef.current === null) {
          setHasMore(snapshot.docs.length >= PAGE_SIZE)
        }
        setLoading(false)

        // 서버가 새 문서에 기록한 매칭 결과를 감지해 모달 표시
        const pendingId = pendingMatchIdRef.current
        if (pendingId) {
          const created = snapshot.docs.find((d) => d.id === pendingId)
          const matches = created?.data().matches
          if (matches?.length) {
            const pool = allItemsRef.current
            const matched = matches
              .map((r) => ({ ...r, item: pool.find((c) => c.id === r.id) }))
              .filter((r) => r.item)
            if (matched.length) setMatchResults(matched)
            pendingMatchIdRef.current = null
          }
        }
      },
      () => setLoading(false),
    )
    return unsubscribe
  }, [])

  // 실시간 + 정적 페이지 병합 (id 기준 중복 제거, 최신순 유지)
  const items = useMemo(() => {
    const seen = new Set()
    const merged = []
    for (const it of [...liveItems, ...olderItems]) {
      if (seen.has(it.id)) continue
      seen.add(it.id)
      merged.push(it)
    }
    return merged
  }, [liveItems, olderItems])

  useEffect(() => {
    allItemsRef.current = items
  }, [items])

  const loadMore = async () => {
    if (loadingMore || !hasMore) return
    const cursor = olderLastDocRef.current ?? liveLastDocRef.current
    if (!cursor) return
    setLoadingMore(true)
    try {
      const q = query(
        collection(db, "lostItems"),
        orderBy("createdAt", "desc"),
        startAfter(cursor),
        limit(PAGE_SIZE),
      )
      const snap = await getDocs(q)
      if (snap.docs.length > 0) {
        olderLastDocRef.current = snap.docs[snap.docs.length - 1]
        setOlderItems((prev) => [...prev, ...snap.docs.map(mapDoc)])
      }
      setHasMore(snap.docs.length >= PAGE_SIZE)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) loadMore()
      },
      { threshold: 0.1 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    const docRef = await addDoc(collection(db, "lostItems"), {
      ...data, image, imagePath, resolved: false,
      authorEmail: user.email,
      authorName: user.displayName || user.email,
      authorPhoto: user.photoURL || null,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    })
    // 매칭은 서버(notifyMatchingUsers)에서 처리하고 결과를 문서에 기록 → 실시간 구독으로 수신
    pendingMatchIdRef.current = docRef.id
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
    // 해결 처리 시 더 이상 필요 없는 이미지를 정리해 스토리지 누적을 방지
    const item = allItemsRef.current.find((i) => i.id === id)
    const updates = { resolved: true }
    if (item?.imagePath) {
      try { await deleteObject(ref(storage, item.imagePath)) } catch (e) { console.error("이미지 삭제 실패:", e) }
      updates.image = null
      updates.imagePath = null
    }
    await updateDoc(doc(db, "lostItems", id), updates)
  }

  const deleteItem = async (id) => {
    const item = allItemsRef.current.find((i) => i.id === id)
    if (item?.imagePath) {
      try { await deleteObject(ref(storage, item.imagePath)) } catch (e) { console.error("이미지 삭제 실패:", e) }
    }
    await deleteDoc(doc(db, "lostItems", id))
  }

  return {
    items, loading, hasMore, loadingMore, sentinelRef,
    matchResults, setMatchResults,
    addItem, updateItem, resolveItem, deleteItem, loadMore,
  }
}
