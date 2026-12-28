import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  deleteAdminProduct,
  listAdminBrands,
  listAdminCategories,
  listAdminProducts,
  saveAdminProduct,
  uploadProductImage,
  upsertAdminBrand,
  upsertAdminCategory,
} from '../admin/api';
import { translateArToEn } from '../admin/arToEn';
import { ImageCropModal } from '../admin/ImageCropModal';
import { KhutwaSelect } from '../admin/KhutwaSelect';
import { saveLocalCustomCategory, useProducts } from '../contexts/ProductsContext';
import { isSupabaseConfigured } from '../lib/supabase/env';
import type { Brand, Category } from '../data/types';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { PlusIcon } from '../components/Icons';
import { ShoeCard } from '../components/ShoeCard';
import type {
  ShoeBrand,
  ShoeCategory,
  ShoeColour,
  ShoeFit,
  ShoeGender,
  ShoeProduct,
  ShoeSizeOption,
} from '../data/types';
import { useLang } from '../i18n/LangContext';
import '../styles/add-product.css';

interface AddProductProps {
  onBack: () => void;
  onOpenIdentity: () => void;
  onSignOut?: () => void;
}

type AngleKey = 'side' | 'front' | 'right' | 'top' | 'sole' | 'rear';

interface DraftColour {
  id: string;
  nameAr: string;
  nameEn: string;
  hex: string;
  sku: string;
  images: Record<AngleKey, string>;
}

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

interface DraftExtraOption {
  id: string;
  title: string;
  valuesText: string;
}

type ShoeProductWithOptions = ShoeProduct & {
  extraOptions?: ExtraOption[];
  highlights?: string[];
  detailedSpecs?: DetailedSpecs;
};

const EMPTY_DETAILED_SPECS: Record<keyof DetailedSpecs, string> = {
  outerMaterial: '',
  soleMaterial: '',
  closureType: '',
  specialFeatures: '',
  waterResistance: '',
  cushioningLevel: '',
};

const DETAILED_SPEC_FIELDS: readonly {
  key: keyof DetailedSpecs;
  ar: string;
  en: string;
  placeholderAr: string;
  placeholderEn: string;
}[] = [
  { key: 'outerMaterial', ar: 'المادة الخارجية', en: 'Outer Material', placeholderAr: 'مثال: جلد بقر طبيعي', placeholderEn: 'e.g. Full-grain leather' },
  { key: 'soleMaterial', ar: 'مادة النعل', en: 'Sole Material', placeholderAr: 'مثال: مطاط طبيعي / جلد', placeholderEn: 'e.g. Rubber / Stacked leather' },
  { key: 'closureType', ar: 'نوع الإغلاق', en: 'Closure Type', placeholderAr: 'مثال: أربطة / بدون أربطة', placeholderEn: 'e.g. Lace-up / Slip-on' },
  { key: 'specialFeatures', ar: 'الميزات الخاصة', en: 'Special Features', placeholderAr: 'مثال: مضاد للانزلاق / تهوية عالية', placeholderEn: 'e.g. Anti-slip / Breathable' },
  { key: 'waterResistance', ar: 'مقاومة الماء', en: 'Water Resistance', placeholderAr: 'مثال: مقاوم للرذاذ', placeholderEn: 'e.g. Splash resistant' },
  { key: 'cushioningLevel', ar: 'مستوى التبطين', en: 'Cushioning Level', placeholderAr: 'مثال: تبطين فائق ميموري فوم', placeholderEn: 'e.g. High / Memory foam' },
];

/** Derive a clean hex colour automatically from Arabic (priority) or English colour names */
function inferHexFromColourName(nameAr: string, nameEn: string, fallback = '#B87333'): string {
  const match = (raw: string): string | null => {
    const s = raw
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
    if (!s.trim()) return null;
    if (s.includes('اسود') || s.includes('فحمي') || s.includes('black') || s.includes('charcoal')) return '#1A1A1A';
    if (s.includes('ابيض') || s.includes('white') || s.includes('ivory') || s.includes('عاجي') || s.includes('كريمي') || s.includes('cream')) return '#FFFFFF';
    if (s.includes('وردي') || s.includes('زهري') || s.includes('pink') || s.includes('rose') || s.includes('blush')) return '#EC8FA6';
    if (s.includes('عنابي') || s.includes('خمري') || s.includes('burgundy') || s.includes('maroon') || s.includes('wine')) return '#6E1D2A';
    if (s.includes('احمر') || s.includes('red')) return '#B91C1C';
    if (s.includes('بنفسجي') || s.includes('موف') || s.includes('purple') || s.includes('lilac') || s.includes('lavender')) return '#7E57C2';
    if (s.includes('برتقالي') || s.includes('خوخي') || s.includes('orange') || s.includes('peach') || s.includes('coral')) return '#EA7C44';
    if (s.includes('اصفر') || s.includes('خردلي') || s.includes('yellow') || s.includes('mustard')) return '#E5B82E';
    if (s.includes('ذهبي') || s.includes('gold')) return '#C9A24B';
    if (s.includes('فضي') || s.includes('silver')) return '#C0C4CC';
    if (s.includes('رمادي') || s.includes('رصاصي') || s.includes('gray') || s.includes('grey')) return '#6B7280';
    if (s.includes('كحلي') || s.includes('navy')) return '#1E3A8A';
    if (s.includes('سماوي') || s.includes('تركواز') || s.includes('sky') || s.includes('turquoise') || s.includes('teal')) return '#38BDF8';
    if (s.includes('ازرق') || s.includes('blue')) return '#2563EB';
    if (s.includes('زيتوني') || s.includes('زيتي') || s.includes('olive')) return '#6B7042';
    if (s.includes('اخضر') || s.includes('نعناعي') || s.includes('green') || s.includes('mint')) return '#15803D';
    if (s.includes('توب') || s.includes('taupe')) return '#9E8E81';
    if (s.includes('كاكي') || s.includes('khaki')) return '#A39672';
    if (s.includes('بني') || s.includes('اسبريسو') || s.includes('شوكولاته') || s.includes('brown') || s.includes('espresso') || s.includes('chocolate')) return '#5C4033';
    if (s.includes('بيج') || s.includes('رملي') || s.includes('beige') || s.includes('sand')) return '#D4B996';
    if (s.includes('عسلي') || s.includes('جملي') || s.includes('honey') || s.includes('camel') || s.includes('tan')) return '#B87333';
    return null;
  };
  return match(nameAr) ?? match(nameEn) ?? fallback;
}

function createEmptyExtraOption(): DraftExtraOption {
  return {
    id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    valuesText: '',
  };
}

const ANGLE_SLOTS: readonly { key: AngleKey; ar: string; en: string; required?: boolean }[] = [
  { key: 'side', ar: 'من الجانب', en: 'Side view', required: true },
  { key: 'front', ar: 'من الأمام', en: 'Front view' },
  { key: 'right', ar: 'من اليمين', en: 'Right view' },
  { key: 'top', ar: 'من الأعلى', en: 'Top view' },
  { key: 'sole', ar: 'من الأسفل', en: 'Sole view' },
  { key: 'rear', ar: 'من الخلف', en: 'Rear view' },
];

const DEFAULT_SIZES: ShoeSizeOption[] = [39, 40, 41, 42, 43, 44, 45, 46].map((eu) => ({
  eu,
  available: true,
}));

const EMPTY_IMAGES: Record<AngleKey, string> = {
  side: '',
  front: '',
  right: '',
  top: '',
  sole: '',
  rear: '',
};

const FALLBACK_PREVIEW_IMG = '/shoes/sharqi-najd.jpg';

function createEmptyColour(index: number): DraftColour {
  return {
    id: `colour-${Date.now()}-${index}`,
    nameAr: '',
    nameEn: '',
    hex: index === 0 ? '#A97C50' : index === 1 ? '#4A342A' : '#1A1815',
    sku: '',
    images: { ...EMPTY_IMAGES },
  };
}

function slugifyId(text: string): string {
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return clean || `shoe-${Date.now()}`;
}

/** Compress uploaded image to a lean JPEG DataURL so localStorage holds multiple angles easily */
function compressImageToDataUrl(file: File, maxDim = 960, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function toDraftColour(c: ShoeColour): DraftColour {
  return {
    id: c.id,
    nameAr: c.name.ar,
    nameEn: c.name.en,
    hex: c.hex,
    sku: c.sku,
    images: {
      side: c.images.side ?? '',
      front: c.images.front ?? '',
      right: c.images.right ?? '',
      top: c.images.top ?? '',
      sole: c.images.sole ?? '',
      rear: c.images.rear ?? '',
    },
  };
}

export function AddProduct({ onBack, onOpenIdentity, onSignOut }: AddProductProps) {
  const { lang, t } = useLang();
  const isAr = lang === 'ar';
  const { brands: ctxBrands, categories: ctxCategories, categoryName, products: ctxProducts, refresh } = useProducts();
  const [adminProducts, setAdminProducts] = useState<ShoeProduct[]>([]);
  const [adminBrands, setAdminBrands] = useState<Brand[]>([]);
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [editingDbId, setEditingDbId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandAr, setNewBrandAr] = useState('');
  const [newBrandEn, setNewBrandEn] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandErr, setBrandErr] = useState<string | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCatAr, setNewCatAr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryErr, setCategoryErr] = useState<string | null>(null);

  const brandOptions = adminBrands.length ? adminBrands : ctxBrands;
  const categoryOptions = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of ctxCategories) map.set(c.slug, c);
    for (const c of adminCategories) map.set(c.slug, c);
    return [...map.values()].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [ctxCategories, adminCategories]);
  const customProducts = isSupabaseConfigured ? adminProducts : ctxProducts;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void listAdminProducts().then(setAdminProducts).catch(console.error);
    void listAdminBrands().then(setAdminBrands).catch(console.error);
    void listAdminCategories().then(setAdminCategories).catch(() => undefined);
  }, []);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [stepDir, setStepDir] = useState<'next' | 'prev'>('next');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [brand, setBrand] = useState<ShoeBrand>('khutwa');
  const [category, setCategory] = useState<ShoeCategory>('eastern');
  const [gender, setGender] = useState<ShoeGender>('men');
  const [originAr, setOriginAr] = useState('صناعة سعودية');
  const [originEn, setOriginEn] = useState('Handcrafted in Saudi Arabia');
  const [materialAr, setMaterialAr] = useState('');
  const [materialEn, setMaterialEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [priceSar, setPriceSar] = useState('');
  const [oldPriceSar, setOldPriceSar] = useState('');
  const [isNew, setIsNew] = useState(true);
  const [fit, setFit] = useState<ShoeFit>('true');
  const [sizes, setSizes] = useState<ShoeSizeOption[]>(DEFAULT_SIZES);
  const [colours, setColours] = useState<DraftColour[]>([createEmptyColour(0)]);
  const [extraOptions, setExtraOptions] = useState<DraftExtraOption[]>([]);
  const [highlightsText, setHighlightsText] = useState('');
  const [detailedSpecs, setDetailedSpecs] = useState<Record<keyof DetailedSpecs, string>>({
    ...EMPTY_DETAILED_SPECS,
  });
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<{ colourIdx: number; angle: AngleKey; src: string; label: string } | null>(null);

  // Saved products search, filters, sort, pagination & delete confirmation state
  const [listQuery, setListQuery] = useState('');
  const [listGender, setListGender] = useState<'all' | ShoeGender>('all');
  const [listBrand, setListBrand] = useState<string>('all');
  const [listCategory, setListCategory] = useState<string>('all');
  const [listSort, setListSort] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');
  const [listPage, setListPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ShoeProduct | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const LIST_PAGE_SIZE = 8;

  const filteredSavedProducts = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    const matched = customProducts.filter((item) => {
      if (listGender !== 'all' && item.gender !== listGender) return false;
      if (listBrand !== 'all' && item.brand !== listBrand) return false;
      if (listCategory !== 'all' && item.category !== listCategory) return false;
      if (q) {
        const hay = [
          item.name.ar,
          item.name.en,
          item.id,
          ...item.colours.map((c) => c.sku ?? ''),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (listSort === 'price-asc') return [...matched].sort((a, b) => a.priceSar - b.priceSar);
    if (listSort === 'price-desc') return [...matched].sort((a, b) => b.priceSar - a.priceSar);
    return matched;
  }, [customProducts, listQuery, listGender, listBrand, listCategory, listSort]);

  const totalListPages = Math.max(1, Math.ceil(filteredSavedProducts.length / LIST_PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalListPages);
  const pagedSavedProducts = useMemo(
    () => filteredSavedProducts.slice((safeListPage - 1) * LIST_PAGE_SIZE, safeListPage * LIST_PAGE_SIZE),
    [filteredSavedProducts, safeListPage],
  );
  const hasActiveListFilters =
    listQuery.trim().length > 0 || listGender !== 'all' || listBrand !== 'all' || listCategory !== 'all';

  const resetListFilters = () => {
    setListQuery('');
    setListGender('all');
    setListBrand('all');
    setListCategory('all');
    setListSort('newest');
    setListPage(1);
  };

  useEffect(() => {
    setListPage(1);
  }, [listQuery, listGender, listBrand, listCategory, listSort]);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) setDeleteTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteTarget, deleting]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.dbId) return;
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteAdminProduct(deleteTarget.dbId);
      setAdminProducts((prev) => prev.filter((p) => p.dbId !== deleteTarget.dbId));
      const deletedName = deleteTarget.name[lang];
      setDeleteTarget(null);
      setDeleteNotice(isAr ? `تم حذف «${deletedName}» بنجاح.` : `Deleted "${deletedName}".`);
      window.setTimeout(() => setDeleteNotice(null), 3500);
      void refresh();
    } catch (err) {
      console.error('[admin] delete failed', err);
      setDeleteErr(isAr ? 'تعذّر حذف المنتج. حاول مرة أخرى.' : 'Could not delete product. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const DRAFT_KEY = 'khutwa-admin-draft-v1';
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  // Restore local draft on initial mount (only when creating a new product)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (typeof d.nameAr === 'string') setNameAr(d.nameAr);
      if (typeof d.nameEn === 'string') setNameEn(d.nameEn);
      if (typeof d.brand === 'string') setBrand(d.brand);
      if (typeof d.category === 'string') setCategory(d.category);
      if (typeof d.gender === 'string') setGender(d.gender);
      if (typeof d.originAr === 'string') setOriginAr(d.originAr);
      if (typeof d.originEn === 'string') setOriginEn(d.originEn);
      if (typeof d.materialAr === 'string') setMaterialAr(d.materialAr);
      if (typeof d.materialEn === 'string') setMaterialEn(d.materialEn);
      if (typeof d.descriptionAr === 'string') setDescriptionAr(d.descriptionAr);
      if (typeof d.descriptionEn === 'string') setDescriptionEn(d.descriptionEn);
      if (typeof d.priceSar === 'string') setPriceSar(d.priceSar);
      if (typeof d.oldPriceSar === 'string') setOldPriceSar(d.oldPriceSar);
      if (typeof d.isNew === 'boolean') setIsNew(d.isNew);
      if (typeof d.fit === 'string') setFit(d.fit as ShoeFit);
      if (Array.isArray(d.sizes) && d.sizes.length) setSizes(d.sizes);
      if (Array.isArray(d.colours) && d.colours.length) setColours(d.colours);
      if (typeof d.highlightsText === 'string') setHighlightsText(d.highlightsText);
      if (Array.isArray(d.extraOptions)) setExtraOptions(d.extraOptions);
      if (d.detailedSpecs && typeof d.detailedSpecs === 'object') setDetailedSpecs(d.detailedSpecs);
    } catch {
      /* ignore corrupt draft */
    }
  }, []);

  // Auto-save local draft while creating a new product
  useEffect(() => {
    if (editingId) return;
    if (!nameAr && !nameEn && !priceSar && !materialAr && !descriptionAr) return;
    const tId = window.setTimeout(() => {
      try {
        const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            nameAr,
            nameEn,
            brand,
            category,
            gender,
            originAr,
            originEn,
            materialAr,
            materialEn,
            descriptionAr,
            descriptionEn,
            priceSar,
            oldPriceSar,
            isNew,
            fit,
            sizes,
            colours: colours.map((c) => ({
              ...c,
              // Keep only non-base64 URLs in draft so localStorage never overflows
              images: Object.fromEntries(
                Object.entries(c.images).map(([k, v]) => [k, v.startsWith('data:') ? '' : v]),
              ),
            })),
            highlightsText,
            extraOptions,
            detailedSpecs,
            savedAt: now,
          }),
        );
      } catch {
        /* ignore quota errors */
      }
    }, 600);
    return () => window.clearTimeout(tId);
  }, [
    editingId, nameAr, nameEn, brand, category, gender, originAr, originEn,
    materialAr, materialEn, descriptionAr, descriptionEn, priceSar, oldPriceSar,
    isNew, fit, sizes, colours, highlightsText, extraOptions, detailedSpecs,
  ]);

  const validateStep = (s: 1 | 2 | 3 | 4): string | null => {
    if (s === 1) {
      if (!nameAr.trim()) {
        return isAr ? 'يرجى إدخال اسم الحذاء بالعربية قبل المتابعة.' : 'Please enter the Arabic product name first.';
      }
    }
    if (s === 2) {
      if (numericPrice <= 0) {
        return isAr ? 'يرجى إدخال سعر صحيح أكبر من صفر قبل المتابعة.' : 'Please enter a valid price greater than 0.';
      }
      if (!sizes.some((sz) => sz.available)) {
        return isAr ? 'يرجى تفعيل مقاس واحد على الأقل.' : 'Please enable at least one EU size.';
      }
    }
    if (s === 3) {
      if (!colours.some((c) => c.images.side.trim().length > 0)) {
        return isAr
          ? 'يرجى إضافة صورة «من الجانب» واحدة على الأقل قبل المتابعة.'
          : 'Please add at least one Side view image first.';
      }
    }
    return null;
  };

  const goToStep = (target: 1 | 2 | 3 | 4) => {
    if (target <= step) {
      setFeedback(null);
      setStepDir('prev');
      setStep(target);
      return;
    }
    for (let s = step; s < target; s += 1) {
      const err = validateStep(s as 1 | 2 | 3 | 4);
      if (err) {
        setFeedback({ kind: 'error', text: err });
        setStepDir(s > step ? 'next' : 'prev');
        setStep(s as 1 | 2 | 3 | 4);
        return;
      }
    }
    setFeedback(null);
    setStepDir('next');
    setStep(target);
  };

  const numericPrice = Number(priceSar) || 0;
  const numericOldPrice = Number(oldPriceSar) || 0;
  const discountPct =
    numericOldPrice > numericPrice && numericPrice > 0
      ? Math.round(((numericOldPrice - numericPrice) / numericOldPrice) * 100)
      : 0;

  const previewShoe = useMemo<ShoeProduct>(() => {
    const previewColours: ShoeColour[] = colours.map((c, idx) => {
      const sideImg = c.images.side.trim() || FALLBACK_PREVIEW_IMG;
      return {
        id: c.id || `c-${idx}`,
        name: {
          ar: c.nameAr.trim() || (isAr ? `لون ${idx + 1}` : 'Default'),
          en: c.nameEn.trim() || `Colour ${idx + 1}`,
        },
        hex: c.hex || '#A97C50',
        sku: c.sku.trim() || `KH-NEW-${idx + 1}`,
        images: {
          side: sideImg,
          angle: c.images.front.trim() || sideImg,
          front: c.images.front.trim() || undefined,
          right: c.images.right.trim() || undefined,
          top: c.images.top.trim() || undefined,
          sole: c.images.sole.trim() || undefined,
          rear: c.images.rear.trim() || undefined,
        },
      };
    });

    return {
      id: editingId ?? 'preview-draft',
      category,
      brand,
      gender,
      isNew,
      rating: 5.0,
      reviewCount: 0,
      fit,
      name: {
        ar: nameAr.trim() || 'اسم الحذاء الجديد',
        en: nameEn.trim() || 'New Shoe Name',
      },
      typeLabel: {
        ar: `${categoryName(category, 'ar')} · ${materialAr.trim() || 'جلد طبيعي'}`,
        en: `${categoryName(category, 'en')} · ${materialEn.trim() || 'Natural Leather'}`,
      },
      origin: {
        ar: originAr.trim() || 'صناعة سعودية',
        en: originEn.trim() || 'Saudi Arabia',
      },
      material: {
        ar: materialAr.trim() || 'جلد طبيعي عالي الجودة',
        en: materialEn.trim() || 'Premium natural leather',
      },
      description: {
        ar: descriptionAr.trim(),
        en: descriptionEn.trim(),
      },
      priceSar: numericPrice > 0 ? numericPrice : 0,
      oldPriceSar: numericOldPrice > numericPrice && numericPrice > 0 ? numericOldPrice : undefined,
      colours: previewColours,
      sizes,
      searchTags: [],
    };
  }, [
    editingId,
    category,
    brand,
    gender,
    isNew,
    fit,
    nameAr,
    nameEn,
    materialAr,
    materialEn,
    originAr,
    originEn,
    descriptionAr,
    descriptionEn,
    numericPrice,
    numericOldPrice,
    colours,
    sizes,
    isAr,
    t.categories,
  ]);

  const handleColourField = (colourIdx: number, field: keyof Omit<DraftColour, 'images' | 'id'>, value: string) => {
    setColours((prev) =>
      prev.map((c, idx) => {
        if (idx !== colourIdx) return c;
        const next = { ...c, [field]: value };
        if (field === 'nameAr') {
          next.nameEn = '';
          next.hex = inferHexFromColourName(next.nameAr, '', c.hex);
        } else if (field === 'nameEn') {
          next.hex = inferHexFromColourName(next.nameAr, next.nameEn, c.hex);
        }
        return next;
      }),
    );
  };

  const handleCreateBrand = async () => {
    const ar = newBrandAr.trim();
    if (!ar) {
      setBrandErr(isAr ? 'أدخل اسم الماركة.' : 'Enter a brand name.');
      return;
    }
    const auto = translateArToEn(ar);
    const en = newBrandEn.trim() || (auto.translated && auto.text ? auto.text : ar);
    const rawSlug = slugifyId(en);
    const slug = rawSlug && /^[a-z0-9-]+$/.test(rawSlug) ? rawSlug : `brand-${Date.now()}`;
    setBrandErr(null);
    setSavingBrand(true);
    try {
      if (isSupabaseConfigured) {
        await upsertAdminBrand({ slug, nameAr: ar, nameEn: en, isActive: true });
        const fresh = await listAdminBrands();
        setAdminBrands(fresh);
        void refresh();
      } else {
        setAdminBrands((prev) => [
          ...prev.filter((b) => b.slug !== slug),
          { slug, name: { ar, en }, logoUrl: null, sortOrder: 999, isActive: true },
        ]);
      }
      setBrand(slug);
      setNewBrandAr('');
      setNewBrandEn('');
      setAddingBrand(false);
    } catch (err) {
      console.error('[admin] create brand failed', err);
      setBrandErr(isAr ? 'تعذّر حفظ الماركة.' : 'Could not save brand.');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleCreateCategory = async () => {
    const ar = newCatAr.trim();
    if (!ar) {
      setCategoryErr(isAr ? 'أدخل اسم التصنيف.' : 'Enter a category name.');
      return;
    }
    const auto = translateArToEn(ar);
    const en = newCatEn.trim() || (auto.translated && auto.text ? auto.text : ar);
    const rawSlug = slugifyId(en);
    const slug = rawSlug && /^[a-z0-9-]+$/.test(rawSlug) ? rawSlug : `cat-${Date.now()}`;
    const nextCat: Category = { slug, name: { ar, en }, sortOrder: 200, isActive: true };
    setCategoryErr(null);
    setSavingCategory(true);
    try {
      saveLocalCustomCategory(nextCat);
      if (isSupabaseConfigured) {
        try {
          await upsertAdminCategory({ slug, nameAr: ar, nameEn: en, sortOrder: 200, isActive: true });
          const fresh = await listAdminCategories();
          setAdminCategories(fresh);
        } catch {
          // Table migration may not be applied yet — keep local copy & product.category works as free text.
          setAdminCategories((prev) => [...prev.filter((c) => c.slug !== slug), nextCat]);
        }
        void refresh();
      } else {
        setAdminCategories((prev) => [...prev.filter((c) => c.slug !== slug), nextCat]);
      }
      setCategory(slug as ShoeCategory);
      setNewCatAr('');
      setNewCatEn('');
      setAddingCategory(false);
    } finally {
      setSavingCategory(false);
    }
  };

  const handleAddExtraOption = () => {
    setExtraOptions((prev) => [...prev, createEmptyExtraOption()]);
  };

  const handleUpdateExtraOption = (id: string, field: 'title' | 'valuesText', value: string) => {
    setExtraOptions((prev) =>
      prev.map((opt) => (opt.id === id ? { ...opt, [field]: value } : opt)),
    );
  };

  const handleRemoveExtraOption = (id: string) => {
    setExtraOptions((prev) => prev.filter((opt) => opt.id !== id));
  };

  const handleAngleUrl = (colourIdx: number, angle: AngleKey, value: string) => {
    setColours((prev) =>
      prev.map((c, idx) =>
        idx === colourIdx ? { ...c, images: { ...c.images, [angle]: value } } : c,
      ),
    );
  };

  const processAngleFile = async (colourIdx: number, angle: AngleKey, file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFeedback({
        kind: 'error',
        text: isAr
          ? 'صيغة غير مدعومة. استخدم JPEG أو PNG أو WebP فقط.'
          : 'Unsupported format. Please use JPEG, PNG, or WebP.',
      });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFeedback({
        kind: 'error',
        text: isAr
          ? 'حجم الصورة يتجاوز 5 ميجابايت. اختر صورة أصغر.'
          : 'Image exceeds 5 MB limit. Please choose a smaller file.',
      });
      return;
    }
    try {
      if (isSupabaseConfigured) {
        setFeedback({ kind: 'success', text: isAr ? 'جارٍ ضغط ورفع الصورة (WebP)…' : 'Uploading WebP image…' });
        const publicUrl = await uploadProductImage(file, slugifyId(nameEn || 'draft'));
        handleAngleUrl(colourIdx, angle, publicUrl);
      } else {
        const dataUrl = await compressImageToDataUrl(file);
        handleAngleUrl(colourIdx, angle, dataUrl);
      }
      setFeedback(null);
    } catch {
      setFeedback({
        kind: 'error',
        text: isAr ? 'تعذّر رفع الصورة المختارة.' : 'Could not upload the selected image.',
      });
    }
  };

  const handleAngleUpload = async (
    colourIdx: number,
    angle: AngleKey,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await processAngleFile(colourIdx, angle, file);
    } finally {
      e.target.value = '';
    }
  };

  const handleAngleDrop = async (
    colourIdx: number,
    angle: AngleKey,
    e: React.DragEvent<HTMLDivElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverKey(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processAngleFile(colourIdx, angle, file);
      return;
    }
    const droppedUrl =
      e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (droppedUrl && /^https?:\/\//i.test(droppedUrl.trim())) {
      handleAngleUrl(colourIdx, angle, droppedUrl.trim());
      setFeedback(null);
    }
  };

  const handleAnglePaste = async (
    colourIdx: number,
    angle: AngleKey,
    e: React.ClipboardEvent<HTMLElement>,
    allowTextUrl = false,
  ) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            await processAngleFile(colourIdx, angle, file);
            return;
          }
        }
      }
    }
    if (allowTextUrl) {
      const pastedText = e.clipboardData?.getData('text/plain')?.trim();
      if (pastedText && /^https?:\/\//i.test(pastedText)) {
        e.preventDefault();
        handleAngleUrl(colourIdx, angle, pastedText);
        setFeedback(null);
      }
    }
  };

  const handleAddColour = () => {
    setColours((prev) => [...prev, createEmptyColour(prev.length)]);
  };

  const handleRemoveColour = (colourIdx: number) => {
    setColours((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== colourIdx)));
  };

  const handleToggleSize = (eu: number) => {
    setSizes((prev) =>
      prev.map((s) => (s.eu === eu ? { ...s, available: !s.available } : s)),
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setEditingDbId(undefined);
    setStep(1);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setNameAr('');
    setNameEn('');
    setBrand('khutwa');
    setCategory('eastern');
    setGender('men');
    setOriginAr('صناعة سعودية');
    setOriginEn('Handcrafted in Saudi Arabia');
    setMaterialAr('');
    setMaterialEn('');
    setDescriptionAr('');
    setDescriptionEn('');
    setPriceSar('');
    setOldPriceSar('');
    setIsNew(true);
    setFit('true');
    setSizes(DEFAULT_SIZES);
    setColours([createEmptyColour(0)]);
    setExtraOptions([]);
    setHighlightsText('');
    setDetailedSpecs({ ...EMPTY_DETAILED_SPECS });
    setFeedback(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!nameAr.trim()) {
      setFeedback({
        kind: 'error',
        text: isAr ? 'يرجى إدخال اسم الحذاء بالعربية.' : 'Please enter the Arabic product name.',
      });
      return;
    }

    if (numericPrice <= 0) {
      setFeedback({
        kind: 'error',
        text: isAr ? 'يرجى إدخال سعر صحيح أكبر من صفر.' : 'Please enter a valid price greater than 0.',
      });
      return;
    }

    const hasSideImage = colours.some((c) => c.images.side.trim().length > 0);
    if (!hasSideImage) {
      setFeedback({
        kind: 'error',
        text: isAr
          ? 'يرجى إضافة صورة «من الجانب» واحدة على الأقل.'
          : 'Please add at least one Side view image.',
      });
      return;
    }

    const baseSku = `KH-${Date.now().toString().slice(-4)}`;
    const autoEn = (ar: string, existing: string) => {
      if (existing.trim()) return existing.trim();
      const tr = translateArToEn(ar);
      return tr.translated && tr.text ? tr.text : ar.trim();
    };
    const builtColours: ShoeColour[] = colours.map((c, idx) => {
      const side = c.images.side.trim() || colours[0].images.side.trim();
      const angle = c.images.front.trim() || side;
      const derivedEn = autoEn(c.nameAr, '');
      const derivedHex = inferHexFromColourName(c.nameAr, derivedEn, c.hex);
      return {
        id: slugifyId(derivedEn || `color-${idx + 1}`),
        name: {
          ar: c.nameAr.trim() || `لون ${idx + 1}`,
          en: derivedEn || `Colour ${idx + 1}`,
        },
        hex: derivedHex,
        sku: c.sku.trim() || baseSku,
        images: {
          side,
          angle,
          ...(c.images.front.trim() ? { front: c.images.front.trim() } : {}),
          ...(c.images.right.trim() ? { right: c.images.right.trim() } : {}),
          ...(c.images.top.trim() ? { top: c.images.top.trim() } : {}),
          ...(c.images.sole.trim() ? { sole: c.images.sole.trim() } : {}),
          ...(c.images.rear.trim() ? { rear: c.images.rear.trim() } : {}),
        },
      };
    });

    const cleanedExtraOptions: ExtraOption[] = extraOptions
      .map((opt) => ({
        title: opt.title.trim(),
        values: opt.valuesText
          .split(/[,،]+/)
          .map((v) => v.trim())
          .filter(Boolean),
      }))
      .filter((opt) => opt.title.length > 0 && opt.values.length > 0);

    const cleanedHighlights = highlightsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const cleanedSpecs: DetailedSpecs = {};
    for (const field of DETAILED_SPEC_FIELDS) {
      const val = detailedSpecs[field.key].trim();
      if (val) cleanedSpecs[field.key] = val;
    }
    const hasDetailedSpecs = Object.keys(cleanedSpecs).length > 0;

    const resolvedNameEn = autoEn(nameAr, nameEn);
    const resolvedOriginEn = autoEn(originAr || 'صناعة سعودية', originEn);
    const resolvedMaterialEn = autoEn(materialAr || 'جلد طبيعي عالي الجودة', materialEn);
    const resolvedDescriptionEn = autoEn(descriptionAr || nameAr, descriptionEn);

    const id = editingId ?? slugifyId(resolvedNameEn || `product-${Date.now()}`);
    const categoryText = categoryName(category, 'ar');
    const finalShoe: ShoeProductWithOptions = {
      id,
      category,
      brand,
      gender,
      isNew,
      rating: 5.0,
      reviewCount: 0,
      fit,
      name: {
        ar: nameAr.trim(),
        en: resolvedNameEn || nameAr.trim(),
      },
      typeLabel: {
        ar: `${categoryText} · ${materialAr.trim() || 'جلد طبيعي'}`,
        en: `${categoryText} · ${resolvedMaterialEn || 'Natural Leather'}`,
      },
      origin: {
        ar: originAr.trim() || 'صناعة سعودية',
        en: resolvedOriginEn || 'Saudi Arabia',
      },
      material: {
        ar: materialAr.trim() || 'جلد طبيعي عالي الجودة',
        en: resolvedMaterialEn || 'Premium natural leather',
      },
      description: {
        ar: descriptionAr.trim() || nameAr.trim(),
        en: resolvedDescriptionEn || nameAr.trim(),
      },
      priceSar: numericPrice,
      oldPriceSar: numericOldPrice > numericPrice ? numericOldPrice : undefined,
      colours: builtColours,
      sizes,
      ...(cleanedExtraOptions.length > 0 ? { extraOptions: cleanedExtraOptions } : {}),
      ...(cleanedHighlights.length > 0 ? { highlights: cleanedHighlights } : {}),
      ...(hasDetailedSpecs ? { detailedSpecs: cleanedSpecs } : {}),
      searchTags: [
        nameAr.trim(),
        nameEn.trim(),
        brand,
        category,
        materialAr.trim(),
        materialEn.trim(),
      ].filter(Boolean),
    };

    if (!isSupabaseConfigured) {
      setFeedback({
        kind: 'error',
        text: isAr
          ? 'اربط متغيرات Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) لحفظ المنتجات.'
          : 'Configure Supabase env vars to save products.',
      });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveAdminProduct({ ...finalShoe, dbId: editingDbId }, Boolean(editingId));
      setAdminProducts((prev) => [saved, ...prev.filter((p) => p.dbId !== saved.dbId)]);
      void refresh();
      const okMsg = editingId
        ? isAr ? 'تم تحديث المنتج بنجاح.' : 'Product updated successfully.'
        : isAr ? 'تم حفظ المنتج ونشره في المتجر.' : 'Product saved and published.';
      if (!editingId) resetForm();
      setFeedback({ kind: 'success', text: okMsg });
    } catch (err) {
      console.error('[admin] save failed', err);
      setFeedback({
        kind: 'error',
        text: isAr ? 'تعذّر حفظ المنتج في قاعدة البيانات.' : 'Could not save product to the database.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditSaved = (shoe: ShoeProduct) => {
    setEditingId(shoe.id);
    setEditingDbId(shoe.dbId);
    setNameAr(shoe.name.ar);
    setNameEn(shoe.name.en);
    setBrand(shoe.brand);
    setCategory(shoe.category);
    setGender(shoe.gender);
    setOriginAr(shoe.origin.ar);
    setOriginEn(shoe.origin.en);
    setMaterialAr(shoe.material.ar);
    setMaterialEn(shoe.material.en);
    setDescriptionAr(shoe.description.ar);
    setDescriptionEn(shoe.description.en);
    setPriceSar(String(shoe.priceSar));
    setOldPriceSar(shoe.oldPriceSar ? String(shoe.oldPriceSar) : '');
    setIsNew(Boolean(shoe.isNew));
    setFit(shoe.fit);
    setSizes(shoe.sizes.length ? shoe.sizes : DEFAULT_SIZES);
    setColours(shoe.colours.map(toDraftColour));
    const existingOpts = (shoe as ShoeProductWithOptions).extraOptions;
    setExtraOptions(
      Array.isArray(existingOpts)
        ? existingOpts.map((opt, idx) => ({
            id: `opt-${Date.now()}-${idx}`,
            title: opt.title,
            valuesText: opt.values.join('، '),
          }))
        : [],
    );
    const existingHighlights = (shoe as ShoeProductWithOptions).highlights;
    setHighlightsText(Array.isArray(existingHighlights) ? existingHighlights.join('\n') : '');
    const existingSpecs = (shoe as ShoeProductWithOptions).detailedSpecs;
    setDetailedSpecs({
      outerMaterial: existingSpecs?.outerMaterial ?? '',
      soleMaterial: existingSpecs?.soleMaterial ?? '',
      closureType: existingSpecs?.closureType ?? '',
      specialFeatures: existingSpecs?.specialFeatures ?? '',
      waterResistance: existingSpecs?.waterResistance ?? '',
      cushioningLevel: existingSpecs?.cushioningLevel ?? '',
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="page">
      <Header onBrandClick={onBack} isAdminView />

      <main className="ap-main">
        <header className="ap-head">
          <div className="ap-head-actions">
            <button type="button" className="ap-btn-secondary" onClick={onBack}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
                <path d="M2 7h20" />
              </svg>
              <span>{isAr ? 'المتجر' : 'Store'}</span>
            </button>
            <button type="button" className="ap-btn-secondary" onClick={resetForm}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>{isAr ? 'إعادة تعيين' : 'Reset'}</span>
            </button>
            {onSignOut && (
              <button type="button" className="ap-btn-secondary" onClick={onSignOut}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>{isAr ? 'تسجيل الخروج' : 'Sign out'}</span>
              </button>
            )}
          </div>
        </header>

        <form className="ap-layout" onSubmit={handleSubmit}>
          {/* Form Column */}
          <div className="ap-form-col">
            {/* Stepper aligned strictly to the form card width */}
            <nav
              className="ap-stepper"
              style={{ '--ap-progress': `${((step - 1) / 3) * 100}%` } as React.CSSProperties}
              aria-label={isAr ? 'خطوات إضافة المنتج' : 'Product wizard steps'}
            >
              <span className="ap-stepper-track" aria-hidden="true">
                <span className="ap-stepper-fill" />
              </span>
              {([
                { n: 1 as const, ar: 'الأساسيات', en: 'Basics' },
                { n: 2 as const, ar: 'السعر والمقاسات', en: 'Pricing & Sizes' },
                { n: 3 as const, ar: 'الألوان والصور', en: 'Colours & Photos' },
                { n: 4 as const, ar: 'المراجعة والنشر', en: 'Review & Publish' },
              ]).map((s) => (
                <button
                  key={s.n}
                  type="button"
                  className={`ap-step-item${step === s.n ? ' is-active' : ''}${step > s.n ? ' is-done' : ''}`}
                  aria-current={step === s.n ? 'step' : undefined}
                  onClick={() => goToStep(s.n)}
                >
                  <span className="ap-step-circle tnums">
                    {step > s.n ? (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    ) : (
                      s.n
                    )}
                  </span>
                  <span className="ap-step-label">{isAr ? s.ar : s.en}</span>
                </button>
              ))}
            </nav>
            {/* 1 · Basic Info (Arabic-only input; English auto-generated on save) */}
            {step === 1 && (
            <section key="step-1" className="ap-card ap-step-panel" data-dir={stepDir}>
              <div className="ap-card-head">
                <h2 className="ap-card-title">
                  {isAr ? 'الأساسيات' : 'Basics'}
                </h2>
              </div>

              <label className="ap-field">
                <span className="ap-label">{isAr ? 'اسم الحذاء' : 'Product Name'}</span>
                <input
                  className="ap-input"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder={isAr ? 'مثال: حذاء شرقي نجدي' : 'e.g. حذاء شرقي نجدي'}
                />
              </label>

              <div className="ap-grid-3">
                <div className="ap-field">
                  <span className="ap-label">{isAr ? 'الماركة' : 'Brand'}</span>
                  <KhutwaSelect
                    value={brand}
                    options={brandOptions.map((b) => ({ value: b.slug, label: b.name[lang] }))}
                    onChange={(v) => setBrand(v as ShoeBrand)}
                    searchPlaceholder={isAr ? 'ابحث عن ماركة…' : 'Search brand…'}
                    footerActionLabel={isAr ? 'إضافة ماركة جديدة' : 'Add new brand'}
                    onFooterAction={(q) => {
                      setNewBrandAr(q);
                      setNewBrandEn('');
                      setBrandErr(null);
                      setAddingBrand(true);
                    }}
                  />
                  {addingBrand && (
                    <div className="ap-inline-brand">
                      <input
                        className="ap-input"
                        value={newBrandAr}
                        onChange={(e) => setNewBrandAr(e.target.value)}
                        placeholder={isAr ? 'اسم الماركة (عربي)' : 'Brand name (AR)'}
                        autoFocus
                      />
                      <input
                        className="ap-input"
                        dir="ltr"
                        value={newBrandEn}
                        onChange={(e) => setNewBrandEn(e.target.value)}
                        placeholder={isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English name (optional)'}
                      />
                      {brandErr && <p className="ap-inline-err">{brandErr}</p>}
                      <div className="ap-inline-brand-actions">
                        <button
                          type="button"
                          className="ap-btn-primary ap-btn-sm"
                          disabled={savingBrand}
                          onClick={handleCreateBrand}
                        >
                          {savingBrand
                            ? isAr ? 'جارٍ الحفظ…' : 'Saving…'
                            : isAr ? 'حفظ واختيار' : 'Save & select'}
                        </button>
                        <button
                          type="button"
                          className="ap-btn-secondary ap-btn-sm"
                          onClick={() => {
                            setAddingBrand(false);
                            setBrandErr(null);
                          }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="ap-field">
                  <span className="ap-label">{isAr ? 'التصنيف' : 'Category'}</span>
                  <KhutwaSelect
                    value={category}
                    options={categoryOptions.map((cat) => ({ value: cat.slug, label: cat.name[lang] }))}
                    onChange={(v) => setCategory(v as ShoeCategory)}
                    searchPlaceholder={isAr ? 'ابحث عن تصنيف…' : 'Search category…'}
                    footerActionLabel={isAr ? 'إضافة تصنيف جديد' : 'Add new category'}
                    onFooterAction={(q) => {
                      setNewCatAr(q);
                      setNewCatEn('');
                      setCategoryErr(null);
                      setAddingCategory(true);
                    }}
                  />
                  {addingCategory && (
                    <div className="ap-inline-brand">
                      <input
                        className="ap-input"
                        value={newCatAr}
                        onChange={(e) => setNewCatAr(e.target.value)}
                        placeholder={isAr ? 'اسم التصنيف (عربي)' : 'Category name (AR)'}
                        autoFocus
                      />
                      <input
                        className="ap-input"
                        dir="ltr"
                        value={newCatEn}
                        onChange={(e) => setNewCatEn(e.target.value)}
                        placeholder={isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English name (optional)'}
                      />
                      {categoryErr && <p className="ap-inline-err">{categoryErr}</p>}
                      <div className="ap-inline-brand-actions">
                        <button
                          type="button"
                          className="ap-btn-primary ap-btn-sm"
                          disabled={savingCategory}
                          onClick={handleCreateCategory}
                        >
                          {savingCategory
                            ? isAr ? 'جارٍ الحفظ…' : 'Saving…'
                            : isAr ? 'حفظ واختيار' : 'Save & select'}
                        </button>
                        <button
                          type="button"
                          className="ap-btn-secondary ap-btn-sm"
                          onClick={() => {
                            setAddingCategory(false);
                            setCategoryErr(null);
                          }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="ap-field">
                  <span className="ap-label">{isAr ? 'الفئة' : 'Gender'}</span>
                  <KhutwaSelect
                    value={gender}
                    options={[
                      { value: 'men', label: isAr ? 'رجالي' : 'Men' },
                      { value: 'women', label: isAr ? 'نسائي' : 'Women' },
                      { value: 'unisex', label: isAr ? 'للجميع' : 'Unisex' },
                      { value: 'kids', label: isAr ? 'أطفال' : 'Kids' },
                    ]}
                    onChange={(v) => setGender(v as ShoeGender)}
                    searchable={false}
                  />
                </div>
              </div>

              <div className="ap-grid-2">
                <label className="ap-field">
                  <span className="ap-label">{isAr ? 'بلد الصناعة' : 'Origin'}</span>
                  <input
                    className="ap-input"
                    value={originAr}
                    onChange={(e) => setOriginAr(e.target.value)}
                    placeholder={isAr ? 'صناعة سعودية' : 'Handcrafted in Saudi Arabia'}
                  />
                </label>
                <label className="ap-field">
                  <span className="ap-label">{isAr ? 'الخامة' : 'Material'}</span>
                  <input
                    className="ap-input"
                    value={materialAr}
                    onChange={(e) => setMaterialAr(e.target.value)}
                    placeholder={isAr ? 'جلد بقر طبيعي مدبوغ' : 'Natural calfskin'}
                  />
                </label>
              </div>

              <label className="ap-field">
                <span className="ap-label">{isAr ? 'الوصف' : 'Description'}</span>
                <textarea
                  className="ap-textarea"
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  placeholder={isAr ? 'وصف مختصر للقصّة والراحة والخامة...' : 'Short description of fit, leather, and sole...'}
                />
              </label>
            </section>
            )}

            {/* 2 · Pricing & Fit */}
            {step === 2 && (
            <section key="step-2" className="ap-card ap-step-panel" data-dir={stepDir}>
              <div className="ap-card-head">
                <h2 className="ap-card-title">
                  {isAr ? 'السعر والمقاسات' : 'Pricing & Sizes'}
                </h2>
                {discountPct > 0 && (
                  <span className="ap-discount-pill tnums">
                    {isAr ? `خصم ${discountPct}%` : `-${discountPct}% OFF`}
                  </span>
                )}
              </div>

              <div className="ap-grid-3">
                <label className="ap-field">
                  <span className="ap-label">
                    {isAr ? 'السعر الحالي' : 'Price'} <span>({t.home.currency})</span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    className="ap-input tnums"
                    value={priceSar}
                    onChange={(e) => setPriceSar(e.target.value)}
                    placeholder="780"
                  />
                </label>
                <label className="ap-field">
                  <span className="ap-label">
                    {isAr ? 'السعر قبل الخصم' : 'Old Price'} <span>({isAr ? 'اختياري' : 'optional'})</span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    className="ap-input tnums"
                    value={oldPriceSar}
                    onChange={(e) => setOldPriceSar(e.target.value)}
                    placeholder="980"
                  />
                </label>
                <div className="ap-field">
                  <span className="ap-label">{isAr ? 'ملاءمة المقاس' : 'Size Fit'}</span>
                  <KhutwaSelect
                    value={fit}
                    options={[
                      { value: 'small', label: isAr ? 'يميل للأصغر' : 'Runs small' },
                      { value: 'true', label: isAr ? 'مناسب تمامًا' : 'True to size' },
                      { value: 'large', label: isAr ? 'يميل للأكبر' : 'Runs large' },
                    ]}
                    onChange={(v) => setFit(v as ShoeFit)}
                    searchable={false}
                  />
                </div>
              </div>

              <div className="ap-toggle-row">
                <label className="ap-check">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                  />
                  <span>{isAr ? 'عرض شارة «جديد» على المنتج' : 'Show "NEW" badge'}</span>
                </label>
              </div>

              <div className="ap-divider" />
              <div className="ap-card-head">
                <h3 className="ap-card-title" style={{ fontSize: 15 }}>
                  {isAr ? 'المقاسات المتوفرة (EU)' : 'Available Sizes (EU)'}
                </h3>
                <span className="ap-card-hint">
                  {isAr ? 'اضغط للتفعيل أو الإيقاف' : 'Click to toggle'}
                </span>
              </div>
              <div className="ap-size-grid">
                {sizes.map((s) => (
                  <button
                    key={s.eu}
                    type="button"
                    className={`ap-size-btn tnums${s.available ? ' is-available' : ''}`}
                    aria-pressed={s.available}
                    onClick={() => handleToggleSize(s.eu)}
                  >
                    {s.eu}
                  </button>
                ))}
              </div>
            </section>
            )}

            {/* 3 · Colours & 6-Angle Photos */}
            {step === 3 && (
            <section key="step-3" className="ap-card ap-step-panel" data-dir={stepDir}>
              <div className="ap-card-head">
                <h2 className="ap-card-title">
                  {isAr ? 'الألوان والصور' : 'Colours & Photos'}
                </h2>
                <button type="button" className="ap-btn-secondary" onClick={handleAddColour}>
                  <PlusIcon size={14} />
                  <span>{isAr ? 'إضافة لون' : 'Add colour'}</span>
                </button>
              </div>

              {colours.map((colour, cIdx) => (
                <div key={colour.id} className="ap-colour-block">
                  <div className="ap-colour-head">
                    <div className="ap-colour-title">
                      <span
                        className="ap-colour-dot"
                        style={{ background: inferHexFromColourName(colour.nameAr, colour.nameEn, colour.hex) }}
                      />
                      <span>
                        {colour.nameAr.trim() ||
                          (isAr ? `اللون ${cIdx + 1}` : `Colour ${cIdx + 1}`)}
                      </span>
                    </div>
                    {colours.length > 1 && (
                      <button
                        type="button"
                        className="ap-btn-danger"
                        onClick={() => handleRemoveColour(cIdx)}
                      >
                        {isAr ? 'حذف اللون' : 'Remove colour'}
                      </button>
                    )}
                  </div>

                  <div className="ap-grid-2">
                    <label className="ap-field">
                      <span className="ap-label">{isAr ? 'اسم اللون' : 'Colour Name'}</span>
                      <div className="ap-color-picker-wrap">
                        <input
                          type="color"
                          className="ap-color-swatch-input"
                          style={{ width: 28, height: 28, borderRadius: 999, padding: 2, border: '1px solid rgba(0,0,0,0.18)', background: 'transparent', cursor: 'pointer', flexShrink: 0 }}
                          value={inferHexFromColourName(colour.nameAr, colour.nameEn, colour.hex)}
                          onChange={(e) => handleColourField(cIdx, 'hex', e.target.value)}
                          title={inferHexFromColourName(colour.nameAr, colour.nameEn, colour.hex)}
                          aria-label={isAr ? 'اختيار درجة اللون يدوياً' : 'Pick colour shade'}
                        />
                        <input
                          className="ap-input"
                          value={colour.nameAr}
                          onChange={(e) => handleColourField(cIdx, 'nameAr', e.target.value)}
                          placeholder={isAr ? 'أسود / رمادي / عسلي...' : 'Black / Grey / Honey...'}
                        />
                      </div>
                    </label>
                    <label className="ap-field">
                      <span className="ap-label">{isAr ? 'رمز الموديل (SKU)' : 'Model Code (SKU)'}</span>
                      <input
                        className="ap-input tnums"
                        dir="ltr"
                        value={colour.sku}
                        onChange={(e) => handleColourField(cIdx, 'sku', e.target.value)}
                        placeholder="KH-101"
                      />
                    </label>
                  </div>

                  {/* 3×2 Angle Photo Upload Grid */}
                  <div className="ap-angles-grid">
                    {ANGLE_SLOTS.map((slot) => {
                      const refKey = `${colour.id}-${slot.key}`;
                      const currentSrc = colour.images[slot.key];
                      const isDragOver = dragOverKey === refKey;
                      return (
                        <div
                          key={slot.key}
                          className={`ap-angle-slot${currentSrc ? ' has-image' : ''}${isDragOver ? ' is-drag-over' : ''}`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverKey !== refKey) setDragOverKey(refKey);
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            setDragOverKey(refKey);
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                              setDragOverKey((prev) => (prev === refKey ? null : prev));
                            }
                          }}
                          onDrop={(e) => handleAngleDrop(cIdx, slot.key, e)}
                        >
                          <div className="ap-angle-top">
                            <span className="ap-angle-name">{slot[lang]}</span>
                            {slot.required && (
                              <span className="ap-angle-req">{isAr ? 'أساسية' : 'Main'}</span>
                            )}
                          </div>

                          <input
                            ref={(el) => {
                              fileInputRefs.current[refKey] = el;
                            }}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => handleAngleUpload(cIdx, slot.key, e)}
                          />

                          <div
                            className="ap-angle-preview"
                            role="button"
                            tabIndex={0}
                            onClick={() => fileInputRefs.current[refKey]?.click()}
                            onPaste={(e) => handleAnglePaste(cIdx, slot.key, e, true)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                fileInputRefs.current[refKey]?.click();
                              }
                            }}
                            aria-label={`${slot[lang]} — ${isAr ? 'رفع صورة أو إفلات أو لصق' : 'Upload, drop, or paste image'}`}
                          >
                            {currentSrc ? (
                              <>
                                <img src={currentSrc} alt={slot[lang]} loading="lazy" decoding="async" />
                                <button
                                  type="button"
                                  className="ap-angle-edit"
                                  aria-label={isAr ? 'معاينة وتعديل الصورة' : 'Preview & crop image'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCropTarget({
                                      colourIdx: cIdx,
                                      angle: slot.key,
                                      src: currentSrc,
                                      label: slot[lang],
                                    });
                                  }}
                                >
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M6 2v14a2 2 0 0 0 2 2h14" />
                                    <path d="M18 22V8a2 2 0 0 0-2-2H2" />
                                  </svg>
                                  <span>{isAr ? 'معاينة' : 'Crop'}</span>
                                </button>
                                <button
                                  type="button"
                                  className="ap-angle-clear"
                                  aria-label={isAr ? 'إزالة الصورة' : 'Clear image'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAngleUrl(cIdx, slot.key, '');
                                  }}
                                >
                                  ×
                                </button>
                              </>
                            ) : (
                              <div className="ap-angle-placeholder">
                                <PlusIcon size={18} />
                                <span>
                                  {isDragOver
                                    ? isAr ? 'أفلت الصورة هنا' : 'Drop here'
                                    : isAr ? 'رفع أو سحب أو لصق' : 'Upload / Drop / Paste'}
                                </span>
                              </div>
                            )}
                          </div>

                          <input
                            type="url"
                            dir="ltr"
                            className="ap-input ap-angle-url"
                            value={currentSrc.startsWith('data:') ? '' : currentSrc}
                            onChange={(e) => handleAngleUrl(cIdx, slot.key, e.target.value)}
                            onPaste={(e) => handleAnglePaste(cIdx, slot.key, e, false)}
                            placeholder={
                              currentSrc.startsWith('data:')
                                ? isAr ? 'صورة مرفوعة من الجهاز' : 'Uploaded from device'
                                : isAr ? 'أو الصق رابط/صورة' : 'Or paste URL/image'
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
            )}

            {/* 4 · Unified Optional Extra Details + Final Review */}
            {step === 4 && (
            <section key="step-4" className="ap-card ap-step-panel" data-dir={stepDir}>
              <div className="ap-card-head">
                <h2 className="ap-card-title">
                  {isAr ? 'المراجعة والتفاصيل الإضافية' : 'Review & Extra Details'}
                </h2>
                <button type="button" className="ap-btn-secondary" onClick={handleAddExtraOption}>
                  <PlusIcon size={14} />
                  <span>{isAr ? 'إضافة تفصيل / خيار' : 'Add option'}</span>
                </button>
              </div>

              <div className="ap-review-grid">
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'الاسم' : 'Name'}</span>
                  <span className="ap-review-v">{nameAr.trim() || '—'}</span>
                </div>
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'السعر' : 'Price'}</span>
                  <span className="ap-review-v tnums">
                    {numericPrice > 0 ? `${numericPrice.toLocaleString('en-US')} ${t.home.currency}` : '—'}
                  </span>
                </div>
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'التصنيف' : 'Category'}</span>
                  <span className="ap-review-v">{categoryName(category, lang)}</span>
                </div>
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'الألوان' : 'Colours'}</span>
                  <span className="ap-review-v tnums">{colours.length}</span>
                </div>
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'المقاسات المتاحة' : 'Active sizes'}</span>
                  <span className="ap-review-v tnums">
                    {sizes.filter((s) => s.available).length} / {sizes.length}
                  </span>
                </div>
                <div className="ap-review-item">
                  <span className="ap-review-k">{isAr ? 'الصور المرفوعة' : 'Uploaded photos'}</span>
                  <span className="ap-review-v tnums">
                    {colours.reduce((sum, c) => sum + Object.values(c.images).filter(Boolean).length, 0)}
                  </span>
                </div>
              </div>

              <p className="ap-card-hint">
                {isAr
                  ? 'قسم اختياري — أي حقل يُترك فارغًا يختفي تلقائياً من صفحة المنتج.'
                  : 'Optional — empty fields stay hidden on the product page.'}
              </p>

              {/* Key Highlights */}
              <label className="ap-field">
                <span className="ap-label">
                  {isAr ? 'أهم المميزات' : 'Key Highlights'}{' '}
                  <span>({isAr ? 'ميزة في كل سطر — اختياري' : 'one per line — optional'})</span>
                </span>
                <textarea
                  className="ap-textarea"
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder={
                    isAr
                      ? 'خفة وزن استثنائية للمشي اليومي\nنعل داخلي مبطّن يدعم قوس القدم'
                      : 'Ultra-lightweight for daily walking\nCushioned insole with arch support'
                  }
                />
              </label>

              {/* Unified Technical & Custom Specs Grid */}
              <div className="ap-grid-2">
                {DETAILED_SPEC_FIELDS.map((field) => (
                  <label key={field.key} className="ap-field">
                    <span className="ap-label">{field[lang]}</span>
                    <input
                      className="ap-input"
                      value={detailedSpecs[field.key]}
                      onChange={(e) =>
                        setDetailedSpecs((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={isAr ? field.placeholderAr : field.placeholderEn}
                    />
                  </label>
                ))}

                {extraOptions.map((opt) => (
                  <div key={opt.id} className="ap-field ap-custom-spec">
                    <div className="ap-custom-spec-head">
                      <input
                        className="ap-custom-spec-label"
                        value={opt.title}
                        onChange={(e) => handleUpdateExtraOption(opt.id, 'title', e.target.value)}
                        placeholder={isAr ? 'اسم التفصيل (مثال: ارتفاع الكعب)' : 'Spec name (e.g. Heel height)'}
                      />
                      <button
                        type="button"
                        className="ap-custom-spec-del"
                        onClick={() => handleRemoveExtraOption(opt.id)}
                        aria-label={isAr ? 'حذف التفصيل' : 'Remove spec'}
                        title={isAr ? 'حذف' : 'Remove'}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 6h18" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                    <input
                      className="ap-input"
                      value={opt.valuesText}
                      onChange={(e) => handleUpdateExtraOption(opt.id, 'valuesText', e.target.value)}
                      placeholder={isAr ? 'القيمة (مثال: 8.5 سم أو دائري)' : 'Value (e.g. 8.5 cm or Round)'}
                    />
                  </div>
                ))}
              </div>
            </section>
            )}

            {/* Wizard Navigation / Submit Bar */}
            <div className="ap-wizard-nav">
              {feedback && (
                <p className={`ap-msg ${feedback.kind === 'error' ? 'is-error' : 'is-success'}`} role="status">
                  {feedback.text}
                </p>
              )}
              <div className="ap-wizard-nav-actions">
                {step > 1 && (
                  <button
                    type="button"
                    className="ap-btn-secondary ap-btn-nav"
                    onClick={() => goToStep((step - 1) as 1 | 2 | 3 | 4)}
                  >
                    <svg className="ap-arrow-prev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={isAr ? 'm9 18 6-6-6-6' : 'm15 18-6-6 6-6'} />
                    </svg>
                    <span>{isAr ? 'السابق' : 'Previous'}</span>
                  </button>
                )}
                {step < 4 ? (
                  <button
                    type="button"
                    className="ap-btn-primary ap-btn-nav"
                    onClick={() => goToStep((step + 1) as 1 | 2 | 3 | 4)}
                  >
                    <span>{isAr ? 'التالي' : 'Next'}</span>
                    <svg className="ap-arrow-next" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={isAr ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
                    </svg>
                  </button>
                ) : (
                  <button type="submit" className="ap-btn-primary ap-btn-nav" disabled={saving}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>
                      {saving
                        ? isAr ? 'جارٍ الحفظ…' : 'Saving…'
                        : editingId
                          ? isAr ? 'حفظ التعديلات' : 'Save changes'
                          : isAr ? 'حفظ ونشر في المتجر' : 'Save & publish'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Live Preview Column */}
          <aside className="ap-preview-col" aria-label={isAr ? 'معاينة حية للبطاقة' : 'Live card preview'}>
            <div className="ap-preview-label">
              <span>{isAr ? 'معاينة حية لبطاقة المتجر' : 'Live Card Preview'}</span>
              <span className="tnums">{colours.length} {isAr ? 'ألوان' : 'colours'}</span>
            </div>

            <ShoeCard shoe={previewShoe} onSelect={() => undefined} />
          </aside>
        </form>

        {/* Owner's Saved Products with Search, Filters, Sort, Pagination & Confirm Delete */}
        {customProducts.length > 0 && (
          <section className="ap-card ap-saved-section">
            <div className="ap-card-head">
              <h2 className="ap-card-title tnums">
                {hasActiveListFilters
                  ? isAr
                    ? `المنتجات المضافة (${filteredSavedProducts.length} من ${customProducts.length})`
                    : `Added Products (${filteredSavedProducts.length} of ${customProducts.length})`
                  : isAr
                    ? `المنتجات المضافة (${customProducts.length})`
                    : `Added Products (${customProducts.length})`}
              </h2>
              {deleteNotice && (
                <span className="ap-msg is-success" role="status" style={{ padding: '5px 12px', fontSize: 12 }}>
                  {deleteNotice}
                </span>
              )}
            </div>

            {/* Search + Filters + Sort Bar */}
            <div className="ap-list-toolbar">
              <div className="ap-list-search-wrap">
                <svg className="ap-list-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="text"
                  className="ap-input ap-list-search"
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث بالاسم أو رمز الموديل (SKU)…' : 'Search by name or SKU…'}
                />
                {listQuery && (
                  <button
                    type="button"
                    className="ap-list-search-clear"
                    onClick={() => setListQuery('')}
                    aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="ap-list-filters">
                <KhutwaSelect
                  value={listGender}
                  options={[
                    { value: 'all', label: isAr ? 'الفئة: الكل' : 'Gender: All' },
                    { value: 'men', label: isAr ? 'رجالي' : 'Men' },
                    { value: 'women', label: isAr ? 'نسائي' : 'Women' },
                    { value: 'kids', label: isAr ? 'أطفال / بناتي' : 'Kids' },
                    { value: 'unisex', label: isAr ? 'للجميع' : 'Unisex' },
                  ]}
                  onChange={(v) => setListGender(v as 'all' | ShoeGender)}
                  searchable={false}
                />
                <KhutwaSelect
                  value={listBrand}
                  options={[
                    { value: 'all', label: isAr ? 'الماركة: الكل' : 'Brand: All' },
                    ...brandOptions.map((b) => ({ value: b.slug, label: b.name[lang] })),
                  ]}
                  onChange={setListBrand}
                  searchPlaceholder={isAr ? 'ابحث عن ماركة…' : 'Search brand…'}
                />
                <KhutwaSelect
                  value={listCategory}
                  options={[
                    { value: 'all', label: isAr ? 'التصنيف: الكل' : 'Category: All' },
                    ...categoryOptions.map((c) => ({ value: c.slug, label: c.name[lang] })),
                  ]}
                  onChange={setListCategory}
                  searchPlaceholder={isAr ? 'ابحث عن تصنيف…' : 'Search category…'}
                />
                <KhutwaSelect
                  value={listSort}
                  options={[
                    { value: 'newest', label: isAr ? 'الترتيب: الأحدث' : 'Sort: Newest' },
                    { value: 'price-asc', label: isAr ? 'السعر: الأقل للأعلى' : 'Price: Low to high' },
                    { value: 'price-desc', label: isAr ? 'السعر: الأعلى للأقل' : 'Price: High to low' },
                  ]}
                  onChange={(v) => setListSort(v as 'newest' | 'price-asc' | 'price-desc')}
                  searchable={false}
                />
              </div>
            </div>

            {pagedSavedProducts.length === 0 ? (
              <div className="ap-list-empty">
                <p>{isAr ? 'لا توجد منتجات مطابقة لبحثك' : 'No products match your search'}</p>
                <button type="button" className="ap-btn-secondary" onClick={resetListFilters}>
                  {isAr ? 'إعادة تعيين الفلاتر' : 'Reset filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="ap-saved-list">
                  {pagedSavedProducts.map((item) => {
                    const firstSku = item.colours[0]?.sku;
                    return (
                      <article key={item.id} className="ap-saved-item">
                        <img
                          className="ap-saved-thumb"
                          src={item.colours[0]?.images.side || FALLBACK_PREVIEW_IMG}
                          alt={item.name[lang]}
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="ap-saved-info">
                          <h3 className="ap-saved-name">{item.name[lang]}</h3>
                          <p className="ap-saved-meta tnums">
                            {item.priceSar.toLocaleString('en-US')} {t.home.currency} · {item.colours.length}{' '}
                            {isAr ? 'ألوان' : 'colours'}
                            {firstSku ? ` · ${firstSku}` : ''}
                          </p>
                        </div>
                        <div className="ap-saved-actions">
                          <button
                            type="button"
                            className="ap-btn-secondary"
                            onClick={() => handleEditSaved(item)}
                          >
                            {isAr ? 'تعديل' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            className="ap-btn-danger"
                            disabled={saving || deleting}
                            onClick={() => {
                              setDeleteErr(null);
                              setDeleteTarget(item);
                            }}
                          >
                            {isAr ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalListPages > 1 && (
                  <div className="ap-pagination">
                    <button
                      type="button"
                      className="ap-btn-secondary ap-btn-sm"
                      disabled={safeListPage <= 1}
                      onClick={() => setListPage((p) => Math.max(1, p - 1))}
                    >
                      {isAr ? 'السابق' : 'Previous'}
                    </button>
                    <span className="ap-page-indicator tnums">
                      {isAr ? `صفحة ${safeListPage} من ${totalListPages}` : `Page ${safeListPage} of ${totalListPages}`}
                    </span>
                    <button
                      type="button"
                      className="ap-btn-secondary ap-btn-sm"
                      disabled={safeListPage >= totalListPages}
                      onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
                    >
                      {isAr ? 'التالي' : 'Next'}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      <Footer onOpenIdentity={onOpenIdentity} />

      {deleteTarget && (
        <div
          className="ap-crop-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ap-del-title"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div className="ap-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ap-crop-head">
              <h3 id="ap-del-title" className="ap-crop-title">
                {isAr ? 'تأكيد حذف المنتج' : 'Confirm Delete'}
              </h3>
              <button
                type="button"
                className="ap-crop-close"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                ×
              </button>
            </div>

            <div className="ap-del-preview">
              <img
                src={deleteTarget.colours[0]?.images.side || FALLBACK_PREVIEW_IMG}
                alt={deleteTarget.name[lang]}
                loading="lazy"
                decoding="async"
              />
              <div>
                <p className="ap-del-name">{deleteTarget.name[lang]}</p>
                {deleteTarget.colours[0]?.sku && (
                  <p className="ap-del-sku tnums" dir="ltr">
                    {deleteTarget.colours[0].sku}
                  </p>
                )}
              </div>
            </div>

            <p className="ap-del-warning">
              {isAr
                ? 'تحذير: هذا الحذف نهائي وسيزيل المنتج من المتجر ولا يمكن التراجع عنه.'
                : 'Warning: This deletion is permanent and cannot be undone.'}
            </p>

            {deleteErr && <p className="ap-msg is-error">{deleteErr}</p>}

            <div className="ap-del-actions">
              <button
                type="button"
                className="ap-btn-secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                className="ap-btn-danger-solid"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting
                  ? isAr ? 'جارٍ الحذف…' : 'Deleting…'
                  : isAr ? 'تأكيد الحذف' : 'Confirm delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cropTarget && (
        <ImageCropModal
          src={cropTarget.src}
          label={cropTarget.label}
          isAr={isAr}
          onClose={() => setCropTarget(null)}
          onApply={async (file) => {
            await processAngleFile(cropTarget.colourIdx, cropTarget.angle, file);
          }}
        />
      )}
    </div>
  );
}
