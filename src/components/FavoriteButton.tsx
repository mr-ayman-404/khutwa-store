import { useFavourites } from '../contexts/FavoriteContext';
import { useLang } from '../i18n/LangContext';
import { HeartIcon } from './Icons';

/**
 * KHUTWA favourite heart (v7) — line-art vector heart with heartbeat pulse.
 */
export interface FavoriteButtonProps {
  shoeId: string;
  addedLabel?: string;
  removedLabel?: string;
  className?: string;
}

export function FavoriteButton({ shoeId, addedLabel, removedLabel, className }: FavoriteButtonProps) {
  const { isFavourite, toggleFavourite } = useFavourites();
  const { lang } = useLang();
  const active = isFavourite(shoeId);

  const label = active
    ? (removedLabel ?? (lang === 'ar' ? 'إزالة من المفضلة' : 'Remove from favourites'))
    : (addedLabel ?? (lang === 'ar' ? 'إضافة إلى المفضلة' : 'Add to favourites'));

  return (
    <button
      type="button"
      className={`fav-btn${className ? ` ${className}` : ''}${active ? ' is-active' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        toggleFavourite(shoeId);
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
    >
      <HeartIcon size={17} filled={active} className="fav-heart" />
    </button>
  );
}
