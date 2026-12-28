import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BrandLogoMark, type BrandFilterKey } from '../components/BrandLogos';
import { HOUSE_BRAND_SLUG } from '../data/brands';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { CategoryDrawer } from '../components/CategoryDrawer';
import type { CategoryFilter, QuickCollection } from '../components/CategoryDrawer';
import { ChevronDownIcon, CloseIcon, SlidersIcon } from '../components/Icons';
import { ShoeCard } from '../components/ShoeCard';
import { useProducts } from '../contexts/ProductsContext';
import type { ShoeGender, ShoeProduct } from '../data/types';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { useLang } from '../i18n/LangContext';

interface HomeCatalogProps {
  activeCategory: CategoryFilter;
  activeGender?: 'all' | 'men' | 'women' | 'kids' | 'unisex';
  searchQuery: string;
  onCategoryChange: (category: CategoryFilter) => void;
  onGenderChange?: (gender: 'all' | 'men' | 'women' | 'kids' | 'unisex') => void;
  onSearchChange: (query: string) => void;
  onSelectShoe: (shoe: ShoeProduct) => void;
  onOpenIdentity: () => void;
  onOpenInterface: () => void;
}

type BrandFilter = BrandFilterKey;
type GenderFilter = 'all' | ShoeGender;
type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
type ColourGroup = 'all' | 'black' | 'brown' | 'sand' | 'grey' | 'ivory';

const CATEGORIES_ALL_OR_MEN: readonly CategoryFilter[] = [
  'all',
  'sandals',
  'formal',
  'casual',
  'sport',
  'medical',
  'boots',
];
const CATEGORIES_WOMEN: readonly CategoryFilter[] = [
  'all',
  'sandals',
  'formal',
  'casual',
  'sport',
  'medical',
];
const CATEGORIES_KIDS: readonly CategoryFilter[] = [
  'all',
  'sandals',
  'school',
  'casual',
  'sport',
  'medical',
];

function getCategoriesForGender(gender: GenderFilter): readonly CategoryFilter[] {
  if (gender === 'women') return CATEGORIES_WOMEN;
  if (gender === 'kids') return CATEGORIES_KIDS;
  return CATEGORIES_ALL_OR_MEN;
}

const BOOT_KEYWORDS: readonly string[] = [
  'بياده',
  'بيادات',
  'بسطار',
  'عسكري',
  'بوت',
  'boot',
  'boots',
  'combat',
  'military',
];

function isBootSearchToken(token: string): boolean {
  return BOOT_KEYWORDS.includes(token);
}

function shoeMatchesCategory(shoe: ShoeProduct, category: CategoryFilter, _gender: GenderFilter): boolean {
  if (category === 'all') return true;
  if (category === 'sandals') {
    return shoe.category === 'sandals' || shoe.category === 'eastern';
  }
  return shoe.category === category;
}
const GENDERS: readonly GenderFilter[] = ['all', 'men', 'women', 'kids'];
const EU_SIZES: readonly number[] = [39, 40, 41, 42, 43, 44, 45, 46];
const DISCOUNT_STEPS: readonly number[] = [0, 10, 15];
const MAX_PRICE_CEILING = 1800;

const COLOUR_OPTIONS: readonly { id: ColourGroup; hex: string; ar: string; en: string; keywords: readonly string[]; hexes: readonly string[] }[] = [
  { id: 'black', hex: '#1A1815', ar: 'أسود / فحمي', en: 'Black', keywords: ['اسود', 'فحمي', 'black', 'charcoal', 'obsidian'], hexes: ['#1a1a1a', '#000000', '#1a1815'] },
  { id: 'brown', hex: '#6E4730', ar: 'بني / عسلي', en: 'Brown', keywords: ['بني', 'عسلي', 'جملي', 'اسبريسو', 'قهوه', 'نحاسي', 'برونزي', 'brown', 'honey', 'espresso', 'camel', 'bronze', 'cognac', 'tan', 'chocolate'], hexes: ['#5c4033', '#b87333', '#6e4730', '#a97c50'] },
  { id: 'sand', hex: '#C7B6A2', ar: 'رملي / بيج', en: 'Sand', keywords: ['رملي', 'بيج', 'توب', 'كاكي', 'sand', 'beige', 'taupe', 'khaki'], hexes: ['#d4b996', '#c7b6a2', '#9e8e81', '#a39672'] },
  { id: 'grey', hex: '#8C8A85', ar: 'رمادي', en: 'Grey', keywords: ['رمادي', 'رصاصي', 'فضي', 'grey', 'gray', 'stone', 'silver'], hexes: ['#6b7280', '#8c8a85', '#c0c4cc'] },
  { id: 'ivory', hex: '#EFEAE2', ar: 'عاجي / أبيض', en: 'Ivory', keywords: ['ابيض', 'عاجي', 'كريمي', 'white', 'ivory', 'cream'], hexes: ['#ffffff', '#efeae2'] },
];

const GENDER_LABELS: Record<GenderFilter, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  men: { ar: 'رجالي', en: 'Men' },
  women: { ar: 'نسائي', en: 'Women' },
  kids: { ar: 'أطفال', en: 'Kids' },
  unisex: { ar: 'للجنسين', en: 'Unisex' },
};

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '');
}

function matchesQuery(shoe: ShoeProduct, rawQuery: string, brandAr: string, brandEn: string, catAr: string, catEn: string): boolean {
  const q = normalizeSearch(rawQuery);
  if (!q) return true;

  const haystack = [
    shoe.name.ar,
    shoe.name.en,
    shoe.typeLabel.ar,
    shoe.typeLabel.en,
    shoe.origin.ar,
    shoe.origin.en,
    shoe.material.ar,
    shoe.material.en,
    brandAr,
    brandEn,
    catAr,
    catEn,
    ...shoe.colours.flatMap((c) => [c.name.ar, c.name.en, c.sku]),
    ...shoe.searchTags,
  ]
    .map(normalizeSearch)
    .join(' ');

  return q.split(/\s+/).every((token) => {
    if (haystack.includes(token)) return true;
    // Cross-match Arabic/English military boot synonyms seamlessly
    if (isBootSearchToken(token)) {
      return BOOT_KEYWORDS.some((kw) => haystack.includes(kw));
    }
    return false;
  });
}

export function HomeCatalog({
  activeCategory,
  activeGender: controlledGender,
  searchQuery,
  onCategoryChange,
  onGenderChange,
  onSearchChange,
  onSelectShoe,
  onOpenIdentity,
  onOpenInterface,
}: HomeCatalogProps) {
  const { lang, dir, t } = useLang();
  const isAr = lang === 'ar';
  const { products: SHOES, brands: ALL_BRANDS, categories: ALL_CATEGORIES, status: catalogStatus, brandName, categoryName } = useProducts();
  const stripBrands = useMemo(
    () => ALL_BRANDS.filter((b) => b.slug !== HOUSE_BRAND_SLUG),
    [ALL_BRANDS],
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeCollection, setActiveCollection] = useState<QuickCollection>('all');
  const [activeBrand, setActiveBrand] = useState<BrandFilter>('all');
  const [localGender, setLocalGender] = useState<GenderFilter>('all');
  const activeGender = controlledGender ?? localGender;
  const setActiveGender = (next: GenderFilter) => {
    setLocalGender(next);
    onGenderChange?.(next);
  };
  const [activeColour, setActiveColour] = useState<ColourGroup>('all');
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [offersOnly, setOffersOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [sortOpen, setSortOpen] = useState(false);
  const sortWrapRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (!sortOpen) return;
    const onDown = (e: MouseEvent) => {
      if (sortWrapRef.current && !sortWrapRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [sortOpen]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    category: false,
    brand: false,
    size: false,
    colour: false,
    price: false,
    discount: false,
  });

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const searchInputRef = useRef<HTMLInputElement>(null);
  const brandScrollRef = useRef<HTMLDivElement>(null);
  const brandDragRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [brandScrollEdges, setBrandScrollEdges] = useState<{ canStart: boolean; canEnd: boolean }>({
    canStart: false,
    canEnd: true,
  });
  const tabsTrackRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<CategoryFilter, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const visibleCategories = useMemo(() => {
    const base = getCategoriesForGender(activeGender);
    const builtIn = new Set(['all', 'eastern', 'sandals', 'formal', 'school', 'casual', 'sport', 'medical', 'boots']);
    const customSlugs = ALL_CATEGORIES
      .map((c) => c.slug)
      .filter((slug) => !builtIn.has(slug));
    return [...base, ...customSlugs];
  }, [activeGender, ALL_CATEGORIES]);

  const handleAudienceChange = (nextGender: GenderFilter) => {
    setActiveGender(nextGender);
    const base = getCategoriesForGender(nextGender);
    const isCustom = ALL_CATEGORIES.some((c) => c.slug === activeCategory && !base.includes(c.slug));
    if (!base.includes(activeCategory) && !isCustom) {
      onCategoryChange('all');
    }
  };

  useEffect(() => {
    if (!filtersOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [filtersOpen]);

  const categoryCounts = useMemo<Record<CategoryFilter, number>>(() => {
    const counts: Record<CategoryFilter, number> = {
      all: SHOES.length,
      eastern: 0,
      sandals: 0,
      formal: 0,
      school: 0,
      casual: 0,
      sport: 0,
      medical: 0,
      boots: 0,
    };
    for (const shoe of SHOES) {
      counts[shoe.category] = (counts[shoe.category] ?? 0) + 1;
      if (shoe.category === 'eastern') counts.sandals += 1;
    }
    return counts;
  }, [SHOES]);

  const offersCount = useMemo(
    () => SHOES.filter((s) => s.oldPriceSar && s.oldPriceSar > s.priceSar).length,
    [SHOES],
  );
  const newCount = useMemo(() => SHOES.filter((s) => s.isNew).length, [SHOES]);

  const priceCeiling = useMemo(
    () => Math.max(MAX_PRICE_CEILING, ...SHOES.map((s) => Math.ceil(s.priceSar))),
    [SHOES],
  );
  const effectiveMaxPrice = maxPrice ?? priceCeiling;

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (activeCollection !== 'all') n += 1;
    if (activeBrand !== 'all') n += 1;
    if (activeGender !== 'all') n += 1;
    if (activeColour !== 'all') n += 1;
    if (minDiscount > 0) n += 1;
    if (selectedSize !== null) n += 1;
    if (maxPrice !== null && maxPrice < priceCeiling) n += 1;
    if (offersOnly) n += 1;
    return n;
  }, [activeCollection, activeBrand, activeGender, activeColour, minDiscount, selectedSize, maxPrice, priceCeiling, offersOnly]);

  const filteredShoes = useMemo(() => {
    const activeColourOpt =
      activeColour === 'all'
        ? null
        : COLOUR_OPTIONS.find((c) => c.id === activeColour) ?? null;

    const list = SHOES.filter((shoe) => {
      if (!shoeMatchesCategory(shoe, activeCategory, activeGender)) return false;
      const pct =
        shoe.oldPriceSar && shoe.oldPriceSar > shoe.priceSar
          ? Math.round(((shoe.oldPriceSar - shoe.priceSar) / shoe.oldPriceSar) * 100)
          : 0;
      if (activeCollection === 'offers' && pct <= 0) return false;
      if (activeCollection === 'new' && !shoe.isNew) return false;
      if (offersOnly && pct <= 0) return false;
      if (minDiscount > 0 && pct < minDiscount) return false;
      if (activeBrand !== 'all' && shoe.brand !== activeBrand) return false;
      if (activeGender !== 'all') {
        if (activeGender === 'kids') {
          if (shoe.gender !== 'kids') return false;
        } else if (shoe.gender !== activeGender && shoe.gender !== 'unisex') {
          return false;
        }
      }
      if (
        activeColourOpt
        && !shoe.colours.some((c) => {
          const text = normalizeSearch(`${c.name.ar} ${c.name.en} ${c.id}`);
          const hex = (c.hex ?? '').toLowerCase();
          return (
            activeColourOpt.keywords.some((kw) => text.includes(kw))
            || activeColourOpt.hexes.includes(hex)
          );
        })
      ) {
        return false;
      }
      if (selectedSize !== null) {
        const hasSize = shoe.sizes.some((s) => s.eu === selectedSize && s.available);
        if (!hasSize) return false;
      }
      if (maxPrice !== null && shoe.priceSar > maxPrice) return false;
      return matchesQuery(
        shoe,
        searchQuery,
        brandName(shoe.brand, 'ar'),
        brandName(shoe.brand, 'en'),
        categoryName(shoe.category, 'ar'),
        categoryName(shoe.category, 'en'),
      );
    });

    if (sortBy === 'newest') return [...list].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceSar - b.priceSar);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceSar - a.priceSar);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [
    activeCategory,
    activeCollection,
    offersOnly,
    minDiscount,
    activeBrand,
    activeGender,
    activeColour,
    selectedSize,
    maxPrice,
    searchQuery,
    sortBy,
    SHOES,
    brandName,
    categoryName,
  ]);

  const updateUnderline = () => {
    const activeBtn = tabRefs.current[activeCategory];
    const track = tabsTrackRef.current;
    if (!activeBtn || !track) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  };

  useLayoutEffect(() => {
    updateUnderline();
  }, [activeCategory, activeGender, lang, dir]);

  useScrollReveal([activeCategory, activeCollection, activeBrand, activeGender, activeColour, minDiscount, selectedSize, maxPrice, offersOnly, sortBy, searchQuery, lang, SHOES.length]);

  useEffect(() => {
    const el = brandScrollRef.current;
    if (!el) return;

    const updateEdges = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const offset = Math.abs(el.scrollLeft);
      setBrandScrollEdges({
        canStart: offset > 2,
        canEnd: maxScroll > 2 && offset < maxScroll - 2,
      });
    };

    const onNativeWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += dir === 'rtl' ? -e.deltaY : e.deltaY;
      }
    };

    // Reset scroll offset to the start edge when switching AR/EN direction
    el.scrollLeft = 0;
    updateEdges();
    el.addEventListener('scroll', updateEdges, { passive: true });
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    window.addEventListener('resize', updateEdges);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateEdges);
      ro.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateEdges);
      el.removeEventListener('wheel', onNativeWheel);
      window.removeEventListener('resize', updateEdges);
      ro?.disconnect();
    };
  }, [dir, stripBrands.length]);

  const scrollBrandStrip = (direction: 'start' | 'end') => {
    const el = brandScrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = Math.max(400, Math.round(el.clientWidth * 0.65));
    const currentOffset = Math.abs(el.scrollLeft);
    const nextOffset =
      direction === 'end'
        ? Math.min(maxScroll, currentOffset + step)
        : Math.max(0, currentOffset - step);
    const targetLeft = dir === 'rtl' ? -nextOffset : nextOffset;
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  useEffect(() => {
    const track = tabsTrackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateUnderline());
    ro.observe(track);
    return () => ro.disconnect();
  }, [activeCategory, lang]);

  const handleResetFilters = () => {
    onCategoryChange('all');
    onSearchChange('');
    setActiveCollection('all');
    setActiveBrand('all');
    setActiveGender('all');
    setActiveColour('all');
    setMinDiscount(0);
    setSelectedSize(null);
    setMaxPrice(null);
    setOffersOnly(false);
    setSortBy('featured');
    searchInputRef.current?.focus();
  };

  const handleClearSearch = () => {
    onSearchChange('');
    searchInputRef.current?.focus();
  };

  const isCompactGrid = filteredShoes.length > 0 && filteredShoes.length <= 3;

  // Removable active filter chips (Namshi style)
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (activeCollection === 'offers') {
    activeChips.push({
      key: 'col',
      label: isAr ? 'عروض خاصة' : 'Special Offers',
      onRemove: () => setActiveCollection('all'),
    });
  } else if (activeCollection === 'new') {
    activeChips.push({
      key: 'col',
      label: isAr ? 'منتجات جديدة' : 'New Arrivals',
      onRemove: () => setActiveCollection('all'),
    });
  }
  if (activeBrand !== 'all') {
    activeChips.push({
      key: 'brand',
      label: brandName(activeBrand, lang),
      onRemove: () => setActiveBrand('all'),
    });
  }
  if (activeGender !== 'all') {
    activeChips.push({
      key: 'gender',
      label: GENDER_LABELS[activeGender][lang],
      onRemove: () => setActiveGender('all'),
    });
  }
  if (activeColour !== 'all') {
    const colObj = COLOUR_OPTIONS.find((c) => c.id === activeColour);
    if (colObj) {
      activeChips.push({
        key: 'colour',
        label: colObj[lang],
        onRemove: () => setActiveColour('all'),
      });
    }
  }
  if (minDiscount > 0) {
    activeChips.push({
      key: 'discount',
      label: isAr ? `خصم ${minDiscount}%+` : `${minDiscount}%+ off`,
      onRemove: () => setMinDiscount(0),
    });
  }
  if (selectedSize !== null) {
    activeChips.push({
      key: 'size',
      label: `${isAr ? 'مقاس' : 'Size'} ${selectedSize}`,
      onRemove: () => setSelectedSize(null),
    });
  }
  if (maxPrice !== null && maxPrice < priceCeiling) {
    activeChips.push({
      key: 'price',
      label: `${isAr ? 'حتى' : 'Max'} ${maxPrice.toLocaleString('en-US')} ${t.home.currency}`,
      onRemove: () => setMaxPrice(null),
    });
  }
  if (offersOnly) {
    activeChips.push({
      key: 'sale',
      label: isAr ? 'مخفض فقط' : 'On Sale',
      onRemove: () => setOffersOnly(false),
    });
  }

  const renderFilterGroups = () => (
    <div className="namshi-accordion-list">
      {/* Shop by Category (Namshi vertical list) */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('category')} aria-expanded={openSections.category}>
          <span className="namshi-section-title">{isAr ? 'تسوق حسب الفئة' : 'Shop by Category'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.category ? ' is-open' : ''}`} />
        </button>
        {openSections.category && (
          <div className="namshi-vertical-list">
            {visibleCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`namshi-list-item${activeCategory === cat && activeCollection === 'all' ? ' is-active' : ''}`}
                onClick={() => {
                  setActiveCollection('all');
                  onCategoryChange(cat);
                }}
              >
                <span>{categoryName(cat, lang)}</span>
                <span className="namshi-list-count tnums">{categoryCounts[cat] ?? 0}</span>
              </button>
            ))}
            <button
              type="button"
              className={`namshi-list-item${activeCollection === 'new' ? ' is-active' : ''}`}
              onClick={() => {
                onCategoryChange('all');
                setActiveCollection('new');
              }}
            >
              <span>{isAr ? 'تشكيلة جديدة' : 'New Arrivals'}</span>
              <span className="namshi-list-count tnums">{newCount}</span>
            </button>
            <button
              type="button"
              className={`namshi-list-item${activeCollection === 'offers' ? ' is-active' : ''}`}
              onClick={() => {
                onCategoryChange('all');
                setActiveCollection('offers');
              }}
            >
              <span>{isAr ? 'عروض خاصة' : 'Special Offers'}</span>
              <span className="namshi-list-count tnums">{offersCount}</span>
            </button>
          </div>
        )}
      </div>

      {/* Top Brands (Namshi vertical list) */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('brand')} aria-expanded={openSections.brand}>
          <span className="namshi-section-title">{isAr ? 'أشهر الماركات' : 'Top Brands'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.brand ? ' is-open' : ''}`} />
        </button>
        {openSections.brand && (
          <div className="namshi-vertical-list">
            <button
              type="button"
              className={`namshi-list-item${activeBrand === 'all' ? ' is-active' : ''}`}
              onClick={() => setActiveBrand('all')}
            >
              <span>{isAr ? 'الكل' : 'All'}</span>
            </button>
            {stripBrands.map((brand) => (
              <button
                key={brand.slug}
                type="button"
                className={`namshi-list-item${activeBrand === brand.slug ? ' is-active' : ''}`}
                onClick={() => setActiveBrand(brand.slug)}
              >
                <span>{brand.name[lang]}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Size EU */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('size')} aria-expanded={openSections.size}>
          <span className="namshi-section-title">{isAr ? 'المقاس' : 'Size (EU)'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.size ? ' is-open' : ''}`} />
        </button>
        {openSections.size && (
          <div className="namshi-section-content namshi-size-grid">
            {EU_SIZES.map((eu) => (
              <button
                key={eu}
                type="button"
                className={`filter-chip tnums${selectedSize === eu ? ' is-active' : ''}`}
                onClick={() => setSelectedSize((prev) => (prev === eu ? null : eu))}
              >
                {eu}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Colour Swatches */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('colour')} aria-expanded={openSections.colour}>
          <span className="namshi-section-title">{isAr ? 'لون' : 'Colour'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.colour ? ' is-open' : ''}`} />
        </button>
        {openSections.colour && (
          <div className="namshi-section-content namshi-colour-list">
            {COLOUR_OPTIONS.map((c) => {
              const isSelected = activeColour === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`namshi-colour-chip${isSelected ? ' is-active' : ''}`}
                  onClick={() => setActiveColour(isSelected ? 'all' : c.id)}
                  aria-pressed={isSelected}
                >
                  <span className="namshi-colour-dot" style={{ background: c.hex }} aria-hidden="true" />
                  <span>{c[lang]}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Price */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('price')} aria-expanded={openSections.price}>
          <span className="namshi-section-title">{isAr ? 'السعر' : 'Price'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.price ? ' is-open' : ''}`} />
        </button>
        {openSections.price && (
          <div className="namshi-section-content">
            <div className="filter-group-head">
              <span className="filter-group-title">{isAr ? 'الحد الأقصى' : 'Max'}</span>
              <span className="filter-price-val tnums">
                {effectiveMaxPrice.toLocaleString('en-US')} {t.home.currency}
              </span>
            </div>
            <input
              type="range"
              min={700}
              max={priceCeiling}
              step={50}
              value={effectiveMaxPrice}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxPrice(v >= priceCeiling ? null : v);
              }}
              className="filter-range"
            />
          </div>
        )}
      </div>

      {/* Discount % */}
      <div className="namshi-section">
        <button type="button" className="namshi-accordion-head" onClick={() => toggleSection('discount')} aria-expanded={openSections.discount}>
          <span className="namshi-section-title">{isAr ? 'التخفيض' : 'Discount'}</span>
          <ChevronDownIcon size={16} className={`namshi-chevron${openSections.discount ? ' is-open' : ''}`} />
        </button>
        {openSections.discount && (
          <div className="namshi-section-content">
            <div className="filter-chips">
              {DISCOUNT_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={`filter-chip tnums${minDiscount === step ? ' is-active' : ''}`}
                  onClick={() => setMinDiscount(step)}
                >
                  {step === 0
                    ? isAr ? 'الكل' : 'All'
                    : isAr ? `خصم ${step}%+` : `${step}%+ off`}
                </button>
              ))}
            </div>
            <label className="filter-check">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(e) => setOffersOnly(e.target.checked)}
              />
              <span>{isAr ? 'المنتجات المخفضة فقط' : 'Discounted items only'}</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="page">
      <Header
        isDrawerOpen={drawerOpen}
        onOpenDrawer={() => setDrawerOpen(true)}
        onBrandClick={() => {
          handleResetFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <CategoryDrawer
        open={drawerOpen}
        activeCategory={activeCategory}
        activeCollection={activeCollection}
        counts={categoryCounts}
        offersCount={offersCount}
        newCount={newCount}
        activeGender={activeGender}
        onGenderChange={(g) => handleAudienceChange(g)}
        onSelectCategory={onCategoryChange}
        onSelectCollection={setActiveCollection}
        onClose={() => setDrawerOpen(false)}
        onOpenIdentity={onOpenIdentity}
        onOpenInterface={onOpenInterface}
        filterSlot={renderFilterGroups()}
      />

      <main className="catalog-main">
        {/* ---------- compact search bar ---------- */}
        <section className="catalog-search-section" aria-label={t.home.searchLabel}>
          <div
            className="search-wrap"
            role="search"
            data-reveal
            style={{ '--reveal-i': 0 } as CSSProperties}
            onMouseLeave={() => {
              if (!searchQuery.trim() && document.activeElement === searchInputRef.current) {
                searchInputRef.current?.blur();
              }
            }}
          >
            <label htmlFor="shoe-search" className="sr-only">
              {t.home.searchLabel}
            </label>
            <span className="search-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
                <path d="M12.2 12.2L15.8 15.8" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
              </svg>
            </span>
            <input
              ref={searchInputRef}
              id="shoe-search"
              type="text"
              inputMode="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              autoComplete="off"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                className="search-clear"
                onClick={handleClearSearch}
                aria-label={t.home.clearSearch}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        </section>

        {/* ---------- Single-row bulletproof scrollable SVG Brand strip (arrows + drag + wheel + touch) ---------- */}
        <section className="brand-pills-row" aria-label={isAr ? 'العلامات التجارية' : 'Brands'}>
          <div className="brand-strip-shell">
            <button
              type="button"
              className="brand-scroll-arrow is-start"
              aria-label={isAr ? 'تمرير لليمين' : 'Scroll right'}
              disabled={!brandScrollEdges.canStart}
              onClick={() => scrollBrandStrip('start')}
            >
              <span aria-hidden="true">{dir === 'rtl' ? '›' : '‹'}</span>
            </button>

            <div
              ref={brandScrollRef}
              className="brand-pills-scroll"
              onDragStart={(e) => e.preventDefault()}
              onMouseDown={(e) => {
                const el = brandScrollRef.current;
                if (!el || e.button !== 0) return;
                const startX = e.clientX;
                const startScroll = el.scrollLeft;
                let moved = false;
                el.classList.add('is-grabbing');

                const onMove = (ev: MouseEvent) => {
                  const dx = ev.clientX - startX;
                  if (Math.abs(dx) > 4) moved = true;
                  el.scrollLeft = startScroll - dx;
                };

                const onUp = () => {
                  brandDragRef.current.moved = moved;
                  el.classList.remove('is-grabbing');
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };

                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
            >
              <button
                type="button"
                draggable={false}
                className={`brand-card-btn${activeBrand === 'all' ? ' is-active' : ''}`}
                onClick={() => {
                  if (brandDragRef.current.moved) {
                    brandDragRef.current.moved = false;
                    return;
                  }
                  setActiveBrand('all');
                }}
                aria-pressed={activeBrand === 'all'}
                aria-label={isAr ? 'الكل' : 'All'}
                title={isAr ? 'الكل' : 'All'}
              >
                <span className="brand-card-logo">
                  <BrandLogoMark brand="all" />
                </span>
                <span className="brand-card-name">{isAr ? 'الكل' : 'All'}</span>
              </button>
              {stripBrands.map((brand) => {
                const isActive = activeBrand === brand.slug;
                return (
                  <button
                    key={brand.slug}
                    type="button"
                    draggable={false}
                    className={`brand-card-btn${isActive ? ' is-active' : ''}`}
                    onClick={() => {
                      if (brandDragRef.current.moved) {
                        brandDragRef.current.moved = false;
                        return;
                      }
                      setActiveBrand(brand.slug);
                    }}
                    aria-pressed={isActive}
                    aria-label={brand.name[lang]}
                    title={brand.name[lang]}
                  >
                    <span className="brand-card-logo">
                      <BrandLogoMark brand={brand} />
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="brand-scroll-arrow is-end"
              aria-label={isAr ? 'تمرير لليسار' : 'Scroll left'}
              disabled={!brandScrollEdges.canEnd}
              onClick={() => scrollBrandStrip('end')}
            >
              <span aria-hidden="true">{dir === 'rtl' ? '‹' : '›'}</span>
            </button>
          </div>
        </section>

        {/* ---------- adaptive category strip + filter bar ---------- */}
        <section className="catalog-controls" aria-label={t.drawer.title}>
          <div className="category-bar">
            <div className="category-tabs" ref={tabsTrackRef} role="tablist" aria-label={t.drawer.title}>
              {visibleCategories.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    ref={(el) => {
                      tabRefs.current[cat] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`category-tab${isActive ? ' is-active' : ''}`}
                    onClick={() => onCategoryChange(cat)}
                  >
                    {categoryName(cat, lang)}
                  </button>
                );
              })}
              <span
                className="category-underline"
                aria-hidden="true"
                style={{
                  transform: `translateX(${indicator.left}px)`,
                  width: `${indicator.width}px`,
                }}
              />
            </div>
          </div>

          <div className="namshi-filter-bar">
            <div className="namshi-filter-scroll">
              <button
                type="button"
                className={`filter-toggle-btn${filtersOpen || activeFilterCount > 0 ? ' is-active' : ''}`}
                onClick={() => setFiltersOpen(true)}
                aria-expanded={filtersOpen}
              >
                <SlidersIcon size={15} />
                <span>{isAr ? 'الفلترة' : 'Filter'}</span>
                {activeFilterCount > 0 && (
                  <span className="filter-count-badge tnums">{activeFilterCount}</span>
                )}
              </button>

              <div ref={sortWrapRef} className={`csort${sortOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="csort-trigger"
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((v) => !v)}
                >
                  <span>
                    {sortBy === 'featured'
                      ? isAr ? 'الترتيب: المميز' : 'Sort: Featured'
                      : sortBy === 'newest'
                        ? isAr ? 'وصلنا حديثاً' : 'Newest arrivals'
                        : sortBy === 'price-asc'
                          ? isAr ? 'السعر: الأقل أولاً' : 'Price: Low to high'
                          : sortBy === 'price-desc'
                            ? isAr ? 'السعر: الأعلى أولاً' : 'Price: High to low'
                            : isAr ? 'الأعلى تقييماً' : 'Top rated'}
                  </span>
                  <ChevronDownIcon size={14} className="csort-chevron" />
                </button>
                {sortOpen && (
                  <div className="csort-menu" role="listbox">
                    {([
                      { key: 'featured' as SortKey, ar: 'الترتيب: المميز', en: 'Sort: Featured' },
                      { key: 'newest' as SortKey, ar: 'وصلنا حديثاً', en: 'Newest arrivals' },
                      { key: 'price-asc' as SortKey, ar: 'السعر: الأقل أولاً', en: 'Price: Low to high' },
                      { key: 'price-desc' as SortKey, ar: 'السعر: الأعلى أولاً', en: 'Price: High to low' },
                      { key: 'rating' as SortKey, ar: 'الأعلى تقييماً', en: 'Top rated' },
                    ]).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        role="option"
                        aria-selected={sortBy === opt.key}
                        className={`csort-opt${sortBy === opt.key ? ' is-active' : ''}`}
                        onClick={() => {
                          setSortBy(opt.key);
                          setSortOpen(false);
                        }}
                      >
                        <span>{opt[lang]}</span>
                        {sortBy === opt.key && (
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                className={`namshi-quick-pill${offersOnly ? ' is-active' : ''}`}
                onClick={() => setOffersOnly((v) => !v)}
              >
                {isAr ? 'خصم' : 'On Sale'}
              </button>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="active-chips-row" aria-label={isAr ? 'الفلاتر المفعّلة' : 'Active filters'}>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="active-filter-chip"
                  onClick={chip.onRemove}
                >
                  <span>{chip.label}</span>
                  <CloseIcon size={12} />
                </button>
              ))}
              <button type="button" className="btn-text active-chips-clear" onClick={handleResetFilters}>
                {isAr ? 'مسح الكل' : 'Clear all'}
              </button>
            </div>
          )}
        </section>

        {/* ---------- Namshi slide-out Filter Drawer (Portal) ---------- */}
        {filtersOpen &&
          createPortal(
            <>
              <div
                className="cart-drawer-overlay"
                onClick={() => setFiltersOpen(false)}
                aria-hidden="true"
              />
              <aside
                className="cart-drawer namshi-filter-drawer"
                role="dialog"
                aria-modal="true"
                aria-label={isAr ? 'تصفية النتائج' : 'Filter results'}
              >
                <div className="namshi-drawer-top">
                  <span className="nf-sheet-handle" aria-hidden="true" />
                  <div className="namshi-drawer-brand-row">
                    <span className="nf-drawer-title">
                      {isAr ? 'تصفية النتائج' : 'Filter'}
                    </span>
                    <button
                      type="button"
                      className="cart-close"
                      onClick={() => setFiltersOpen(false)}
                      aria-label={t.nav.closeMenu}
                    >
                      <CloseIcon size={18} />
                    </button>
                  </div>
                  <div
                    className="nf-gender-rail"
                    role="group"
                    aria-label={isAr ? 'القسم' : 'Department'}
                    style={{
                      '--nf-idx': Math.max(0, GENDERS.indexOf(activeGender)),
                    } as CSSProperties}
                  >
                    <span className="nf-gender-glider" aria-hidden="true" />
                    {GENDERS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`nf-gender-tab${activeGender === g ? ' is-active' : ''}`}
                        aria-pressed={activeGender === g}
                        onClick={() => handleAudienceChange(g)}
                      >
                        {GENDER_LABELS[g][lang]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="namshi-drawer-body">
                  {renderFilterGroups()}
                </div>

                <div className="namshi-drawer-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleResetFilters}
                  >
                    {isAr ? 'مسح الكل' : 'Clear all'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary namshi-apply-btn"
                    onClick={() => setFiltersOpen(false)}
                  >
                    {isAr
                      ? `عرض النتائج (${filteredShoes.length})`
                      : `Show results (${filteredShoes.length})`}
                  </button>
                </div>
              </aside>
            </>,
            document.body,
          )}

        {/* ---------- clean full-width product grid (Namshi filters live in drawer menu) ---------- */}
        {catalogStatus === 'loading' && SHOES.length === 0 ? (
          <section
            className="editorial-grid namshi-products-grid"
            aria-busy="true"
            aria-label={isAr ? 'جارٍ تحميل المنتجات' : 'Loading products'}
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="sc-skel" aria-hidden="true">
                <div className="sc-skel-top">
                  <span className="sc-skel-pill" />
                  <span className="sc-skel-circle" />
                </div>
                <div className="sc-skel-dock">
                  <div className="sc-skel-row">
                    <span className="sc-skel-line is-title" />
                    <span className="sc-skel-line is-rate" />
                  </div>
                  <div className="sc-skel-row">
                    <span className="sc-skel-line is-price" />
                    <span className="sc-skel-dots">
                      <span className="sc-skel-dot" />
                      <span className="sc-skel-dot" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : filteredShoes.length > 0 ? (
          <section
            className={`editorial-grid namshi-products-grid${isCompactGrid ? ' is-compact' : ''}`}
            aria-label={categoryName(activeCategory, lang)}
          >
            {filteredShoes.map((shoe, idx) => (
              <ShoeCard
                key={shoe.id}
                shoe={shoe}
                isWide={false}
                revealIndex={idx % 3}
                onSelect={onSelectShoe}
              />
            ))}
          </section>
        ) : (
          <section className="empty-state" role="status" aria-live="polite">
            <h2 className="empty-title">{t.home.emptyTitle}</h2>
            <p className="empty-body">{t.home.emptyBody}</p>
            <button type="button" className="btn-secondary" onClick={handleResetFilters}>
              {t.home.emptyReset}
            </button>
          </section>
        )}
      </main>

      <Footer
        onSelectCategory={onCategoryChange}
        onSelectCollection={setActiveCollection}
        onOpenIdentity={onOpenIdentity}
        onOpenInterface={onOpenInterface}
      />
    </div>
  );
}
