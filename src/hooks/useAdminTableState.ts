import { useDeferredValue, useEffect, useState } from "react";
import { useDebounce } from "./useDebounce";
import type { AdminSort } from "./useAdminFunctionality";
import { PAGE_SIZE } from "./useAdminFunctionality";

/**
 * Page / sort / search state for an admin table.
 * - Changing sort or search goes back to page 1.
 * - The query reads *deferred* values, so while the next page loads the
 *   current rows stay on screen (instead of the whole table being replaced
 *   by the Suspense fallback); `isStale` can dim them meanwhile.
 */
export function useAdminTableState(defaultSort: AdminSort = "date-desc") {
  const [page, setPage] = useState(1);
  const [sort, setSortState] = useState<AdminSort>(defaultSort);
  const [search, setSearchState] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const setSort = (value: AdminSort) => {
    setSortState(value);
    setPage(1);
  };
  const setSearch = (value: string) => {
    setSearchState(value);
  };
  // reset to the first page once the (debounced) search actually changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const query = {
    page: useDeferredValue(page),
    sort: useDeferredValue(sort),
    search: useDeferredValue(debouncedSearch),
  };
  const isStale =
    query.page !== page || query.sort !== sort || query.search !== debouncedSearch;

  /** Keeps the page in range, e.g. after deleting the last row of the last page. */
  const clampPage = (totalCount: number) => {
    const last = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    if (page > last) setPage(last);
  };

  return { page, setPage, sort, setSort, search, setSearch, query, isStale, clampPage };
}
