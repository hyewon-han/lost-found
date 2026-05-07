const TYPE_LABEL = { lost: '분실물', found: '습득물' }

const CategoryIcon = ({ category }) => {
  const props = { width: 48, height: 48, viewBox: "0 0 24 24", fill: "none", stroke: "#94a3b8", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" }
  switch (category) {
    case '전자기기': return (
      <svg {...props}>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <circle cx="12" cy="17" r="1" fill="#94a3b8" />
      </svg>
    )
    case '가방/지갑': return (
      <svg {...props}>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        <line x1="2" y1="12" x2="22" y2="12" />
      </svg>
    )
    case '의류': return (
      <svg {...props}>
        <path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0 0-1.34-2.23z" />
      </svg>
    )
    case '문구류': return (
      <svg {...props}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    )
    case '스포츠용품': return (
      <svg {...props}>
        <defs>
          <clipPath id="cp-ball">
            <circle cx="12" cy="12" r="9.8" />
          </clipPath>
        </defs>
        <circle cx="12" cy="12" r="10" />
        <g clipPath="url(#cp-ball)">
          <path d="M4.93 4.93c4.69 4.69 4.69 11.31 0 16" />
          <path d="M19.07 4.93c-4.69 4.69-4.69 11.31 0 16" />
        </g>
      </svg>
    )
    default: return (
      <svg {...props}>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    )
  }
}

const IconUser = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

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
          <CategoryIcon category={category} />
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
              : <IconUser />}
            <span>{authorName || authorEmail}</span>
          </div>
        )}
      </div>
    </div>
  )
}
