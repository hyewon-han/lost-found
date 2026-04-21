export default function Header({ onRegister }) {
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
        <button className="btn-register" onClick={onRegister}>
          + 분실물 등록
        </button>
      </div>
    </header>
  )
}
