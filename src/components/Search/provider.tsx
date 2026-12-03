"use client";

import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { SearchSiteResponse, searchSite } from "@venuecms/sdk-next";
import {
  Dispatch,
  PropsWithChildren,
  SetStateAction,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useDebounce } from "use-debounce";

// Define the shape of the context value
interface SearchQueryContextType {
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  reset: () => void;
  isActive: boolean;
  setActive: Dispatch<SetStateAction<boolean>>;
}

// Create the context with a default value (or throw error in hook if not provided)
const SearchQueryContext = createContext<SearchQueryContextType | undefined>(
  undefined,
);

// Define the structure for empty results, useful as initialData for useQuery
export const emptyResults: SearchSiteResponse = {
  events: [] as SearchSiteResponse["events"],
  profiles: [] as SearchSiteResponse["profiles"],
  pages: [] as SearchSiteResponse["pages"],
  products: [] as SearchSiteResponse["products"],
};

/**
 * Provides the search query state (query string and setter) to its children.
 */
export const SearchProvider = ({ children }: PropsWithChildren) => {
  const [query, setQuery] = useState<string>("");
  const [isActive, setActive] = useState<boolean>(false);

  const reset = () => {
    setActive(false);
    setQuery("");
  };

  // Handle Escape key when the search is active
  const handleEsc = useCallback((event: KeyboardEvent) => {
    if (event?.key === "Escape") {
      reset();
    }
  }, []);

  useEffect(() => {
    // creates an event handler to handle the Esc key
    if (isActive) {
      document.addEventListener("keydown", handleEsc);
    } else {
      document.removeEventListener("keydown", handleEsc);
    }

    return () => {
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isActive]);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({ query, setQuery, isActive, setActive, reset }),
    [query, isActive],
  );

  return (
    <SearchQueryContext.Provider value={contextValue}>
      {children}
    </SearchQueryContext.Provider>
  );
};

/**
 * Hook to access the search query and its setter function.
 * Throws an error if used outside of a SearchProvider.
 */
export const useSearchQuery = (): SearchQueryContextType => {
  const context = useContext(SearchQueryContext);
  if (context === undefined) {
    throw new Error("useSearchQuery must be used within a SearchProvider");
  }
  return context;
};

/**
 * Hook to perform the search operation using React Query and Suspense.
 * Consumes the query from SearchQueryContext, handles debouncing,
 * fetching, caching, and provides results and status.
 * Designed to be used in components that will display search results.
 * @param debounceMs - Debounce delay in milliseconds (default: 500).
 * @param minQueryLength - Minimum query length to trigger search (default: 2).
 */
export const useSearchResults = (
  debounceMs: number = 500,
  minQueryLength: number = 2,
) => {
  // Get the raw query from the context
  const { query } = useSearchQuery();
  // Debounce the query value
  const [debouncedQuery] = useDebounce(query, debounceMs);

  // Determine if the debounced query is valid for searching
  const isQueryEnabled = debouncedQuery.trim().length >= minQueryLength;

  const {
    data: results,
    isFetching,
    isError,
    error,
  } = useSuspenseQuery<SearchSiteResponse, Error>({
    // Use the debounced query in the key
    queryKey: ["siteSearch", debouncedQuery],
    queryFn: async (): Promise<SearchSiteResponse> => {
      // Double-check enablement inside queryFn for safety, though 'enabled' handles this
      if (!isQueryEnabled) {
        // Should not happen if 'enabled' is working correctly, but good practice
        return emptyResults;
      }
      console.log("Fetching search results for:", debouncedQuery); // Added log
      const { data, error } = await searchSite({ query: debouncedQuery });
      if (error) {
        // Throw error to let React Query handle the error state
        console.error("Search failed:", error); // Log error
        throw new Error("Search failed");
      }

      return data ?? emptyResults;
    },
    // Keep data fresh for a short time, cache longer
    staleTime: 1000 * 60 * 1, // 1 minute (adjusted staleTime slightly for clarity)
    gcTime: 1000 * 60 * 15, // 15 minutes garbage collection
    // No search yet: the results are known to be empty, so the query has them
    // from the start rather than suspending for them. Suspending here would
    // leave every page's content waiting while the page hydrates; an update
    // that reaches it meanwhile (such as the site arriving in VenueContext)
    // makes React drop the server's HTML and mount the whole page again.
    initialData: isQueryEnabled ? undefined : emptyResults,
    // Keep previous data while fetching new results for smoother UX
    // keepPreviousData: true,
  });

  return {
    // The debounced query value used for the search
    debouncedQuery,
    // The search results, guaranteed to be defined due to initialData
    results: results as SearchSiteResponse,
    // Indicates background fetching (useful even with Suspense)
    isFetching,
    // Error status and object
    isError,
    error,
    // Expose whether the current debounced query is long enough to trigger a search
    isQueryEnabled,
  };
};

export default SearchQueryContext;
