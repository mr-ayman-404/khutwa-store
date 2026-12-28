import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { FavoriteButton } from '../components/FavoriteButton';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import {
  CheckIcon,
  HeartIcon,
  ShoppingBagIcon,
  WhatsAppIcon,
} from '../components/Icons';
import { Interactive360Stage } from '../components/Interactive360Stage';
import type { StudioView } from '../components/Interactive360Stage';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { WHATSAPP_NUMBER } from '../config/store';
import { useCart } from '../contexts/CartContext';
import { useFavourites } from '../contexts/FavoriteContext';
import { useProducts } from '../contexts/ProductsContext';
import type { ShoeProduct } from '../data/types';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { useLang } from '../i18n/LangContext';
import { buildWhatsAppOrderUrl } from '../lib/whatsapp';
import '../styles/product-compact-card.css';

const Shoe3DViewer = lazy(() =>
  import('../components/Shoe3DViewer').then((m) => ({ default: m.Shoe3DViewer })),
);

interface ProductDetailProps {
  shoe: ShoeProduct;
  onBack: () => void;
  onSelectCategory?: (category: string) => void;
  onSelectGender?: (gender: ShoeProduct['gender']) => void;
  onOpenIdentity: () => void;
}

interface UserReview {
  id: string;
  rating: number;
  name: string;
  comment: string;
  date: string;
}

const ANGLE_GALLERY: readonly { view: StudioView; ar: string; en: string }[] = [
  { view: 'profile', ar: 'من الجانب', en: 'Side' },
  { view: 'front', ar: 'من الأمام', en: 'Front' },
  { view: 'right', ar: 'من اليمين', en: 'Right' },
  { view: 'top', ar: 'من الأعلى', en: 'Top' },
  { view: 'sole', ar: 'من الأسفل', en: 'Sole' },
  { view: 'rear', ar: 'من الخلف', en: 'Rear' },
];

interface ExtraOption {
  title: string;
  values: string[];
}

interface DetailedSpecs {
  outerMaterial?: string;
  soleMaterial?: string;
  closureType?: string;
  specialFeatures?: string;
  waterResistance?: string;
  cushioningLevel?: string;
}

const DETAILED_SPEC_LABELS: readonly { key: keyof DetailedSpecs; ar: string; en: string }[] = [
  { key: 'outerMaterial', ar: 'المادة الخارجية', en: 'Outer Material' },
  { key: 'soleMaterial', ar: 'مادة النعل', en: 'Sole Material' },
  { key: 'closureType', ar: 'نوع الإغلاق', en: 'Closure Type' },
  { key: 'specialFeatures', ar: 'الميزات الخاصة', en: 'Special Features' },
  { key: 'waterResistance', ar: 'مقاومة الماء', en: 'Water Resistance' },
  { key: 'cushioningLevel', ar: 'مستوى التبطين', en: 'Cushioning Level' },
];

/** Strip trailing embedded colour code from SKU (e.g. KH-101-HNY -> KH-101) */
function cleanModelSku(sku: string): string {
  const parts = sku.trim().split('-');
  if (parts.length >= 3 && /^[A-Za-z]{2,4}$/.test(parts[parts.length - 1])) {
    return parts.slice(0, -1).join('-');
  }
  return sku.trim();
}

const PREFERRED_SIZE_KEY = 'khutwa-preferred-size';

function reviewsStorageKey(shoeId: string): string {
  return `khutwa-reviews-${shoeId}`;
}

function readStoredReviews(shoeId: string): UserReview[] {
  try {
    const raw = localStorage.getItem(reviewsStorageKey(shoeId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readPreferredSize(): number | null {
  try {
    const raw = localStorage.getItem(PREFERRED_SIZE_KEY);
    const num = raw ? Number(raw) : NaN;
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

export function ProductDetail({
  shoe,
  onBack,
  onSelectCategory,
  onSelectGender,
  onOpenIdentity,
}: ProductDetailProps) {
  const { lang, t } = useLang();
  const isAr = lang === 'ar';
  const p = t.product;
  const { addItem } = useCart();
  const { isFavourite, toggleFavourite } = useFavourites();

  const [activeColourIdx, setActiveColourIdx] = useState(0);
  const [activeThumbIdx, setActiveThumbIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number | null>(() => {
    const saved = readPreferredSize();
    if (saved === null) return null;
    const match = shoe.sizes.find((s) => s.eu === saved && s.available);
    return match ? match.eu : null;
  });
  const [sizeUsedSaved, setSizeUsedSaved] = useState<boolean>(() => {
    const saved = readPreferredSize();
    return saved !== null && shoe.sizes.some((s) => s.eu === saved && s.available);
  });
  const [notifySize, setNotifySize] = useState<number | null>(null);
  const [notifySubmitted, setNotifySubmitted] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [viewer3dOpen, setViewer3dOpen] = useState(false);
  const [sweepTrigger, setSweepTrigger] = useState(0);
  const [sizeWarning, setSizeWarning] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Interactive ratings & reviews state (persisted in localStorage per product)
  const [userReviews, setUserReviews] = useState<UserReview[]>(() => readStoredReviews(shoe.id));
  const [draftRating, setDraftRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [draftName, setDraftName] = useState('');
  const [draftComment, setDraftComment] = useState('');
  const [reviewSavedMsg, setReviewSavedMsg] = useState(false);

  const stageSectionRef = useRef<HTMLElement>(null);
  const reviewsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setUserReviews(readStoredReviews(shoe.id));
    setDraftRating(0);
    setHoverRating(0);
    setDraftComment('');
    setReviewSavedMsg(false);
  }, [shoe.id]);

  useScrollReveal([shoe.id, lang]);

  const activeColour = shoe.colours[activeColourIdx] ?? shoe.colours[0];
  const isFallbackColourImage =
    activeColourIdx > 0 && activeColour.images.side === shoe.colours[0]?.images.side;
  const getAngleSrc = (view: StudioView): string | undefined => {
    const raw =
      view === 'profile'
        ? activeColour.images.side
        : view === 'front'
          ? activeColour.images.front
          : view === 'right'
            ? activeColour.images.right
            : view === 'top'
              ? activeColour.images.top
              : view === 'sole'
                ? activeColour.images.sole
                : view === 'rear'
                  ? activeColour.images.rear
                  : undefined;
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    return trimmed.length > 0 ? trimmed : undefined;
  };
  const availableAngles = ANGLE_GALLERY.map((angle) => ({
    ...angle,
    src: getAngleSrc(angle.view),
  })).filter((angle): angle is (typeof ANGLE_GALLERY)[number] & { src: string } =>
    Boolean(angle.src),
  );
  const safeThumbIdx = activeThumbIdx < availableAngles.length ? activeThumbIdx : 0;
  const activeAngle = availableAngles[safeThumbIdx] ?? ANGLE_GALLERY[0];
  const isFav = isFavourite(shoe.id);
  const formattedPrice = shoe.priceSar.toLocaleString('en-US');
  const hasDiscount = Boolean(shoe.oldPriceSar && shoe.oldPriceSar > shoe.priceSar);
  const discountPct =
    hasDiscount && shoe.oldPriceSar
      ? Math.round(((shoe.oldPriceSar - shoe.priceSar) / shoe.oldPriceSar) * 100)
      : 0;

  const totalReviewCount = shoe.reviewCount + userReviews.length;
  const userRatingSum = userReviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRating =
    totalReviewCount > 0
      ? (shoe.rating * shoe.reviewCount + userRatingSum) / totalReviewCount
      : shoe.rating;

  const fitShort =
    shoe.fit === 'small'
      ? isAr ? 'يميل للأصغر' : 'Runs small'
      : shoe.fit === 'large'
        ? isAr ? 'يميل للأكبر' : 'Runs large'
        : isAr ? 'مناسب تمامًا' : 'True to size';

  const extraOptions: ExtraOption[] = Array.isArray(
    (shoe as ShoeProduct & { extraOptions?: ExtraOption[] }).extraOptions,
  )
    ? ((shoe as ShoeProduct & { extraOptions?: ExtraOption[] }).extraOptions ?? []).filter(
        (opt) => opt.title?.trim() && Array.isArray(opt.values) && opt.values.length > 0,
      )
    : [];
  const rawHighlights = (shoe as ShoeProduct & { highlights?: string[] }).highlights;
  const highlights = Array.isArray(rawHighlights)
    ? rawHighlights.map((h) => h.trim()).filter(Boolean)
    : [];
  const rawSpecs = (shoe as ShoeProduct & { detailedSpecs?: DetailedSpecs }).detailedSpecs;
  const baseSpecRows = rawSpecs
    ? DETAILED_SPEC_LABELS.map((item) => ({
        label: item[lang],
        value: (rawSpecs[item.key] ?? '').trim(),
      })).filter((row) => row.value.length > 0)
    : [];
  const customSpecRows = extraOptions.map((opt) => ({
    label: opt.title.trim(),
    value: opt.values.map((v) => v.trim()).filter(Boolean).join(isAr ? '، ' : ', '),
  })).filter((row) => row.label.length > 0 && row.value.length > 0);
  const specRows = [...baseSpecRows, ...customSpecRows];
  const hasDetailsSection = highlights.length > 0 || specRows.length > 0;
  const cleanSku = cleanModelSku(activeColour.sku);
  const typeParts = shoe.typeLabel[lang].split('·').map((s) => s.trim());
  const shortMaterial = typeParts[1] ?? shoe.material[lang];
  const genderLabelMap: Record<ShoeProduct['gender'], { ar: string; en: string }> = {
    men: { ar: 'رجالي', en: 'Men' },
    women: { ar: 'نسائي', en: 'Women' },
    kids: { ar: 'أطفال', en: 'Kids' },
    unisex: { ar: 'للجنسين', en: 'Unisex' },
  };
  const genderLabel = genderLabelMap[shoe.gender]?.[lang] ?? shoe.gender;

  const { brandName, categoryName } = useProducts();
  const brandLabel = brandName(shoe.brand, lang);
  const categoryLabel = categoryName(shoe.category, lang);

  const handleSelectThumb = (idx: number) => {
    setActiveThumbIdx(idx);
  };

  const handleSelectColour = (colourIdx: number) => {
    setActiveColourIdx(colourIdx);
    setActiveThumbIdx(0);
  };

  const handleSelectSize = (eu: number, available: boolean) => {
    if (!available) {
      setNotifySize(eu);
      setNotifySubmitted(false);
      return;
    }
    setNotifySize(null);
    setSelectedSize(eu);
    setSizeUsedSaved(false);
    setSizeWarning(false);
    try {
      localStorage.setItem(PREFERRED_SIZE_KEY, String(eu));
    } catch {
      /* ignore private mode */
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = shoe.name[lang];
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
    } catch {
      /* user cancelled share */
    }
  };

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (draftRating < 1) return;
    const newReview: UserReview = {
      id: `${Date.now()}`,
      rating: draftRating,
      name: draftName.trim() || (isAr ? 'عميل خطوة' : 'Khutwa Customer'),
      comment: draftComment.trim(),
      date: new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };
    const next = [newReview, ...userReviews];
    setUserReviews(next);
    try {
      localStorage.setItem(reviewsStorageKey(shoe.id), JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
    setDraftRating(0);
    setHoverRating(0);
    setDraftComment('');
    setReviewSavedMsg(true);
    setTimeout(() => setReviewSavedMsg(false), 2600);
  };

  const handleJumpToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNotifyWhatsApp = () => {
    if (notifySize === null) return;
    const msg = isAr
      ? `مرحبًا، أرجو إبلاغي عند توفر المقاس ${notifySize} (EU) لحذاء «${shoe.name.ar}» بلون «${activeColour.name.ar}».`
      : `Hello, please notify me when size ${notifySize} (EU) is back in stock for "${shoe.name.en}" in "${activeColour.name.en}".`;
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer',
    );
    setNotifySubmitted(true);
  };

  const handleRotate360Click = () => {
    stageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setSweepTrigger((n) => n + 1);
  };

  const handleAddToCart = () => {
    if (selectedSize === null) {
      setSizeWarning(true);
      return;
    }
    setSizeWarning(false);
    addItem(shoe, activeColour.id, selectedSize);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleOrderClick = () => {
    if (selectedSize === null) {
      setSizeWarning(true);
      return;
    }
    setSizeWarning(false);
    const url = buildWhatsAppOrderUrl({ lang, shoe, colour: activeColour, sizeEu: selectedSize });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const shownStars = hoverRating || draftRating;

  return (
    <div className="page">
      {/* Clean Header without the bulky "Back to collection" pill */}
      <Header onBrandClick={onBack} />

      <main className="pdp-compact-main">
        <div className="pdp-compact-grid">
          {/* Gallery: Full-width Frosted Capsule Breadcrumb + Interactive 360° Stage + Thumbnails */}
          <section
            ref={stageSectionRef}
            className="pdp-compact-gallery"
            aria-label={shoe.name[lang]}
          >
            <nav className="pdp-breadcrumb-capsule" aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'}>
              <button type="button" className="pdp-crumb-item" onClick={onBack}>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
              </button>

              <svg
                className="pdp-crumb-chevron"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={isAr ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
              </svg>

              <button
                type="button"
                className="pdp-crumb-item"
                onClick={() => (onSelectGender ? onSelectGender(shoe.gender) : onBack())}
              >
                {genderLabel}
              </button>

              <svg
                className="pdp-crumb-chevron"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={isAr ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
              </svg>

              <button
                type="button"
                className="pdp-crumb-item"
                onClick={() => (onSelectCategory ? onSelectCategory(shoe.category) : onBack())}
              >
                {categoryLabel}
              </button>

              <svg
                className="pdp-crumb-chevron"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={isAr ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
              </svg>

              <span className="pdp-crumb-active">{shoe.name[lang]}</span>
            </nav>

            <div className="product-stage-wrap">
              <div className="pdp-stage-actions">
                <FavoriteButton shoeId={shoe.id} />
                <button
                  type="button"
                  className={`pdp-stage-share${shareCopied ? ' is-copied' : ''}`}
                  onClick={handleShare}
                  aria-label={isAr ? 'مشاركة المنتج' : 'Share product'}
                  title={shareCopied ? (isAr ? 'تم نسخ الرابط' : 'Link copied') : (isAr ? 'مشاركة' : 'Share')}
                >
                  {shareCopied ? (
                    <CheckIcon size={16} />
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                  )}
                </button>
              </div>
              <Interactive360Stage
                shoeName={shoe.name[lang]}
                activeColour={activeColour}
                activeView={activeAngle.view}
                viewLabel={activeColour.name[lang]}
                sweepTrigger={sweepTrigger}
              />
            </div>

            {availableAngles.length > 1 && (
              <div
                className="thumb-strip pdp-thumb-strip"
                role="group"
                aria-label={p.thumbnailsLabel}
              >
                {availableAngles.map((angle, idx) => {
                  const isActive = idx === safeThumbIdx;
                  return (
                    <button
                      key={angle.view}
                      type="button"
                      className={`thumb-btn thumb-btn-labeled pdp-thumb-only${isActive ? ' is-active' : ''}`}
                      onClick={() => handleSelectThumb(idx)}
                      aria-pressed={isActive}
                      aria-label={`${angle[lang]} — ${activeColour.name[lang]}`}
                    >
                      <span className="thumb-img-box">
                        <img
                          src={angle.src}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="thumb-img is-real-photo"
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Refined Compact Card */}
          <section
            className="pdp-compact-card"
            aria-labelledby="pdp-title"
            data-reveal
            style={{ '--reveal-i': 0 } as CSSProperties}
          >
            {/* Clean pure typographic header (brand & category live inside the spec table) */}
            <div className="pdp-compact-head">
              {shoe.isNew && (
                <p className="pdp-compact-eyebrow">
                  <span className="pdp-new-badge">{isAr ? 'جديد' : 'NEW'}</span>
                </p>
              )}
              <h1 id="pdp-title" className="pdp-compact-title">{shoe.name[lang]}</h1>
            </div>

            {/* Price + Clickable Rating Trigger */}
            <div className="pdp-price-line tnums">
              <div className="pdp-price-cluster">
                <span className="pdp-price-main">
                  <bdi>{formattedPrice}</bdi>
                  <bdi className="pdp-price-currency">{t.home.currency}</bdi>
                </span>
                {hasDiscount && shoe.oldPriceSar && (
                  <>
                    <span className="pdp-old-price">
                      <bdi>{shoe.oldPriceSar.toLocaleString('en-US')}</bdi>
                    </span>
                    <span className="pdp-sale-tag">
                      <bdi dir="ltr">-{discountPct}%</bdi>
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                className="pdp-rating-trigger"
                onClick={handleJumpToReviews}
                aria-label={isAr ? 'الانتقال إلى التقييمات وإضافة تقييم' : 'Jump to ratings and write a review'}
              >
                <span className="pdp-rating-star" aria-hidden="true">★</span>
                <strong>{averageRating.toFixed(1)}</strong>
                <span>({totalReviewCount})</span>
              </button>
            </div>

            {/* Hairline 3×2 Architectural Spec Ledger (Brand, Category, Material, Origin, Fit, SKU) */}
            <div className="pdp-spec-ledger">
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'الماركة' : 'Brand'}</span>
                <span className="pdp-ledger-val">{brandLabel}</span>
              </div>
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'التصنيف' : 'Category'}</span>
                <span className="pdp-ledger-val">{categoryLabel}</span>
              </div>
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'الخامة' : 'Material'}</span>
                <span className="pdp-ledger-val pdp-ledger-val--wrap">{shortMaterial}</span>
              </div>
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'الصناعة' : 'Origin'}</span>
                <span className="pdp-ledger-val">{shoe.origin[lang]}</span>
              </div>
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'الملاءمة' : 'Fit'}</span>
                <span className="pdp-ledger-val">{fitShort}</span>
              </div>
              <div className="pdp-ledger-cell">
                <span className="pdp-ledger-label">{isAr ? 'رمز الموديل' : 'SKU'}</span>
                <span className="pdp-ledger-val tnums">
                  <bdi dir="ltr">{cleanSku}</bdi>
                </span>
              </div>
            </div>

            {/* Colour Swatches */}
            <div className="pdp-section">
              <div className="pdp-section-head">
                <span className="pdp-section-title-group">
                  <span>
                    {p.colourLabel}: <strong>{activeColour.name[lang]}</strong>
                  </span>
                  {isFallbackColourImage && (
                    <span className="pdp-saved-note">
                      · {isAr ? 'الصورة للون الأساسي' : 'Photo shows primary colour'}
                    </span>
                  )}
                </span>
              </div>
              <div className="pdp-swatches" role="group" aria-label={p.colourLabel}>
                {shoe.colours.map((colour, idx) => {
                  const isSelected = idx === activeColourIdx;
                  return (
                    <button
                      key={colour.id}
                      type="button"
                      className="pdp-swatch"
                      style={{ background: colour.hex }}
                      onClick={() => handleSelectColour(idx)}
                      aria-pressed={isSelected}
                      aria-label={colour.name[lang]}
                      title={colour.name[lang]}
                    />
                  );
                })}
              </div>
            </div>

            {/* Balanced 4×2 Size Grid (no orphan pill) */}
            <div className="pdp-section">
              <div className="pdp-section-head">
                <span className="pdp-section-title-group">
                  <span>
                    {p.sizeLabel}:{' '}
                    <strong className="tnums">
                      {selectedSize !== null ? selectedSize : p.sizePlaceholder}
                    </strong>
                  </span>
                  {sizeUsedSaved && selectedSize !== null && (
                    <span className="pdp-saved-note">
                      · {isAr ? 'مقاسك المحفوظ' : 'Saved size'}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => setSizeGuideOpen(true)}
                >
                  {p.sizeGuideLink}
                </button>
              </div>

              <div className="pdp-size-grid" role="group" aria-label={p.sizeLabel}>
                {shoe.sizes.map((item) => {
                  const isSelected = selectedSize === item.eu;
                  return (
                    <button
                      key={item.eu}
                      type="button"
                      className={`pdp-size-pill tnums${isSelected ? ' is-selected' : ''}${!item.available ? ' is-unavailable' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectSize(item.eu, item.available)}
                      title={
                        !item.available
                          ? isAr ? 'اضغط لتفعيل تنبيه التوفر' : 'Tap for restock alert'
                          : undefined
                      }
                    >
                      {item.eu}
                    </button>
                  );
                })}
              </div>

              {notifySize !== null && (
                <div className="notify-box" role="status">
                  <p className="notify-box-text">
                    {notifySubmitted
                      ? isAr
                        ? `تم فتح طلب تنبيه للمقاس ${notifySize} EU عبر واتساب.`
                        : `Restock alert opened for size ${notifySize} EU on WhatsApp.`
                      : isAr
                        ? `المقاس ${notifySize} EU غير متوفر حالياً — هل ترغب في إشعارك فور توفره؟`
                        : `Size ${notifySize} EU is currently out of stock — want a restock alert?`}
                  </p>
                  <button
                    type="button"
                    className="btn-pill notify-box-btn"
                    onClick={handleNotifyWhatsApp}
                  >
                    <WhatsAppIcon size={15} />
                    <span>{isAr ? 'أبلغني عند التوفر' : 'Notify me'}</span>
                  </button>
                </div>
              )}
            </div>

            {sizeWarning && (
              <p className="inline-hint is-warning" role="alert">{p.sizePrompt}</p>
            )}

            {/* Primary CTA + Calm Favourite Button */}
            <div className="pdp-cta-row">
              <button
                type="button"
                className={`pdp-bag-cta${addedFeedback ? ' is-added' : ''}`}
                onClick={handleAddToCart}
              >
                {addedFeedback ? <CheckIcon size={17} /> : <ShoppingBagIcon size={17} />}
                <span>
                  {addedFeedback
                    ? isAr ? 'تمت الإضافة إلى الحقيبة' : 'Added to bag'
                    : isAr ? 'أضف إلى الحقيبة' : 'Add to bag'}
                </span>
              </button>

              <button
                type="button"
                className={`pdp-fav-circle${isFav ? ' is-active' : ''}`}
                onClick={() => toggleFavourite(shoe.id)}
                aria-pressed={isFav}
                aria-label={isFav ? (isAr ? 'إزالة من المفضلة' : 'Remove from wishlist') : (isAr ? 'إضافة للمفضلة' : 'Add to wishlist')}
                title={isFav ? (isAr ? 'في المفضلة' : 'Saved') : (isAr ? 'المفضلة' : 'Wishlist')}
              >
                <HeartIcon size={18} filled={isFav} />
              </button>
            </div>

            {/* Dedicated Refined WhatsApp Order Button */}
            <button type="button" className="pdp-wa-btn" onClick={handleOrderClick}>
              <WhatsAppIcon size={16} />
              <span>{isAr ? 'اطلب مباشرة عبر واتساب' : 'Order via WhatsApp'}</span>
            </button>

            {/* Quiet Centered Trust Line */}
            <p className="pdp-trust-line">
              {isAr
                ? 'جودة مضمونة · معاينة قبل الاستلام · توصيل سريع'
                : 'Quality assured · Inspect on delivery · Fast shipping'}
            </p>

            {/* Collapsible Description & Material */}
            <details className="pdp-details-acc">
              <summary>{isAr ? 'عن التصميم والخامات' : 'About design & materials'}</summary>
              <p className="pdp-details-body">{shoe.description[lang]}</p>
              <p className="pdp-details-material">{shoe.material[lang]}</p>
            </details>
          </section>
        </div>

        {/* Optional Product Highlights & Two-Column Specs Table */}
        {hasDetailsSection && (
          <section
            className="pdp-extra-details-section"
            aria-labelledby="pdp-specs-details-heading"
            data-reveal
            style={{ '--reveal-i': 1 } as CSSProperties}
          >
            <div className="pdp-reviews-head">
              <h2 id="pdp-specs-details-heading" className="pdp-reviews-title">
                {isAr ? 'تفاصيل المنتج والمواصفات' : 'Product Details & Specifications'}
              </h2>
            </div>

            {highlights.length > 0 && (
              <div className="pdp-highlights-block">
                <h3 className="pdp-sub-heading">{isAr ? 'أهم المميزات' : 'Key Highlights'}</h3>
                <ul className="pdp-highlights-list">
                  {highlights.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {specRows.length > 0 && (
              <div className="pdp-specs-table-wrap">
                <table className="pdp-specs-table">
                  <tbody>
                    {specRows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        <td>{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Interactive Rating & Reviews Section */}
        <section
          ref={reviewsRef}
          className="pdp-reviews-section"
          aria-labelledby="pdp-reviews-heading"
          data-reveal
          style={{ '--reveal-i': 1 } as CSSProperties}
        >
          <div className="pdp-reviews-head">
            <h2 id="pdp-reviews-heading" className="pdp-reviews-title">
              {isAr ? 'التقييمات والآراء' : 'Ratings & Reviews'}
            </h2>
            <div className="pdp-reviews-summary tnums">
              <span className="pdp-rating-star" aria-hidden="true">★</span>
              <strong>{averageRating.toFixed(1)}</strong>
              <span>({totalReviewCount} {isAr ? 'تقييم' : 'reviews'})</span>
            </div>
          </div>

          <form className="pdp-review-form" onSubmit={handleSubmitReview}>
            <div
              className="pdp-star-picker"
              role="group"
              aria-label={isAr ? 'اختر تقييمك من 1 إلى 5 نجوم' : 'Choose your rating from 1 to 5 stars'}
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`pdp-star-btn${star <= shownStars ? ' is-filled' : ''}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onClick={() => setDraftRating(star)}
                  aria-label={`${star} / 5`}
                  aria-pressed={draftRating === star}
                >
                  ★
                </button>
              ))}
            </div>

            <div className="pdp-review-inputs">
              <input
                type="text"
                className="pdp-input"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={isAr ? 'الاسم (اختياري)' : 'Your name (optional)'}
              />
              <input
                type="text"
                className="pdp-input"
                value={draftComment}
                onChange={(e) => setDraftComment(e.target.value)}
                placeholder={isAr ? 'شاركنا رأيك في الراحة والخامة...' : 'Share your thoughts on comfort & quality...'}
              />
            </div>

            <div className="pdp-review-submit-row">
              <button
                type="submit"
                className="pdp-review-submit"
                disabled={draftRating < 1}
              >
                {isAr ? 'إرسال التقييم' : 'Submit review'}
              </button>
              {reviewSavedMsg && (
                <span className="pdp-review-saved">
                  {isAr ? 'شكرًا لك — تم حفظ تقييمك.' : 'Thank you — your review has been saved.'}
                </span>
              )}
            </div>
          </form>

          {userReviews.length > 0 && (
            <div className="pdp-reviews-list">
              {userReviews.map((r) => (
                <article key={r.id} className="pdp-review-item">
                  <div className="pdp-review-item-head">
                    <strong>{r.name}</strong>
                    <span className="tnums" style={{ color: '#D49B35' }}>
                      {'★'.repeat(r.rating)}
                      <span style={{ color: '#ABA599', marginInlineStart: 8, fontSize: 11 }}>
                        {r.date}
                      </span>
                    </span>
                  </div>
                  {r.comment && <p className="pdp-review-item-comment">{r.comment}</p>}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 3D / 360° Interaction Panel */}
        <section
          className="product-3d-card"
          aria-labelledby="view3d-heading"
          data-reveal
          style={{ '--reveal-i': 2 } as CSSProperties}
        >
          <div className="product-3d-copy">
            <h2 id="view3d-heading" className="product-3d-title">{p.view3dTitle}</h2>
            <p className="product-3d-subtitle">{p.view3dSubtitle}</p>
          </div>
          <div className="product-3d-actions">
            <button type="button" className="btn-pill" onClick={handleRotate360Click}>
              {p.rotate360Btn}
            </button>
            <button type="button" className="btn-pill" onClick={() => setViewer3dOpen(true)}>
              {p.view3dBtn}
            </button>
          </div>
        </section>
      </main>

      <Footer onOpenIdentity={onOpenIdentity} />

      <SizeGuideModal
        open={sizeGuideOpen}
        selectedEu={selectedSize}
        onClose={() => setSizeGuideOpen(false)}
      />

      {viewer3dOpen && (
        <Suspense fallback={null}>
          <Shoe3DViewer
            open={viewer3dOpen}
            shoe={shoe}
            activeColourIdx={activeColourIdx}
            onSelectColour={handleSelectColour}
            onClose={() => setViewer3dOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
