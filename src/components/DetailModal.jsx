const TYPE_LABEL = { lost: '분실물', found: '습득물' }
const CATEGORY_ICONS = {
  '전자기기': '📱', '가방/지갑': '👜', '의류': '👕',
  '문구류': '✏️', '스포츠용품': '⚽', '기타': '📦'
}

export default function DetailModal({ item, onClose, onResolve, onDelete, onEdit, currentUserEmail, isAdmin }) {
  const { id, type, title, category, location, date, description, contact, image, resolved, authorEmail, authorName, authorPhoto, storageLocation } = item
  const isAuthor = authorEmail && authorEmail === currentUserEmail

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-detail" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="detail-header-badges">
            <span className={`badge badge-${type}`}>{TYPE_LABEL[type]}</span>
            {resolved && <span className="badge badge-resolved">해결됨</span>}
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {image ? (
            <div className="detail-image">
              <img src={image} alt={title} />
            </div>
          ) : (
            <div className="detail-image-placeholder">
              <span>{CATEGORY_ICONS[category] ?? '📦'}</span>
            </div>
          )}

          <h2 className="detail-title">{title}</h2>

          <div className="detail-info">
            <div className="detail-info-item">
              <span className="info-icon">🏷️</span>
              <span className="info-label">카테고리</span>
              <span className="info-value">{category}</span>
            </div>
            <div className="detail-info-item">
              <span className="info-icon">📍</span>
              <span className="info-label">{type === 'lost' ? '분실 위치' : '습득 위치'}</span>
              <span className="info-value">{location}</span>
            </div>
            <div className="detail-info-item">
              <span className="info-icon">📅</span>
              <span className="info-label">날짜</span>
              <span className="info-value">{date}</span>
            </div>
            {type === 'found' && storageLocation && (
              <div className="detail-info-item">
                <span className="info-icon">🗄️</span>
                <span className="info-label">현재 보관 위치</span>
                <span className="info-value">{storageLocation}</span>
              </div>
            )}
            <div className="detail-info-item">
              <span className="info-icon">📞</span>
              <span className="info-label">연락처</span>
              <span className="info-value">{contact}</span>
            </div>
            {authorEmail && (
              <div className="detail-info-item">
                {authorPhoto
                  ? <img src={authorPhoto} alt="" className="card-author-avatar" />
                  : <span className="info-icon">👤</span>
                }
                <span className="info-label">작성자</span>
                <span className="info-value">{authorName || authorEmail}</span>
              </div>
            )}
          </div>

          {description && (
            <div className="detail-description">
              <h4>상세 설명</h4>
              <p>{description}</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          {(isAuthor || isAdmin) && <button className="btn-danger" onClick={() => onDelete(id)}>삭제</button>}
          {isAuthor && <button className="btn-secondary" onClick={() => onEdit(item)}>수정</button>}
          <div style={{ flex: 1 }} />
          <button className="btn-secondary" onClick={onClose}>닫기</button>
          {isAuthor && !resolved && (
            <button className="btn-success" onClick={() => onResolve(id)}>
              찾았어요! ✓
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
