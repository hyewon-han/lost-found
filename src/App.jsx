import { useState, useEffect, useMemo } from "react"
import { CATEGORIES, ADMINS } from "./constants"
import { useAuth } from "./hooks/useAuth"
import { useItems } from "./hooks/useItems"
import { usePWA } from "./hooks/usePWA"
import { useFilters } from "./hooks/useFilters"
import LoginScreen from "./components/LoginScreen"
import Header from "./components/Header"
import StatsBar from "./components/StatsBar"
import FilterBar from "./components/FilterBar"
import ItemList from "./components/ItemList"
import RegisterModal from "./components/RegisterModal"
import DetailModal from "./components/DetailModal"
import FloorPlanModal from "./components/FloorPlanModal"
import MatchModal from "./components/MatchModal"
import WhatsNewModal from "./components/WhatsNewModal"
import { registerFcmToken, onForegroundMessage } from "./utils/notifications"
import { initKakao } from "./utils/kakaoShare"
import { Toaster, toast } from "sonner"
import "./App.css"

const WHATS_NEW_KEY = "lf_whatsnew_v1_2"

export default function App() {
  const { user, authError, setAuthError, logout } = useAuth()
  const {
    items,
    loading,
    hasMore,
    loadingMore,
    sentinelRef,
    matchResults,
    setMatchResults,
    addItem,
    updateItem,
    resolveItem,
    deleteItem,
    loadMore,
  } = useItems(user)
  const {
    showIosInstall,
    setShowIosInstall,
    installed,
    isIOS,
    isStandalone,
    showUpdateBanner,
    promptInstall,
    applyUpdate,
    dismissUpdate,
  } = usePWA()
  const {
    typeFilter,
    setTypeFilter,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    filteredItems,
  } = useFilters(items, {
    user,
    hasMore,
    loadingMore,
    loading,
    onLoadMore: loadMore,
  })

  const [showRegister, setShowRegister] = useState(false)
  const [showFloorPlan, setShowFloorPlan] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [editItem, setEditItem] = useState(null)
  const [showTopBtn, setShowTopBtn] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("dark") === "1")
  const [showWhatsNew, setShowWhatsNew] = useState(() => localStorage.getItem(WHATS_NEW_KEY) !== "1")

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode)
    localStorage.setItem("dark", darkMode ? "1" : "0")
  }, [darkMode])

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 100)
    window.addEventListener("scroll", onScroll)
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    initKakao()
  }, [])

  useEffect(() => {
    if (user) setShowLogin(false)
  }, [user])

  useEffect(() => {
    if (items.length === 0) return
    const params = new URLSearchParams(window.location.search)
    const itemId = params.get("item")
    if (!itemId) return
    const found = items.find((i) => i.id === itemId)
    if (found) {
      setSelectedItem(found)
      window.history.replaceState({}, "", "/")
    }
  }, [items])

  useEffect(() => {
    if (selectedItem) window.history.pushState({ modal: "detail" }, "")
  }, [selectedItem?.id])

  useEffect(() => {
    const handler = () => setSelectedItem(null)
    window.addEventListener("popstate", handler)
    return () => window.removeEventListener("popstate", handler)
  }, [])

  useEffect(() => {
    const isModalOpen = showRegister || !!selectedItem || !!editItem || showFloorPlan
    document.body.style.overflow = isModalOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [showRegister, selectedItem, editItem, showFloorPlan])

  useEffect(() => {
    if (!user) return
    registerFcmToken(user.uid, user.email)
    let unsubscribe
    onForegroundMessage(({ title, body }) => {
      if (Notification.permission === "granted") {
        new Notification(title ?? "분실물 알림", { body, icon: "/favicon.svg" })
      }
    }).then((unsub) => {
      unsubscribe = unsub
    })
    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [user])

  const handleAddItem = async (formData) => {
    try {
      await addItem(formData)
      setShowRegister(false)
      toast.success("게시글이 등록되었습니다.")
    } catch {
      toast.error("등록 중 오류가 발생했습니다. 다시 시도해주세요.")
    }
  }

  const handleUpdateItem = async (formData) => {
    try {
      const updates = await updateItem(formData, editItem)
      setSelectedItem((prev) => (prev ? { ...prev, ...updates } : null))
      setEditItem(null)
      toast.success("게시글이 수정되었습니다.")
    } catch {
      toast.error("수정 중 오류가 발생했습니다. 다시 시도해주세요.")
    }
  }

  const handleResolveItem = async (id) => {
    try {
      await resolveItem(id)
      setSelectedItem((prev) => (prev ? { ...prev, resolved: true } : null))
    } catch {
      toast.error("처리 중 오류가 발생했습니다. 다시 시도해주세요.")
    }
  }

  const handleDeleteItem = async (id) => {
    try {
      await deleteItem(id)
      closeDetail()
      toast.error("게시글이 삭제되었습니다.")
    } catch {
      toast.error("삭제 중 오류가 발생했습니다. 다시 시도해주세요.")
    }
  }

  const closeDetail = () => {
    if (window.history.state?.modal === "detail") {
      window.history.back()
    } else {
      setSelectedItem(null)
    }
  }

  const requireAuth = (fn) => () => (user ? fn() : setShowLogin(true))

  const stats = useMemo(
    () => ({
      total: items.length,
      lost: items.filter((i) => i.type === "lost" && !i.resolved).length,
      found: items.filter((i) => i.type === "found" && !i.resolved).length,
      resolved: items.filter((i) => i.resolved).length,
    }),
    [items]
  )

  if (user === undefined) {
    return (
      <div className="loading-state loading-state-fullpage">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="app">
      <Header
        onRegister={requireAuth(() => setShowRegister(true))}
        onFloorPlan={() => setShowFloorPlan(true)}
        user={user}
        onLogin={() => setShowLogin(true)}
        onLogout={() => {
          logout()
          if (typeFilter === "mine") setTypeFilter("all")
        }}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((v) => !v)}
      />

      {showUpdateBanner && (
        <div className="update-banner">
          <span className="update-banner-text">🎉 새 버전이 준비됐어요!</span>
          <button className="update-banner-btn" onClick={applyUpdate}>
            지금 업데이트
          </button>
          <button className="update-banner-close" onClick={dismissUpdate} aria-label="닫기">
            ✕
          </button>
        </div>
      )}

      <main className="main">
        <StatsBar stats={stats} />
        <FilterBar
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          search={search}
          setSearch={setSearch}
          user={user}
          categories={CATEGORIES}
        />
        <ItemList
          loading={loading}
          filteredItems={filteredItems}
          hasMore={hasMore}
          loadingMore={loadingMore}
          sentinelRef={sentinelRef}
          items={items}
          onClickItem={setSelectedItem}
          onRegister={requireAuth(() => setShowRegister(true))}
        />
      </main>

      {showFloorPlan && (
        <FloorPlanModal
          onClose={() => setShowFloorPlan(false)}
          items={items}
          onSelectItem={setSelectedItem}
        />
      )}

      {showRegister && (
        <RegisterModal
          categories={CATEGORIES}
          onClose={() => setShowRegister(false)}
          onSubmit={handleAddItem}
        />
      )}

      {editItem && (
        <RegisterModal
          categories={CATEGORIES}
          onClose={() => setEditItem(null)}
          onSubmit={handleUpdateItem}
          initialData={editItem}
        />
      )}

      {selectedItem && (
        <DetailModal
          item={selectedItem}
          onClose={closeDetail}
          onResolve={handleResolveItem}
          onDelete={handleDeleteItem}
          onEdit={(item) => {
            setEditItem(item)
            closeDetail()
          }}
          currentUserEmail={user?.email ?? null}
          currentUserName={user?.displayName || user?.email || null}
          currentUserPhoto={user?.photoURL ?? null}
          isAdmin={user ? ADMINS.includes(user.email) : false}
          onLoginRequest={() => setShowLogin(true)}
        />
      )}

      {matchResults && (
        <MatchModal
          matches={matchResults}
          onSelectItem={setSelectedItem}
          onClose={() => setMatchResults(null)}
        />
      )}

      {showWhatsNew && (
        <WhatsNewModal
          onClose={(dontShowAgain) => {
            setShowWhatsNew(false)
            if (dontShowAgain) localStorage.setItem(WHATS_NEW_KEY, "1")
          }}
        />
      )}

      {showLogin && (
        <div
          className="modal-overlay modal-overlay-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowLogin(false)
          }}
        >
          <div
            style={{ width: "100%", display: "flex", justifyContent: "center" }}
            onClick={(e) => e.stopPropagation()}
          >
            <LoginScreen
              onError={setAuthError}
              errorMessage={authError}
              onClose={() => setShowLogin(false)}
            />
          </div>
        </div>
      )}

      {showTopBtn && (
        <button
          className="btn-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="맨 위로"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="3,12 9,6 15,12" />
          </svg>
        </button>
      )}

      <Toaster
        position="bottom-center"
        richColors
        theme={darkMode ? "dark" : "light"}
        toastOptions={{ style: { fontFamily: "inherit" } }}
      />

      {showIosInstall && (
        <div
          className="modal-overlay modal-overlay-center"
          onClick={() => setShowIosInstall(false)}
        >
          <div className="ios-install-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowIosInstall(false)}>
              ✕
            </button>
            <div className="ios-install-icon">📲</div>
            <h3 className="ios-install-title">홈 화면에 추가하기</h3>
            <ol className="ios-install-steps">
              <li>
                Safari 하단의 <strong>공유 버튼</strong> (□↑) 을 탭하세요
              </li>
              <li>
                스크롤을 내려 <strong>"홈 화면에 추가"</strong> 를 선택하세요
              </li>
              <li>
                <strong>"추가"</strong> 버튼을 탭하면 설치 완료!
              </li>
            </ol>
          </div>
        </div>
      )}

      <footer className="footer">
        {!isStandalone && !installed && (
          <div className="footer-install-wrap">
            <button className="footer-install-btn" onClick={promptInstall}>
              📲 {isIOS ? "홈 화면에 추가" : "앱 설치"}
            </button>
          </div>
        )}
        <div>
          <span className="footer-name">lost-found v1.2</span>
          <span className="footer-divider"> · </span>
          <a className="footer-email" href="mailto:hw1635@inchang.hs.kr">
            hw1635@inchang.hs.kr
          </a>
        </div>
        <div>
          <span className="footer-copy">Copyright ⓒ hyewon_han All Rights Reserved</span>
        </div>
      </footer>
    </div>
  )
}
