import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { CategoryFilter } from './components/CategoryDrawer';
import { CartProvider } from './contexts/CartContext';
import { FavouriteProvider } from './contexts/FavoriteContext';
import { ProductsProvider, useProducts } from './contexts/ProductsContext';
import { ThemeProvider } from './contexts/ThemeContext';
import type { ShoeProduct } from './data/types';
import { LangProvider } from './i18n/LangContext';
import { HomeCatalog } from './pages/HomeCatalog';
import { ProductDetail } from './pages/ProductDetail';

/* Code-split: admin console (supabase-js, AddProduct) and preview pages never ship to buyers. */
const AdminApp = lazy(() => import('./admin/AdminApp'));
const IdentityPreview = lazy(() =>
  import('./pages/IdentityPreview').then((m) => ({ default: m.IdentityPreview })),
);
const InterfacePreview = lazy(() =>
  import('./pages/InterfacePreview').then((m) => ({ default: m.InterfacePreview })),
);

type AdminSection = 'login' | 'products';

type ActiveView =
  | { kind: 'catalog' }
  | { kind: 'product'; slug: string }
  | { kind: 'admin'; section: AdminSection }
  | { kind: 'identity' }
  | { kind: 'interface' };

function parseViewFromHash(): ActiveView {
  if (typeof window === 'undefined') return { kind: 'catalog' };
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'admin/login') return { kind: 'admin', section: 'login' };
  if (hash === 'admin' || hash.startsWith('admin/') || hash === 'add-product') {
    return { kind: 'admin', section: 'products' };
  }
  if (hash === 'identity') return { kind: 'identity' };
  if (hash === 'interface') return { kind: 'interface' };
  if (hash.startsWith('product/')) {
    const slug = decodeURIComponent(hash.slice('product/'.length));
    if (slug) return { kind: 'product', slug };
  }
  return { kind: 'catalog' };
}

function hashForView(view: ActiveView): string {
  if (view.kind === 'product') return `#/product/${encodeURIComponent(view.slug)}`;
  if (view.kind === 'admin') return view.section === 'login' ? '#/admin/login' : '#/admin';
  if (view.kind === 'identity') return '#/identity';
  if (view.kind === 'interface') return '#/interface';
  return '#/';
}

function PageFallback() {
  return <div className="page" aria-busy="true" style={{ minHeight: '60vh' }} />;
}

/** Renders the lean catalog entry instantly, then swaps in the full detail. */
function ProductRoute({
  slug,
  onBack,
  onSelectCategory,
  onSelectGender,
  onOpenIdentity,
}: {
  slug: string;
  onBack: () => void;
  onSelectCategory: (category: string) => void;
  onSelectGender: (gender: ShoeProduct['gender']) => void;
  onOpenIdentity: () => void;
}) {
  const { getProduct, loadProductDetail, status } = useProducts();
  const [shoe, setShoe] = useState<ShoeProduct | undefined>(() => getProduct(slug));
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    const quick = getProduct(slug);
    if (quick) setShoe(quick);
    loadProductDetail(slug)
      .then((full) => {
        if (!alive) return;
        if (full) setShoe(full);
        else setMissing(true);
      })
      .catch(() => alive && !quick && setMissing(true));
    return () => {
      alive = false;
    };
  }, [slug, getProduct, loadProductDetail]);

  useEffect(() => {
    if (missing && status !== 'loading') onBack();
  }, [missing, status, onBack]);

  if (!shoe) return <PageFallback />;
  return (
    <ProductDetail
      key={shoe.id}
      shoe={shoe}
      onBack={onBack}
      onSelectCategory={onSelectCategory}
      onSelectGender={onSelectGender}
      onOpenIdentity={onOpenIdentity}
    />
  );
}

function AppContent() {
  const { prefetchProduct } = useProducts();
  const [view, setView] = useState<ActiveView>(parseViewFromHash);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [activeGender, setActiveGender] = useState<'all' | 'men' | 'women' | 'kids' | 'unisex'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      setView(parseViewFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // Subtle owner shortcut: Ctrl+Shift+A opens admin sign-in (hidden from public menus)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.location.hash = '#/admin/login';
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navigate = useCallback((next: ActiveView) => {
    setView(next);
    const targetHash = hashForView(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCatalog = useCallback(() => navigate({ kind: 'catalog' }), [navigate]);
  const openCategoryInCatalog = useCallback(
    (category: string) => {
      setActiveCategory(category);
      navigate({ kind: 'catalog' });
    },
    [navigate],
  );
  const openGenderInCatalog = useCallback(
    (gender: ShoeProduct['gender']) => {
      setActiveCategory('all');
      setActiveGender(gender);
      navigate({ kind: 'catalog' });
    },
    [navigate],
  );
  const openProduct = useCallback(
    (shoe: ShoeProduct) => {
      prefetchProduct(shoe.id);
      navigate({ kind: 'product', slug: shoe.id });
    },
    [navigate, prefetchProduct],
  );
  const openIdentity = useCallback(() => navigate({ kind: 'identity' }), [navigate]);
  const openInterface = useCallback(() => navigate({ kind: 'interface' }), [navigate]);
  const openAdmin = useCallback(
    (section: AdminSection) => navigate({ kind: 'admin', section }),
    [navigate],
  );

  if (view.kind === 'catalog') {
    return (
      <HomeCatalog
        activeCategory={activeCategory}
        activeGender={activeGender}
        searchQuery={searchQuery}
        onCategoryChange={setActiveCategory}
        onGenderChange={setActiveGender}
        onSearchChange={setSearchQuery}
        onSelectShoe={openProduct}
        onOpenIdentity={openIdentity}
        onOpenInterface={openInterface}
      />
    );
  }
  if (view.kind === 'product') {
    return (
      <ProductRoute
        slug={view.slug}
        onBack={openCatalog}
        onSelectCategory={openCategoryInCatalog}
        onSelectGender={openGenderInCatalog}
        onOpenIdentity={openIdentity}
      />
    );
  }
  return (
    <Suspense fallback={<PageFallback />}>
      {view.kind === 'admin' ? (
        <AdminApp section={view.section} onNavigate={openAdmin} onExit={openCatalog} onOpenIdentity={openIdentity} />
      ) : view.kind === 'identity' ? (
        <IdentityPreview onBack={openCatalog} />
      ) : (
        <InterfacePreview onBack={openCatalog} onOpenIdentity={openIdentity} />
      )}
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <ProductsProvider>
          <FavouriteProvider>
            <CartProvider>
              <AppContent />
            </CartProvider>
          </FavouriteProvider>
        </ProductsProvider>
      </LangProvider>
    </ThemeProvider>
  );
}
