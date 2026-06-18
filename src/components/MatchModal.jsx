import { CategoryIcon } from './icons'
import './MatchModal.css'

const TYPE_LABEL = { lost: '분실물', found: '습득물' }

export default function MatchModal({ matches, onSelectItem, onClose }) {
  return (
    <div className="modal-overlay modal-overlay-center" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal match-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="match-modal-title">🎯 비슷한 게시글을 찾았어요!</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <p className="match-modal-desc">
            AI가 분석한 결과, 내 게시글과 관련 있을 수 있는 게시글이에요.
          </p>
          <div className="match-list">
            {matches.map(({ item, reason }) => (
              <button
                key={item.id}
                className="match-item"
                onClick={() => { onSelectItem(item); onClose() }}
              >
                <div className="match-item-thumb">
                  {item.image
                    ? <img src={item.image} alt={item.title} />
                    : <CategoryIcon category={item.category} size={28} />
                  }
                </div>
                <div className="match-item-info">
                  <div className="match-item-top">
                    <span className={`badge badge-${item.type}`}>{TYPE_LABEL[item.type]}</span>
                    <span className="match-item-title">{item.title}</span>
                  </div>
                  <p className="match-item-reason">💡 {reason}</p>
                  <p className="match-item-meta">{item.location} · {item.date}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" style={{ flex: 1 }} onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  )
}
