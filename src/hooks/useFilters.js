import { useState, useEffect } from "react"

export function useFilters(items, { user, hasMore, loadingMore, loading, onLoadMore }) {
  const [typeFilter, setTypeFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("active")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const filteredItems = items.filter((item) => {
    if (typeFilter === "mine") {
      if (!user || item.authorEmail !== user.email) return false
    } else if (typeFilter !== "all" && item.type !== typeFilter) return false
    if (categoryFilter !== "all" && item.category !== categoryFilter) return false
    if (statusFilter === "active" && item.resolved) return false
    if (statusFilter === "resolved" && !item.resolved) return false
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase()
      return (
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q)
      )
    }
    return true
  })

  useEffect(() => {
    if (filteredItems.length === 0 && hasMore && !loadingMore && !loading) {
      onLoadMore()
    }
  }, [filteredItems.length, hasMore, loadingMore, loading])

  return {
    typeFilter, setTypeFilter,
    categoryFilter, setCategoryFilter,
    statusFilter, setStatusFilter,
    search, setSearch,
    filteredItems,
  }
}
