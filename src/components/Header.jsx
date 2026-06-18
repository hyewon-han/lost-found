import { useState } from "react";
import './Header.css'

const IconSun = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

const IconMoon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const IconMap = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
    <line x1="9" y1="3" x2="9" y2="18" />
    <line x1="15" y1="6" x2="15" y2="21" />
  </svg>
);

const IconLogout = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

const IconPlus = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
  >
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export default function Header({
  onRegister,
  onFloorPlan,
  user,
  onLogin,
  onLogout,
  darkMode,
  onToggleDark,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const closeMenu = () => {
    setClosing(true);
    setTimeout(() => {
      setMenuOpen(false);
      setClosing(false);
    }, 220);
  };
  const close = (fn) => () => {
    fn();
    closeMenu();
  };

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <span className="header-icon">📦</span>
            <div>
              <h1 className="header-title">인창고 분실물 센터</h1>
              <p className="header-subtitle">인창고등학교</p>
            </div>
          </div>

          {/* 데스크탑 */}
          <div className="header-actions header-actions-desktop">
            {user ? (
              <>
                <button className="btn-register" onClick={onRegister}>
                  <IconPlus /> 등록하기
                </button>
                <button
                  className="btn-icon"
                  onClick={onFloorPlan}
                  title="각실 배치도"
                >
                  <IconMap />
                </button>
                <button
                  className="btn-icon"
                  onClick={onToggleDark}
                  title={darkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
                >
                  {darkMode ? <IconSun /> : <IconMoon />}
                </button>
                <div className="header-divider" />
                <div className="header-profile">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="header-avatar" />
                  ) : (
                    <div className="header-avatar-placeholder" />
                  )}
                  <div className="header-profile-info">
                    <span className="header-profile-name">
                      {user.displayName || "사용자"}
                    </span>
                    <span className="header-profile-email">{user.email}</span>
                  </div>
                </div>
                <button
                  className="btn-icon"
                  onClick={onLogout}
                  title="로그아웃"
                >
                  <IconLogout />
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn-icon"
                  onClick={onFloorPlan}
                  title="각실 배치도"
                >
                  <IconMap />
                </button>
                <button
                  className="btn-icon"
                  onClick={onToggleDark}
                  title={darkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
                >
                  {darkMode ? <IconSun /> : <IconMoon />}
                </button>
                <button className="btn-register" onClick={onLogin}>
                  로그인
                </button>
              </>
            )}
          </div>

          {/* 모바일 햄버거 */}
          <div className="header-hamburger">
            <button
              className={`btn-hamburger ${menuOpen ? "open" : ""}`}
              onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
              aria-label="메뉴"
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {(menuOpen || closing) && (
        <>
          <div
            className={`menu-overlay${closing ? " closing" : ""}`}
            onClick={closeMenu}
          />
          <div className={`bottom-sheet${closing ? " closing" : ""}`}>
            {user ? (
              <div className="hamburger-user">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    className="hamburger-avatar"
                  />
                ) : (
                  <div className="hamburger-avatar-placeholder" />
                )}
                <div className="hamburger-user-info">
                  <span className="hamburger-user-name">
                    {user.displayName || "사용자"}
                  </span>
                  <span className="hamburger-user-email">{user.email}</span>
                </div>
              </div>
            ) : null}
            {user && (
              <button className="hamburger-item" onClick={close(onRegister)}>
                <span className="hamburger-item-icon">
                  <IconPlus />
                </span>{" "}
                등록하기
              </button>
            )}
            <button className="hamburger-item" onClick={close(onFloorPlan)}>
              <span className="hamburger-item-icon">
                <IconMap />
              </span>{" "}
              각실 배치도
            </button>
            <button className="hamburger-item" onClick={close(onToggleDark)}>
              <span className="hamburger-item-icon">
                {darkMode ? <IconSun /> : <IconMoon />}
              </span>
              {darkMode ? "라이트 모드" : "다크 모드"}
            </button>
            {user ? (
              <button
                className="hamburger-item danger"
                onClick={close(onLogout)}
              >
                <span className="hamburger-item-icon">
                  <IconLogout />
                </span>{" "}
                로그아웃
              </button>
            ) : (
              <button className="hamburger-item" onClick={close(onLogin)}>
                <span className="hamburger-item-icon">
                  <IconLogout />
                </span>{" "}
                로그인
              </button>
            )}
            <div className="bottom-sheet-handle" />
          </div>
        </>
      )}
    </>
  );
}
