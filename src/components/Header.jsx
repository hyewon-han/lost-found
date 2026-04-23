export default function Header({ onRegister, onFloorPlan, user, onLogout }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <span className="header-icon">📦</span>
          <div>
            <h1 className="header-title">분실물 센터</h1>
            <p className="header-subtitle">인창고등학교</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn-floorplan" onClick={onFloorPlan}>
            🗺️ 각실 배치도
          </button>
          {user && (
            <div className="header-user">
              <span className="header-user-email">{user.email}</span>
              <button className="btn-logout" onClick={onLogout}>
                로그아웃
              </button>
              <button className="btn-register" onClick={onRegister}>
                + 분실물 등록
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
