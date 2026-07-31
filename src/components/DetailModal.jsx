import { useState, useEffect, useRef } from 'react'
import { collection, addDoc, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, increment } from 'firebase/firestore'
import { db } from '../firebase'
import { CategoryIcon, IconUser, IconTag, IconMapPin, IconCalendar, IconArchive, IconPhone, IconClock, IconEye } from './icons'
import { shareItem } from '../utils/kakaoShare'
import './DetailModal.css'

const IconKakao = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 3C6.477 3 2 6.582 2 11c0 2.8 1.63 5.267 4.098 6.77l-.974 3.617a.25.25 0 0 0 .373.279L9.824 19.2A11.45 11.45 0 0 0 12 19c5.523 0 10-3.582 10-8s-4.477-8-10-8z"/>
  </svg>
)

const TYPE_LABEL = { lost: '분실물', found: '습득물' }

function formatTime(ts) {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  const now = new Date()
  const diff = Math.floor((now - d) / 1000)
  if (diff < 60) return '방금 전'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  return `${Math.floor(diff / 86400)}일 전`
}

export default function DetailModal({ item, onClose, onResolve, onDelete, onEdit, currentUserEmail, currentUserName, currentUserPhoto, isAdmin, onLoginRequest }) {
  const { id, type, title, category, location, date, description, contact, image, resolved, authorEmail, authorName, authorPhoto, storageLocation, createdAt, views } = item

  const createdAtStr = (() => {
    if (!createdAt) return null
    const d = createdAt.toDate ? createdAt.toDate() : new Date(createdAt)
    return d.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  })()
  const isAuthor = authorEmail && authorEmail === currentUserEmail

  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [commentAnonymous, setCommentAnonymous] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState(null)
  const [viewCount, setViewCount] = useState(views || 0)
  const [imgError, setImgError] = useState(false)
  const bottomRef = useRef(null)
  const viewedRef = useRef(false)

  useEffect(() => {
    if (viewedRef.current) return
    viewedRef.current = true
    setViewCount(prev => prev + 1)
    updateDoc(doc(db, 'lostItems', id), { views: increment(1) }).catch(() => {})
  }, [id])

  useEffect(() => {
    const q = query(collection(db, 'lostItems', id, 'comments'), orderBy('createdAt', 'asc'))
    return onSnapshot(q, snap => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
  }, [id])

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || submitting) return
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'lostItems', id, 'comments'), {
        text: commentText.trim(),
        authorEmail: currentUserEmail,
        authorName: currentUserName,
        authorPhoto: currentUserPhoto,
        anonymous: commentAnonymous,
        createdAt: serverTimestamp(),
      })
      setCommentText('')
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteComment = async (commentId) => {
    await deleteDoc(doc(db, 'lostItems', id, 'comments', commentId))
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal modal-detail" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="detail-header-badges">
            <span className={`badge badge-${type}`}>{TYPE_LABEL[type]}</span>
            {resolved && <span className="badge badge-resolved">해결됨</span>}
          </div>
          <div className="modal-header-actions">
            <button className="modal-share" onClick={() => shareItem(item)} aria-label="카카오로 공유">
              <IconKakao />
            </button>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body">
          {image && !imgError ? (
            <div className="detail-image">
              <img src={image} alt={title} onError={() => setImgError(true)} />
            </div>
          ) : (
            <div className="detail-image-placeholder">
              <CategoryIcon category={category} size={60} />
            </div>
          )}

          <div className="detail-title-row">
            <h2 className="detail-title">{title}</h2>
            {viewCount > 0 && <span className="detail-views"><IconEye /> {viewCount}</span>}
          </div>

          <div className="detail-info">
            <div className="detail-info-item">
              <span className="info-icon"><IconTag /></span>
              <span className="info-label">카테고리</span>
              <span className="info-value">{category}</span>
            </div>
            <div className="detail-info-item">
              <span className="info-icon"><IconMapPin /></span>
              <span className="info-label">{type === 'lost' ? '분실 위치' : '습득 위치'}</span>
              <span className="info-value">{location}</span>
            </div>
            <div className="detail-info-item">
              <span className="info-icon"><IconCalendar /></span>
              <span className="info-label">날짜</span>
              <span className="info-value">{date}</span>
            </div>
            {type === 'found' && storageLocation && (
              <div className="detail-info-item">
                <span className="info-icon"><IconArchive /></span>
                <span className="info-label">현재 보관 위치</span>
                <span className="info-value">{storageLocation}</span>
              </div>
            )}
            {contact && (
              <div className="detail-info-item">
                <span className="info-icon"><IconPhone /></span>
                <span className="info-label">연락처</span>
                <span className="info-value">{contact}</span>
              </div>
            )}
            {item.anonymous ? (
              <div className="detail-info-item">
                <span className="info-icon"><IconUser size={16} /></span>
                <span className="info-label">작성자</span>
                <span className="info-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {(isAuthor || isAdmin) ? (
                    <>
                      {authorPhoto && <img src={authorPhoto} alt="" className="card-author-avatar" />}
                      {authorName || authorEmail}
                      <span className="anon-tag">익명</span>
                    </>
                  ) : '익명'}
                </span>
              </div>
            ) : authorEmail && (
              <div className="detail-info-item">
                <span className="info-icon"><IconUser size={16} /></span>
                <span className="info-label">작성자</span>
                <span className="info-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {authorPhoto && <img src={authorPhoto} alt="" className="card-author-avatar" />}
                  {authorName || authorEmail}
                </span>
              </div>
            )}
            {createdAtStr && (
              <div className="detail-info-item">
                <span className="info-icon"><IconClock /></span>
                <span className="info-label">작성일시</span>
                <span className="info-value">{createdAtStr}</span>
              </div>
            )}
          </div>

          {description && (
            <div className="detail-description">
              <h4>상세 설명</h4>
              <p>{description}</p>
            </div>
          )}

          {/* 댓글 */}
          <div className="comments-section">
            <h4 className="comments-title">댓글 {comments.length > 0 && <span className="comments-count">{comments.length}</span>}</h4>
            <div className="comments-list">
              {comments.length === 0 && (
                <p className="comments-empty">첫 댓글을 남겨보세요</p>
              )}
              {comments.map(c => {
                const canSeeIdentity = c.authorEmail === currentUserEmail || isAdmin
                const showAnon = c.anonymous && !canSeeIdentity
                return (
                <div key={c.id} className="comment-item">
                  <div className="comment-avatar">
                    {!showAnon && c.authorPhoto
                      ? <img src={c.authorPhoto} alt="" className="card-author-avatar" />
                      : <IconUser size={20} />
                    }
                  </div>
                  <div className="comment-body">
                    <div className="comment-meta">
                      <span className="comment-author">
                        {showAnon ? '익명' : (c.authorName || c.authorEmail)}
                        {c.anonymous && canSeeIdentity && <span className="anon-tag anon-tag-sm">익명</span>}
                      </span>
                      <span className="comment-time">{formatTime(c.createdAt)}</span>
                    </div>
                    <p className="comment-text">{c.text}</p>
                  </div>
                  {(c.authorEmail === currentUserEmail || isAdmin) && (
                    confirmDeleteCommentId === c.id ? (
                      <div className="comment-delete-confirm">
                        <button className="comment-delete-yes" onClick={() => { handleDeleteComment(c.id); setConfirmDeleteCommentId(null) }}>삭제</button>
                        <button className="comment-delete-cancel" onClick={() => setConfirmDeleteCommentId(null)}>취소</button>
                      </div>
                    ) : (
                      <button className="comment-delete" onClick={() => setConfirmDeleteCommentId(c.id)}>✕</button>
                    )
                  )}
                </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
            {currentUserEmail ? (
              <form className="comment-form" onSubmit={handleAddComment}>
                <div className="comment-input-row">
                  <input
                    className="comment-input"
                    type="text"
                    placeholder="댓글을 입력하세요"
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    maxLength={200}
                  />
                  <button className="comment-submit" type="submit" disabled={submitting || !commentText.trim()}>
                    등록
                  </button>
                </div>
                <label className="comment-anon-toggle">
                  <input
                    type="checkbox"
                    checked={commentAnonymous}
                    onChange={e => setCommentAnonymous(e.target.checked)}
                  />
                  <span>익명으로 작성</span>
                </label>
                {commentAnonymous && (
                  <p className="comment-anon-notice">
                    ⚠️ 익명으로 작성해도 학교 계정 기록이 남아 관리자가 작성자를 확인할 수 있습니다. 욕설·비방·허위 내용은 삭제되고 조치될 수 있어요.
                  </p>
                )}
              </form>
            ) : (
              <button className="comment-login-prompt" onClick={onLoginRequest}>
                로그인하고 댓글 달기
              </button>
            )}
          </div>
        </div>

        <div className="modal-footer">
          {confirmDelete ? (
            <>
              <span className="delete-confirm-text">정말 삭제할까요?</span>
              <button className="btn-danger" onClick={() => onDelete(id)}>삭제</button>
              <button className="btn-secondary" onClick={() => setConfirmDelete(false)}>취소</button>
            </>
          ) : (
            <>
              {(isAuthor || isAdmin) && <button className="btn-danger" onClick={() => setConfirmDelete(true)}>삭제</button>}
              {(isAuthor || isAdmin) && <button className="btn-secondary" onClick={() => onEdit(item)}>수정</button>}
              {(isAuthor || isAdmin) && <div style={{ flex: 1 }} />}
              <button className="btn-secondary" onClick={onClose} style={(!isAuthor && !isAdmin) ? { flex: 1 } : {}}>닫기</button>
              {isAuthor && !resolved && (
                <button className="btn-success" onClick={() => onResolve(id)}>찾았어요! ✓</button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
