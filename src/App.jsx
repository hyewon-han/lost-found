import { useState, useEffect, useRef } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import LoginScreen from "./components/LoginScreen";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { db, storage } from "./firebase";
import Header from "./components/Header";
import ItemCard from "./components/ItemCard";
import RegisterModal from "./components/RegisterModal";
import DetailModal from "./components/DetailModal";
import FloorPlanModal from "./components/FloorPlanModal";
import { resizeImage } from "./utils/resizeImage";
import { registerFcmToken, onForegroundMessage } from "./utils/notifications";
import { initKakao } from "./utils/kakaoShare";
import { findMatches } from "./utils/geminiMatch";
import MatchModal from "./components/MatchModal";
import { Toaster, toast } from "sonner";
import "./App.css";

const ADMINS = ["hw1635@inchang.hs.kr"];

export const CATEGORIES = [
  "전자기기",
  "가방/지갑",
  "의류",
  "문구류",
  "스포츠용품",
  "기타",
];

export default function App() {
  const [user, setUser] = useState(undefined);
  const [authError, setAuthError] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [showFloorPlan, setShowFloorPlan] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("dark") === "1",
  );
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showIosInstall, setShowIosInstall] = useState(false);
  const [installed, setInstalled] = useState(() => localStorage.getItem("pwa-installed") === "1");
  const [matchResults, setMatchResults] = useState(null);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef(null);
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("dark", darkMode ? "1" : "0");
  }, [darkMode]);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 100);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      setInstalled(false);
      localStorage.removeItem("pwa-installed");
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    initKakao();
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then((registration) => {
      const tryShow = () => {
        if (!sessionStorage.getItem('update-dismissed')) {
          setShowUpdateBanner(true);
        }
      };
      if (registration.waiting) {
        tryShow();
        return;
      }
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            sessionStorage.removeItem('update-dismissed');
            setShowUpdateBanner(true);
          }
        });
      });
    });
  }, []);

  // 딥링크: ?item=ID 로 접속 시 해당 게시글 바로 오픈
  useEffect(() => {
    if (items.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const itemId = params.get("item");
    if (!itemId) return;
    const found = items.find((i) => i.id === itemId);
    if (found) {
      setSelectedItem(found);
      window.history.replaceState({}, "", "/");
    }
  }, [items]);

  useEffect(() => {
    if (selectedItem) {
      window.history.pushState({ modal: 'detail' }, '');
    }
  }, [selectedItem?.id]);

  useEffect(() => {
    const handler = () => setSelectedItem(null);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  useEffect(() => {
    const isModalOpen =
      showRegister || !!selectedItem || !!editItem || showFloorPlan;
    document.body.style.overflow = isModalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showRegister, selectedItem, editItem, showFloorPlan]);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      if (u && !u.email.endsWith("@inchang.hs.kr")) {
        signOut(auth);
        setUser(null);
        setAuthError(
          "인창고등학교 계정(@inchang.hs.kr)으로만 로그인할 수 있습니다.",
        );
      } else {
        setUser(u ?? null);
        if (u) setShowLogin(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    registerFcmToken(user.uid, user.email);
    let unsubscribe;
    onForegroundMessage(({ title, body }) => {
      if (Notification.permission === "granted") {
        new Notification(title ?? "분실물 알림", {
          body,
          icon: "/favicon.svg",
        });
      }
    }).then((unsub) => {
      unsubscribe = unsub;
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [user]);

  useEffect(() => {
    setLoadingMore(true);
    const q = query(collection(db, "lostItems"), orderBy("createdAt", "desc"), limit(pageSize));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
          createdAt:
            docSnap.data().createdAt?.toDate?.()?.toISOString() ??
            new Date().toISOString(),
        }));
        setItems(data);
        setHasMore(snapshot.docs.length >= pageSize);
        setLoading(false);
        setLoadingMore(false);
      },
      () => { setLoading(false); setLoadingMore(false); },
    );
    return unsubscribe;
  }, [pageSize]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          setPageSize((prev) => prev + 20);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore]);

  const addItem = async (formData) => {
    const { imageFile, ...data } = formData;
    let image = null;
    let imagePath = null;
    if (imageFile) {
      const resized = await resizeImage(imageFile);
      imagePath = `items/${Date.now()}_${resized.name}`;
      const storageRef = ref(storage, imagePath);
      await uploadBytes(storageRef, resized);
      image = await getDownloadURL(storageRef);
    }
    await addDoc(collection(db, "lostItems"), {
      ...data,
      image,
      imagePath,
      resolved: false,
      authorEmail: user.email,
      authorName: user.displayName || user.email,
      authorPhoto: user.photoURL || null,
      createdAt: serverTimestamp(),
    });
    setShowRegister(false);
    toast.success("게시글이 등록되었습니다.");

    const newItem = { ...data, image };
    const oppositeType = data.type === 'lost' ? 'found' : 'lost';
    const candidates = items.filter(i => i.type === oppositeType && !i.resolved);
    if (candidates.length > 0) {
      findMatches(newItem, candidates).then(results => {
        if (results.length === 0) return;
        const matched = results
          .map(r => ({ ...r, item: candidates.find(c => c.id === r.id) }))
          .filter(r => r.item);
        if (matched.length > 0) setMatchResults(matched);
      });
    }

    return null;
  };

  const updateItem = async (formData) => {
    const { imageFile, ...data } = formData;
    const updates = { ...data };
    if (imageFile) {
      const resized = await resizeImage(imageFile);
      const imagePath = `items/${Date.now()}_${resized.name}`;
      const storageRef = ref(storage, imagePath);
      await uploadBytes(storageRef, resized);
      updates.image = await getDownloadURL(storageRef);
      updates.imagePath = imagePath;
      if (editItem.imagePath) {
        try {
          await deleteObject(ref(storage, editItem.imagePath));
        } catch {}
      }
    }
    await updateDoc(doc(db, "lostItems", editItem.id), updates);
    setSelectedItem((prev) => (prev ? { ...prev, ...updates } : null));
    setEditItem(null);
    toast.success("게시글이 수정되었습니다.");
  };

  const resolveItem = async (id) => {
    await updateDoc(doc(db, "lostItems", id), { resolved: true });
    setSelectedItem((prev) => (prev ? { ...prev, resolved: true } : null));
  };

  const closeDetail = () => {
    if (window.history.state?.modal === 'detail') {
      window.history.back();
    } else {
      setSelectedItem(null);
    }
  };

  const deleteItem = async (id) => {
    const item = items.find((i) => i.id === id);
    if (item?.imagePath) {
      try {
        await deleteObject(ref(storage, item.imagePath));
      } catch {}
    }
    await deleteDoc(doc(db, "lostItems", id));
    closeDetail();
    toast.error("게시글이 삭제되었습니다.");
  };

  const filteredItems = items.filter((item) => {
    if (typeFilter === "mine") {
      if (!user || item.authorEmail !== user.email) return false;
    } else if (typeFilter !== "all" && item.type !== typeFilter) return false;
    if (categoryFilter !== "all" && item.category !== categoryFilter)
      return false;
    if (statusFilter === "active" && item.resolved) return false;
    if (statusFilter === "resolved" && !item.resolved) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // 필터 결과가 없는데 더 로드할 항목이 있으면 자동으로 추가 로드
  useEffect(() => {
    if (filteredItems.length === 0 && hasMore && !loadingMore && !loading) {
      setPageSize((prev) => prev + 20);
    }
  }, [filteredItems.length, hasMore, loadingMore, loading]);

  const stats = {
    total: items.length,
    lost: items.filter((i) => i.type === "lost" && !i.resolved).length,
    found: items.filter((i) => i.type === "found" && !i.resolved).length,
    resolved: items.filter((i) => i.resolved).length,
  };

  if (user === undefined)
    return (
      <div className="loading-state loading-state-fullpage">
        <div className="spinner" />
      </div>
    );

  const requireAuth = (fn) => () => (user ? fn() : setShowLogin(true));

  return (
    <div className="app">
      <Header
        onRegister={requireAuth(() => setShowRegister(true))}
        onFloorPlan={() => setShowFloorPlan(true)}
        user={user}
        onLogin={() => setShowLogin(true)}
        onLogout={() => { signOut(auth); if (typeFilter === "mine") setTypeFilter("all"); }}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((v) => !v)}
      />

      {showUpdateBanner && (
        <div className="update-banner">
          <span className="update-banner-text">🎉 새 버전이 준비됐어요!</span>
          <button className="update-banner-btn" onClick={async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg?.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
            } else {
              window.location.reload();
            }
          }}>
            지금 업데이트
          </button>
          <button className="update-banner-close" onClick={() => { sessionStorage.setItem('update-dismissed', '1'); setShowUpdateBanner(false); }} aria-label="닫기">✕</button>
        </div>
      )}

      <main className="main">
        <div className="stats">
          <div className="stat-item">
            <span className="stat-num">{stats.total}</span>
            <span className="stat-label">전체 등록</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-num lost">{stats.lost}</span>
            <span className="stat-label">찾는 중 (분실)</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-num found">{stats.found}</span>
            <span className="stat-label">습득 보관 중</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-num resolved">{stats.resolved}</span>
            <span className="stat-label">해결됨</span>
          </div>
        </div>

        <div className="filters">
          <div className="filter-tabs">
            {[
              { value: "all", label: "전체" },
              { value: "lost", label: "분실물" },
              { value: "found", label: "습득물" },
              ...(user ? [{ value: "mine", label: "내 글" }] : []),
            ].map(({ value, label }) => (
              <button
                key={value}
                className={`tab-btn ${typeFilter === value ? "active" : ""}`}
                onClick={() => setTypeFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="filter-controls">
            <select
              className="filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">모든 카테고리</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="status-toggle">
              {[
                { value: "active", label: "진행 중" },
                { value: "all", label: "전체" },
                { value: "resolved", label: "해결됨" },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  className={`toggle-btn ${statusFilter === value ? "active" : ""}`}
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <input
              className="search-input"
              type="text"
              placeholder="물품명, 장소로 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>불러오는 중...</p>
          </div>
        ) : filteredItems.length > 0 ? (
          <>
            <div className="item-grid">
              {filteredItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onClick={() => setSelectedItem(item)}
                />
              ))}
            </div>
            {hasMore && <div ref={sentinelRef} style={{ height: 1 }} />}
            {loadingMore && (
              <div className="loading-more">
                <div className="spinner" />
              </div>
            )}
            {!hasMore && items.length >= 20 && (
              <p className="all-loaded">모든 게시글을 불러왔습니다</p>
            )}
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <p className="empty-title">등록된 항목이 없습니다</p>
            <p className="empty-sub">
              검색 조건을 변경하거나 새로운 분실물을 등록해보세요.
            </p>
            <button
              className="btn-primary"
              onClick={requireAuth(() => setShowRegister(true))}
            >
              등록하기
            </button>
          </div>
        )}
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
          onSubmit={addItem}
        />
      )}

      {editItem && (
        <RegisterModal
          categories={CATEGORIES}
          onClose={() => setEditItem(null)}
          onSubmit={updateItem}
          initialData={editItem}
        />
      )}

      {selectedItem && (
        <DetailModal
          item={selectedItem}
          onClose={closeDetail}
          onResolve={resolveItem}
          onDelete={deleteItem}
          onEdit={(item) => {
            setEditItem(item);
            closeDetail();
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

      {showLogin && (
        <div
          className="modal-overlay modal-overlay-center"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setShowLogin(false) }}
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
          <div
            className="ios-install-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowIosInstall(false)}
            >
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
            {/* <p className="footer-install-desc">앱으로 설치하면 더 빠르고 편리하게 이용할 수 있어요</p> */}
            <button
              className="footer-install-btn"
              onClick={async () => {
                if (installPrompt) {
                  installPrompt.prompt();
                  const { outcome } = await installPrompt.userChoice;
                  if (outcome === "accepted") {
                    setInstallPrompt(null);
                    setInstalled(true);
                    localStorage.setItem("pwa-installed", "1");
                  }
                } else if (isIOS) {
                  setShowIosInstall(true);
                } else {
                  toast("이미 설치된 앱이에요 😊", { duration: 2500 });
                }
              }}
            >
              📲 {isIOS ? "홈 화면에 추가" : "앱 설치"}
            </button>
          </div>
        )}
        <div>
          <span className="footer-name">lost-found v1.1</span>
          <span className="footer-divider"> · </span>
          <a className="footer-email" href="mailto:hw1635@inchang.hs.kr">
            hw1635@inchang.hs.kr
          </a>
        </div>
        <div>
          <span className="footer-copy">Copyright ⓒ hyewon_han with Prompt All Rights Reserved</span>
        </div>
      </footer>
    </div>
  );
}
