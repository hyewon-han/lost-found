export default function FilterBar({
  typeFilter, setTypeFilter,
  categoryFilter, setCategoryFilter,
  statusFilter, setStatusFilter,
  search, setSearch,
  user, categories,
}) {
  return (
    <div className="filters">
      <div className="filter-tabs">
        {[
          { value: "all", label: "전체" },
          { value: "lost", label: "분실물" },
          { value: "found", label: "습득물" },
          ...(user ? [{ value: "mine", label: "내 글" }] : []),
        ].map(({ value, label }) => (
          <button
            key={value}
            className={`tab-btn ${typeFilter === value ? "active" : ""}`}
            onClick={() => setTypeFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="filter-controls">
        <select
          className="filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">모든 카테고리</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <div className="status-toggle">
          {[
            { value: "active", label: "진행 중" },
            { value: "all", label: "전체" },
            { value: "resolved", label: "해결됨" },
          ].map(({ value, label }) => (
            <button
              key={value}
              className={`toggle-btn ${statusFilter === value ? "active" : ""}`}
              onClick={() => setStatusFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <label htmlFor="item-search" className="sr-only">검색</label>
        <input
          id="item-search"
          className="search-input"
          type="text"
          placeholder="물품명, 장소로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
    </div>
  )
}
