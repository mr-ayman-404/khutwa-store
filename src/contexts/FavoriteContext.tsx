import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * KHUTWA favourites (v7) — the little heart on product cards.
 * A plain set of shoe ids, persisted in `localStorage` under `khutwa-favourites`.
 */

const STORAGE_KEY = 'khutwa-favourites';

function loadFavourites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export interface FavouriteContextValue {
  favouriteIds: readonly string[];
  count: number;
  isFavourite: (shoeId: string) => boolean;
  toggleFavourite: (shoeId: string) => void;
}

const FavouriteContext = createContext<FavouriteContextValue | null>(null);

export function FavouriteProvider({ children }: { children: ReactNode }) {
  const [favouriteIds, setFavouriteIds] = useState<string[]>(loadFavourites);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favouriteIds));
    } catch {
      /* private mode — session only */
    }
  }, [favouriteIds]);

  const toggleFavourite = useCallback((shoeId: string) => {
    setFavouriteIds((prev) =>
      prev.includes(shoeId) ? prev.filter((id) => id !== shoeId) : [...prev, shoeId],
    );
  }, []);

  const isFavourite = useCallback(
    (shoeId: string) => favouriteIds.includes(shoeId),
    [favouriteIds],
  );

  const count = favouriteIds.length;

  const value = useMemo<FavouriteContextValue>(
    () => ({ favouriteIds, count, isFavourite, toggleFavourite }),
    [favouriteIds, count, isFavourite, toggleFavourite],
  );

  return <FavouriteContext.Provider value={value}>{children}</FavouriteContext.Provider>;
}

export function useFavourites(): FavouriteContextValue {
  const ctx = useContext(FavouriteContext);
  if (!ctx) throw new Error('useFavourites must be used inside <FavouriteProvider>');
  return ctx;
}
