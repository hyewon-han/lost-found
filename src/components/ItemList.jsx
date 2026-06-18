import ItemCard from './ItemCard'

export default function ItemList({
  loading, filteredItems, hasMore, loadingMore,
  sentinelRef, items, onClickItem, onRegister,
}) {
  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <p>불러오는 중...</p>
      </div>
    )
  }

  if (filteredItems.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔍</div>
        <p className="empty-title">등록된 항목이 없습니다</p>
        <p className="empty-sub">검색 조건을 변경하거나 새로운 분실물을 등록해보세요.</p>
        <button className="btn-primary" onClick={onRegister}>등록하기</button>
      </div>
    )
  }

  return (
    <>
      <div className="item-grid">
        {filteredItems.map((item) => (
          <ItemCard key={item.id} item={item} onClick={() => onClickItem(item)} />
        ))}
      </div>
      {hasMore && <div ref={sentinelRef} style={{ height: 1 }} />}
      {loadingMore && <div className="loading-more"><div className="spinner" /></div>}
      {!hasMore && items.length >= 20 && (
        <p className="all-loaded">모든 게시글을 불러왔습니다</p>
      )}
    </>
  )
}
