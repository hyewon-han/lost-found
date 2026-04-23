export default function FloorPlanModal({ onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="floorplan-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">각실 배치도</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="floorplan-body">
          <img
            src="/floorplan.png"
            alt="2026년 인창고등학교 각실 배치도"
            className="floorplan-img"
          />
        </div>
      </div>
    </div>
  );
}
