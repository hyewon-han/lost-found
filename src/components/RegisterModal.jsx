import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { analyzeItemImage } from "../utils/analyzeImage";
import './RegisterModal.css'

const LIMITS = {
  title: 50,
  location: 50,
  description: 300,
  contact: 50,
  storageCustom: 50,
};

const STORAGE_LOCATIONS = [
  "1학년교무실",
  "2학년교무실",
  "3학년교무실",
  "학생인권안전부",
  "기타",
];

export default function RegisterModal({
  categories,
  onClose,
  onSubmit,
  initialData,
}) {
  const initStorageLocation = initialData?.storageLocation ?? "";
  const initStoragePreset = STORAGE_LOCATIONS.slice(0, -1).includes(
    initStorageLocation,
  )
    ? initStorageLocation
    : initStorageLocation
      ? "기타"
      : "";
  const initStorageCustom =
    initStoragePreset === "기타" ? initStorageLocation : "";

  const [form, setForm] = useState({
    type: initialData?.type ?? "lost",
    title: initialData?.title ?? "",
    category: initialData?.category ?? "기타",
    location: initialData?.location ?? "",
    date: initialData?.date ?? new Date().toISOString().split("T")[0],
    description: initialData?.description ?? "",
    contact: initialData?.contact ?? "",
    anonymous: initialData?.anonymous ?? false,
  });
  const [storagePreset, setStoragePreset] = useState(initStoragePreset);
  const [storageCustom, setStorageCustom] = useState(initStorageCustom);
  const [pin, setPin] = useState(
    initialData?.pinX != null
      ? { x: initialData.pinX, y: initialData.pinY }
      : null,
  );
  const [showPinMap, setShowPinMap] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const mapRef = useRef(null)
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const processFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAiMessage("이미지 파일만 업로드할 수 있습니다.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAiMessage("파일 크기는 10MB 이하만 업로드할 수 있습니다.");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAiMessage("");
    setAnalyzing(true);
    try {
      const result = await analyzeItemImage(file);
      setForm((prev) => ({
        ...prev,
        title: result.title ? result.title.slice(0, LIMITS.title) : prev.title,
        category: result.category,
        description: result.description ? result.description.slice(0, LIMITS.description) : prev.description,
      }));
      setAiMessage("✨ AI가 정보를 자동으로 채웠어요. 확인 후 수정해주세요.");
    } catch {
      setAiMessage("이미지 분석에 실패했어요. 직접 입력해주세요.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleImage = (e) => {
    processFile(e.target.files[0]);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (analyzing) return;
    processFile(e.dataTransfer.files[0]);
  };

  const getStorageLocation = () =>
    storagePreset === "기타" ? storageCustom : storagePreset;

  const handleMapClick = (e) => {
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setPin({ x: parseFloat(x.toFixed(2)), y: parseFloat(y.toFixed(2)) });
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = "물품명을 입력해주세요";
    else if (form.title.length > LIMITS.title) errs.title = `물품명은 ${LIMITS.title}자 이내로 입력해주세요`;
    if (!form.location.trim())
      errs.location = `${form.type === "lost" ? "분실" : "습득"} 위치를 입력해주세요`;
    else if (form.location.length > LIMITS.location) errs.location = `위치는 ${LIMITS.location}자 이내로 입력해주세요`;
    if (!form.date) errs.date = "날짜를 선택해주세요";
    if (form.description.length > LIMITS.description) errs.description = `상세 설명은 ${LIMITS.description}자 이내로 입력해주세요`;
    if (form.contact.length > LIMITS.contact) errs.contact = `연락처는 ${LIMITS.contact}자 이내로 입력해주세요`;
    if (form.type === "found") {
      if (!storagePreset)
        errs.storageLocation = "현재 보관 위치를 선택해주세요";
      else if (storagePreset === "기타" && !storageCustom.trim())
        errs.storageLocation = "보관 위치를 입력해주세요";
      else if (storagePreset === "기타" && storageCustom.length > LIMITS.storageCustom)
        errs.storageLocation = `보관 위치는 ${LIMITS.storageCustom}자 이내로 입력해주세요`;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("필수 항목을 모두 입력해주세요.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const storageLocation = form.type === "found" ? getStorageLocation() : "";
      await onSubmit({
        ...form,
        storageLocation,
        pinX: pin?.x ?? null,
        pinY: pin?.y ?? null,
        imageFile,
      });
    } catch (err) {
      console.error("등록 실패:", err);
      setSubmitError(
        err?.message ?? "등록 중 오류가 발생했습니다. 다시 시도해주세요.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{initialData ? "게시글 수정" : "분실물 / 습득물 등록"}</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" id="type-label">유형 *</label>
              <div className="type-selector" role="group" aria-labelledby="type-label">
                <button
                  type="button"
                  className={`type-option ${form.type === "lost" ? "active lost" : ""}`}
                  onClick={() => set("type", "lost")}
                >
                  <span>😢</span>
                  <span>분실물</span>
                  <small>내가 잃어버렸어요</small>
                </button>
                <button
                  type="button"
                  className={`type-option ${form.type === "found" ? "active found" : ""}`}
                  onClick={() => set("type", "found")}
                >
                  <span>🙌</span>
                  <span>습득물</span>
                  <small>내가 주웠어요</small>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="item-photo">사진 (선택)</label>
              <p className="form-hint">
                사진을 올리면 AI가 물품명·카테고리·설명을 자동으로 채워드려요.
              </p>
              <input
                ref={fileInputRef}
                id="item-photo"
                type="file"
                accept="image/*"
                onChange={handleImage}
                className="form-file-hidden"
                disabled={analyzing}
              />
              <button
                type="button"
                className={`form-dropzone ${analyzing ? "disabled" : ""} ${dragging ? "dragging" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); if (!analyzing) setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                disabled={analyzing}
              >
                <span className="form-dropzone-icon">{dragging ? "📂" : "☁️"}</span>
                <span className="form-dropzone-main">
                  {dragging ? "여기에 놓으세요" : imageFile ? imageFile.name : "사진을 올려주세요"}
                </span>
                {!dragging && !imageFile && (
                  <span className="form-dropzone-sub">
                    <span className="file-btn-text-desktop">클릭하거나 드래그해서 추가</span>
                    <span className="file-btn-text-mobile">클릭해서 추가</span>
                  </span>
                )}
              </button>
              {imagePreview && (
                <div className="image-preview image-preview--relative">
                  <img
                    src={imagePreview}
                    alt="미리보기"
                    className={analyzing ? "image-preview__img--analyzing" : ""}
                  />
                  {analyzing && (
                    <div className="image-preview__overlay">
                      🔍 분석 중...
                    </div>
                  )}
                  {!analyzing && (
                    <button
                      type="button"
                      className="image-remove-btn"
                      onClick={() => {
                        URL.revokeObjectURL(imagePreview);
                        setImageFile(null);
                        setImagePreview(null);
                        setAiMessage("");
                      }}
                      aria-label="이미지 제거"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}
              {aiMessage && (
                <p className={`ai-message ${aiMessage.startsWith("✨") ? "ai-message--success" : "ai-message--error"}`}>
                  {aiMessage}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="item-title">물품명 *</label>
              <input
                id="item-title"
                className={`form-input ${errors.title ? "error" : ""}`}
                type="text"
                placeholder="예: 검정 우산, 에어팟 케이스"
                value={form.title}
                maxLength={LIMITS.title}
                onChange={(e) => set("title", e.target.value)}
              />
              <div className="char-count-row">
                {errors.title && <span className="form-error">{errors.title}</span>}
                <span className={`char-count ${form.title.length >= LIMITS.title ? "char-count-max" : ""}`}>{form.title.length}/{LIMITS.title}</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="item-category">카테고리</label>
              <select
                id="item-category"
                className="form-select"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="item-location">
                  {form.type === "lost" ? "분실 위치" : "습득 위치"} *
                </label>
                <input
                  id="item-location"
                  className={`form-input ${errors.location ? "error" : ""}`}
                  type="text"
                  placeholder="예: 3층 복도, 도서관"
                  value={form.location}
                  maxLength={LIMITS.location}
                  onChange={(e) => set("location", e.target.value)}
                />
                <div className="char-count-row">
                  {errors.location && <span className="form-error">{errors.location}</span>}
                  <span className={`char-count ${form.location.length >= LIMITS.location ? "char-count-max" : ""}`}>{form.location.length}/{LIMITS.location}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="item-date">날짜 *</label>
                <input
                  id="item-date"
                  className={`form-input ${errors.date ? "error" : ""}`}
                  type="date"
                  value={form.date}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(e) => set("date", e.target.value)}
                />
                {errors.date && (
                  <span className="form-error">{errors.date}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <button
                type="button"
                className="btn-pin-toggle"
                onClick={() => setShowPinMap((v) => !v)}
              >
                🗺️ 지도에서 위치 표시 {pin ? "✓" : "(선택)"}
              </button>
              {showPinMap && (
                <div className="pin-map-wrap">
                  <p className="form-hint">
                    배치도를 탭해서 위치를 표시하세요.
                  </p>
                  <div
                    className="pin-map-img-wrap"
                    ref={mapRef}
                    onClick={handleMapClick}
                  >
                    <img
                      src="/floorplan.png"
                      alt="배치도"
                      className="pin-map-img"
                      draggable={false}
                    />
                    {pin && (
                      <span
                        className="pin-marker pin-marker-new"
                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      >
                        📍
                      </span>
                    )}
                  </div>
                  {pin && (
                    <button
                      type="button"
                      className="btn-pin-clear"
                      onClick={() => setPin(null)}
                    >
                      핀 제거
                    </button>
                  )}
                </div>
              )}
            </div>

            {form.type === "found" && (
              <div className="form-group">
                <label className="form-label" htmlFor="item-storage">현재 보관 위치 *</label>
                <select
                  id="item-storage"
                  className={`form-select ${errors.storageLocation ? "error" : ""}`}
                  value={storagePreset}
                  onChange={(e) => {
                    setStoragePreset(e.target.value);
                    if (errors.storageLocation)
                      setErrors((prev) => ({ ...prev, storageLocation: "" }));
                  }}
                >
                  <option value="">선택해주세요</option>
                  {STORAGE_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                {storagePreset === "기타" && (
                  <>
                    <input
                      className={`form-input ${errors.storageLocation ? "error" : ""}`}
                      style={{ marginTop: 8 }}
                      type="text"
                      placeholder="보관 위치를 직접 입력해주세요"
                      value={storageCustom}
                      maxLength={LIMITS.storageCustom}
                      onChange={(e) => {
                        setStorageCustom(e.target.value);
                        if (errors.storageLocation)
                          setErrors((prev) => ({ ...prev, storageLocation: "" }));
                      }}
                    />
                    <div className="char-count-row">
                      <span className={`char-count ${storageCustom.length >= LIMITS.storageCustom ? "char-count-max" : ""}`}>{storageCustom.length}/{LIMITS.storageCustom}</span>
                    </div>
                  </>
                )}
                {errors.storageLocation && (
                  <span className="form-error">{errors.storageLocation}</span>
                )}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="item-description">상세 설명</label>
              <textarea
                id="item-description"
                className="form-textarea"
                rows={3}
                placeholder="색상, 특징, 브랜드 등 자세히 적어주세요"
                value={form.description}
                maxLength={LIMITS.description}
                onChange={(e) => set("description", e.target.value)}
              />
              <div className="char-count-row">
                {errors.description && <span className="form-error">{errors.description}</span>}
                <span className={`char-count ${form.description.length >= LIMITS.description ? "char-count-max" : ""}`}>{form.description.length}/{LIMITS.description}</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="item-contact">연락처 (선택)</label>
              <input
                id="item-contact"
                className={`form-input ${errors.contact ? "error" : ""}`}
                type="text"
                placeholder="예: 2학년 3반 홍길동, 010-0000-0000"
                value={form.contact}
                maxLength={LIMITS.contact}
                onChange={(e) => set("contact", e.target.value)}
              />
              <div className="char-count-row">
                {errors.contact && <span className="form-error">{errors.contact}</span>}
                <span className={`char-count ${form.contact.length >= LIMITS.contact ? "char-count-max" : ""}`}>{form.contact.length}/{LIMITS.contact}</span>
              </div>
              {form.anonymous && (
                <p className="anon-field-hint">
                  익명 등록 시에는 연락처에 이름·학번 등 신원이 드러나는 정보 대신, 오픈채팅 링크처럼 익명으로 연락받을 수단을 적는 것을 권장해요.
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="anon-toggle">
                <input
                  type="checkbox"
                  checked={form.anonymous}
                  onChange={(e) => set("anonymous", e.target.checked)}
                />
                <span>익명으로 등록하기</span>
              </label>
              {form.anonymous && (
                <p className="anon-notice">
                  ⚠️ 익명으로 등록해도 학교 계정으로 작성 기록이 남아 관리자가 작성자를 확인할 수 있습니다.
                  욕설·비방·허위 내용을 작성하면 게시글이 삭제되고 조치될 수 있어요.
                </p>
              )}
            </div>
          </div>

          {submitError && <div className="submit-error">{submitError}</div>}
          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              취소
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? initialData
                  ? "수정 중..."
                  : "등록 중..."
                : initialData
                  ? "수정하기"
                  : "등록하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
