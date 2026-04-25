const TYPE_LABEL = { lost: '분실물', found: '습득물' }
const CATEGORY_ICONS = {
  '전자기기': '📱', '가방/지갑': '👜', '의류': '👕',
  '문구류': '✏️', '스포츠용품': '⚽', '기타': '📦'
}

export default function ItemCard({ item, onClick }) {
  const { type, title, category, location, date, description, image, resolved, authorEmail, authorName, authorPhoto } = item

  return (
    <div className={`item-card ${resolved ? 'resolved' : ''}`} onClick={onClick}>
      {image ? (
        <div className="card-image">
          <img src={image} alt={title} />
        </div>
      ) : (
        <div className="card-image-placeholder">
          <span>{CATEGORY_ICONS[category] ?? '📦'}</span>
        </div>
      )}
      <div className="card-content">
        <div className="card-badges">
          <span className={`badge badge-${type}`}>{TYPE_LABEL[type]}</span>
          <span className="badge badge-category">{category}</span>
          {resolved && <span className="badge badge-resolved">해결됨</span>}
        </div>
        <h3 className="card-title">{title}</h3>
        <div className="card-meta">
          <span>📍 {location}</span>
          <span>📅 {date}</span>
        </div>
        <p className="card-description">{description}</p>
        {authorEmail && (
          <div className="card-author">
            {authorPhoto
              ? <img src={authorPhoto} alt="" className="card-author-avatar" />
              : <span>👤</span>
            }
            <span>{authorName || authorEmail}</span>
          </div>
        )}
      </div>
    </div>
  )
}
