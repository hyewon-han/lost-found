export default function StatsBar({ stats }) {
  return (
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
  )
}
