import { useState } from 'react'

const TYPE_LABEL = { lost: '분실물', found: '습득물' }

export default function FloorPlanModal({ onClose, items = [], onSelectItem }) {
  const [tooltip, setTooltip] = useState(null)

  const pinItems = items.filter(i => i.pinX != null && i.pinY != null)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="floorplan-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">각실 배치도</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="floorplan-body">
          <div className="pin-map-img-wrap" onClick={() => setTooltip(null)}>
            <img
              src="/floorplan.png"
              alt="2026년 인창고등학교 각실 배치도"
              className="floorplan-img"
              draggable={false}
            />
            {pinItems.map(item => (
              <button
                key={item.id}
                className={`pin-marker pin-marker-${item.type} ${item.resolved ? 'pin-resolved' : ''}`}
                style={{ left: `${item.pinX}%`, top: `${item.pinY}%` }}
                onClick={e => { e.stopPropagation(); setTooltip(tooltip?.id === item.id ? null : item) }}
                title={item.title}
              >
                {item.type === 'lost' ? '🔴' : '🔵'}
              </button>
            ))}
            {tooltip && (
              <div
                className="pin-tooltip"
                style={{
                  left: `${Math.min(tooltip.pinX, 70)}%`,
                  top: `${Math.min(tooltip.pinY + 4, 85)}%`,
                }}
                onClick={e => e.stopPropagation()}
              >
                <span className={`badge badge-${tooltip.type}`}>{TYPE_LABEL[tooltip.type]}</span>
                {tooltip.resolved && <span className="badge badge-resolved">해결됨</span>}
                <p className="pin-tooltip-title">{tooltip.title}</p>
                <p className="pin-tooltip-loc">📍 {tooltip.location}</p>
                <button
                  className="pin-tooltip-link"
                  onClick={() => { onSelectItem(tooltip); onClose(); }}
                >
                  자세히 보기 →
                </button>
              </div>
            )}
          </div>
          {pinItems.length > 0 && (
            <div className="pin-legend">
              <span>🔴 분실물 ({pinItems.filter(i => i.type === 'lost').length})</span>
              <span>🔵 습득물 ({pinItems.filter(i => i.type === 'found').length})</span>
            </div>
          )}
          {pinItems.length === 0 && (
            <p className="pin-empty">아직 위치가 표시된 게시글이 없습니다.</p>
          )}
        </div>
      </div>
    </div>
  )
}
