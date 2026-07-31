import { useState } from 'react'
import { CategoryIcon, IconUser, IconMapPin, IconCalendar } from './icons'
import { getExpiryBadge } from '../utils/expiryBadge'
import './ItemCard.css'

const TYPE_LABEL = { lost: '분실물', found: '습득물' }

export default function ItemCard({ item, onClick }) {
  const { type, title, category, location, date, description, image, resolved, authorEmail, authorName, authorPhoto, expiresAt, createdAt } = item
  const [imgError, setImgError] = useState(false)
  const expiryBadge = getExpiryBadge(expiresAt, createdAt, resolved)

  return (
    <div className={`item-card ${resolved ? 'resolved' : ''}`} onClick={onClick}>
      {image && !imgError ? (
        <div className="card-image">
          <img src={image} alt={title} onError={() => setImgError(true)} />
        </div>
      ) : (
        <div className="card-image-placeholder">
          <CategoryIcon category={category} size={48} />
        </div>
      )}
      <div className="card-content">
        <div className="card-badges">
          <span className={`badge badge-${type}`}>{TYPE_LABEL[type]}</span>
          <span className="badge badge-category">{category}</span>
          {resolved && <span className="badge badge-resolved">해결됨</span>}
          {expiryBadge && <span className={`badge ${expiryBadge.cls}`}>{expiryBadge.label}</span>}
        </div>
        <h3 className="card-title">{title}</h3>
        <div className="card-meta">
          <span><IconMapPin size={12} color="#94a3b8" /> {location}</span>
          <span><IconCalendar size={12} color="#94a3b8" /> {date}</span>
        </div>
        <p className="card-description">{description}</p>
        {item.anonymous ? (
          <div className="card-author">
            <IconUser size={20} />
            <span>익명</span>
          </div>
        ) : authorEmail && (
          <div className="card-author">
            {authorPhoto
              ? <img src={authorPhoto} alt="" className="card-author-avatar" />
              : <IconUser size={20} />}
            <span>{authorName || authorEmail}</span>
          </div>
        )}
      </div>
    </div>
  )
}
