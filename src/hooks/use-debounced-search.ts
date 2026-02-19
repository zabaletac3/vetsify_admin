import { useState, useEffect, useRef } from "react";
import { useDebounce } from "./use-debounce";

export function useDebouncedSearch(
  onSearch: (searchTerm: string) => void,
  delay: number = 300,
) {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, delay);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    onSearchRef.current(debouncedSearchTerm);
  }, [debouncedSearchTerm]);

  return {
    searchTerm,
    setSearchTerm,
  };
}
