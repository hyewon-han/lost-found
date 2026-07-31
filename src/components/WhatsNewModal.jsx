import { useState } from 'react'
import './WhatsNewModal.css'

export default function WhatsNewModal({ onClose }) {
  const [dontShow, setDontShow] = useState(false)
  const close = () => onClose(dontShow)

  return (
    <div className="modal-overlay modal-overlay-center" onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="whatsnew-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={close}>✕</button>
        <div className="whatsnew-badge">NEW · v1.2</div>
        <div className="whatsnew-icon">🕶️</div>
        <h3 className="whatsnew-title">익명 작성 기능이 추가됐어요</h3>
        <p className="whatsnew-desc">
          이제 게시글과 댓글을 익명으로 남길 수 있어요.
        </p>
        <ul className="whatsnew-list">
          <li><strong>익명 등록</strong> — 게시글·댓글 작성 시 "익명" 옵션을 선택하면 이름이 "익명"으로 표시돼요.</li>
          <li><strong>학교 계정은 그대로</strong> — 익명이어도 인창고 계정 로그인은 필요해요.</li>
          <li><strong>건전한 이용</strong> — 익명이어도 작성 기록이 남아 관리자가 확인할 수 있으니, 욕설·비방은 삼가주세요.</li>
        </ul>
        <button className="whatsnew-confirm" onClick={close}>확인했어요</button>
        <label className="whatsnew-dismiss">
          <input
            type="checkbox"
            checked={dontShow}
            onChange={(e) => setDontShow(e.target.checked)}
          />
          <span>다시 안 보기</span>
        </label>
      </div>
    </div>
  )
}
