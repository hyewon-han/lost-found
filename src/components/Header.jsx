import { useState, useEffect, useRef } from "react";

export default function Header({ onRegister, onFloorPlan, user, onLogout, darkMode, onToggleDark }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const close = (fn) => () => { fn(); setMenuOpen(false); };

  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <span className="header-icon">📦</span>
          <div>
            <h1 className="header-title">인창고 분실물 센터</h1>
            <p className="header-subtitle">인창고등학교</p>
          </div>
        </div>

        {/* 데스크탑 버튼 */}
        <div className="header-actions header-actions-desktop">
          {user.photoURL && <img src={user.photoURL} alt="" className="header-avatar" />}
          <span className="header-user-email">{user.displayName || user.email}</span>
          <button className={`dark-toggle ${darkMode ? "on" : ""}`} onClick={onToggleDark} aria-label="다크 모드 토글">
            <span className="dark-toggle-icon">☀️</span>
            <span className="dark-toggle-thumb" />
            <span className="dark-toggle-icon">🌙</span>
          </button>
          <button className="btn-logout" onClick={onLogout}>로그아웃</button>
          <button className="btn-floorplan" onClick={onFloorPlan}>🗺️ 각실 배치도</button>
          {user && (
            <button className="btn-register" onClick={onRegister}>+ 분실물 등록</button>
          )}
        </div>

        {/* 모바일 햄버거 */}
        <div className="header-hamburger" ref={menuRef}>
          <button
            className={`btn-hamburger ${menuOpen ? "open" : ""}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="메뉴"
          >
            <span /><span /><span />
          </button>

          {menuOpen && (
            <div className="hamburger-menu">
              <div className="hamburger-user">
                {user.photoURL && <img src={user.photoURL} alt="" className="hamburger-avatar" />}
                <div className="hamburger-email">{user.displayName || user.email}</div>
              </div>
              <div className="hamburger-item hamburger-item-toggle">
                <span>{darkMode ? "☀️ 라이트 모드" : "🌙 다크 모드"}</span>
                <button className={`dark-toggle ${darkMode ? "on" : ""}`} onClick={onToggleDark} aria-label="다크 모드 토글">
                  <span className="dark-toggle-icon">☀️</span>
                  <span className="dark-toggle-thumb" />
                  <span className="dark-toggle-icon">🌙</span>
                </button>
              </div>
              <button className="hamburger-item" onClick={close(onFloorPlan)}>🗺️ 각실 배치도</button>
              {user && (
                <button className="hamburger-item" onClick={close(onRegister)}>+ 분실물 등록</button>
              )}
              <button className="hamburger-item danger" onClick={close(onLogout)}>↩ 로그아웃</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
