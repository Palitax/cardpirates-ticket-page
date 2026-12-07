import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Search,
  ShoppingBag,
  Store,
  X,
  ArrowUpDown,
} from 'lucide-react';
import {
  shopifyService,
  CATEGORY_LABELS,
  TCG_LABELS,
  getShopProductUrl,
  type ShopCategory,
  type ShopProduct,
} from '../services/shopify';
import type { CartItem } from '../components/CartDrawer';
import { formatPrice } from '../utils/formatters';

interface ShopPageProps {
  onAddToCart: (item: CartItem) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';

const CATEGORY_ORDER: ShopCategory[] = [
  'Display',
  'Booster',
  'Single',
  'Accessory',
  'Figure',
  'Other',
];

function ProductGridCard({
  product,
  onAddToCart,
}: {
  product: ShopProduct;
  onAddToCart: (item: CartItem) => void;
}) {
  const primaryVariant =
    product.variants.nodes.find((v) => v.availableForSale) || product.variants.nodes[0];
  const isSoldOut =
    product.stockStatus === 'out_of_stock' ||
    !primaryVariant ||
    primaryVariant.availableForSale === false ||
    primaryVariant.quantityAvailable === 0;

  const isOnSale =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price;
  const productUrl = getShopProductUrl(product);
  const imageUrl = product.images.nodes[0]?.url;
  const variantTitle =
    primaryVariant?.title && primaryVariant.title.toLowerCase() !== 'default title'
      ? primaryVariant.title
      : CATEGORY_LABELS[product.category];

  const handleQuickAdd = () => {
    if (isSoldOut || !primaryVariant) return;
    onAddToCart({
      id: primaryVariant.id,
      eventId: product.id,
      eventTitle: product.title,
      variantId: primaryVariant.id,
      variantTitle,
      price: primaryVariant.price,
      quantity: 1,
      availableForSale: primaryVariant.availableForSale,
      quantityAvailable: primaryVariant.quantityAvailable,
      image: imageUrl,
      itemType: 'shop',
      productUrl,
    });
  };

  return (
    <article className="cp-product-card group flex flex-col bg-zinc-950 border border-zinc-800/90 hover:border-zinc-600 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/30">
      {/* Product Image Stage */}
      <div className="relative aspect-square w-full bg-zinc-900/50 border-b border-zinc-900 flex items-center justify-center p-5 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-zinc-600">
            <Package size={36} aria-hidden="true" />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              {CATEGORY_LABELS[product.category]}
            </span>
          </div>
        )}

        {/* Top Left Status Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {isSoldOut ? (
            <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md">
              Ausverkauft
            </span>
          ) : product.isPreorder ? (
            <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md">
              {product.preorderBadge || 'Vorbestellung'}
            </span>
          ) : product.stockStatus === 'low_stock' ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md">
              Wenig verfügbar
            </span>
          ) : null}

          {isOnSale && !isSoldOut && (
            <span className="px-2.5 py-1 rounded-full bg-white text-black text-[10px] font-black uppercase tracking-wider shadow-sm">
              Sale
            </span>
          )}
        </div>
      </div>

      {/* Product Body */}
      <div className="flex-1 p-4 flex flex-col justify-between gap-4 text-left">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            <span>{product.tcg !== 'generic' ? TCG_LABELS[product.tcg] : CATEGORY_LABELS[product.category]}</span>
            {product.setVersion && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-400">{product.setVersion}</span>
              </>
            )}
          </div>

          <h3 className="text-sm font-extrabold text-white leading-snug line-clamp-2 group-hover:text-zinc-100">
            <Link to={productUrl} className="cp-card-link">
              {product.title}
            </Link>
          </h3>

          {product.language && (
            <p className="text-[11px] text-zinc-400 font-medium">{product.language}</p>
          )}
        </div>

        <footer className="space-y-3 pt-2 border-t border-zinc-900">
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-base font-black ${isOnSale ? 'text-rose-400' : 'text-white'}`}>
                {formatPrice(product.price, product.currencyCode)}
              </span>
              {isOnSale && product.compareAtPrice && (
                <span className="text-xs text-zinc-500 line-through font-semibold">
                  {formatPrice(product.compareAtPrice, product.currencyCode)}
                </span>
              )}
            </div>
            <p className="text-[10px] text-zinc-500 leading-tight">
              {product.taxType === 'differential'
                ? '§ 25a UStG, zzgl. Versand'
                : 'inkl. MwSt., zzgl. Versand'}
            </p>
          </div>

          {isSoldOut ? (
            <button
              type="button"
              disabled
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 font-extrabold text-xs cursor-not-allowed"
            >
              Ausverkauft
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs border border-white transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>{product.isPreorder ? 'Vorbestellen' : 'In den Warenkorb'}</span>
            </button>
          )}
        </footer>
      </div>
    </article>
  );
}

export default function ShopPage({ onAddToCart }: ShopPageProps) {
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ShopCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    document.title = 'Shop | Cardpirates';
    let mounted = true;
    setLoading(true);
    shopifyService
      .getShopProducts(100)
      .then((res) => {
        if (mounted) setProducts(res);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Available category tabs (always show "Alle" & "Displays", plus any other populated categories)
  const availableCategories = useMemo(() => {
    const present = new Set<ShopCategory>(products.map((p) => p.category));
    const list: ShopCategory[] = ['Display'];
    for (const cat of CATEGORY_ORDER) {
      if (cat !== 'Display' && present.has(cat)) {
        list.push(cat);
      }
    }
    return list;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (q) {
        const haystack = [
          p.title,
          p.handle,
          p.vendor,
          p.manufacturer,
          p.setVersion,
          p.productType,
          ...(p.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'name_asc') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'de'));
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const displayProducts = useMemo(
    () => filteredProducts.filter((p) => p.category === 'Display'),
    [filteredProducts]
  );

  const nonDisplayProducts = useMemo(
    () => filteredProducts.filter((p) => p.category !== 'Display'),
    [filteredProducts]
  );

  const hasActiveFilters = selectedCategory !== 'all' || searchQuery.trim() !== '' || sortBy !== 'featured';

  return (
    <div className="px-4 sm:px-6 pb-24 pt-20 md:pt-16 lg:pt-6 max-w-4xl mx-auto space-y-8 text-left animate-fade-in">
      {/* Top Breadcrumb Bar */}
      <nav className="flex items-center justify-between py-2 border-b border-zinc-900 text-xs">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors font-bold min-h-[36px]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Zurück zur Startseite</span>
        </Link>
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          Cardpirates Store
        </span>
      </nav>

      {/* Shop Header */}
      <header className="space-y-2.5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-bold uppercase tracking-widest text-zinc-300">
          <Store size={12} aria-hidden="true" />
          <span>Offizieller Online-Shop</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
          Cardpirates Shop
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Entdecke originalversiegelte TCG Displays, Booster &amp; Sammlerprodukte direkt aus
          unserem Sortiment – sicher verpackt und schnell versendet.
        </p>
      </header>

      {/* Filter, Search & Sort Controls */}
      <section
        aria-label="Shop-Filter"
        className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800/90 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nach Display, Set oder TCG suchen..."
              aria-label="Produkte durchsuchen"
              className="w-full min-h-[44px] bg-zinc-900/90 border border-zinc-800 focus:border-white rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Suche leeren"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Sort Select */}
          <div className="relative sm:w-52 shrink-0">
            <ArrowUpDown
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sortierung"
              className="w-full min-h-[44px] bg-zinc-900/90 border border-zinc-800 focus:border-white rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-white outline-none transition-colors cursor-pointer"
            >
              <option value="featured">Empfohlen</option>
              <option value="price_asc">Preis: Aufsteigend</option>
              <option value="price_desc">Preis: Absteigend</option>
              <option value="name_asc">Name: A – Z</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Produktkategorien">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-white text-black border-white'
                  : 'bg-zinc-900/70 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
              }`}
            >
              Alle ({products.length})
            </button>

            {availableCategories.map((cat) => {
              const count = products.filter((p) => p.category === cat).length;
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-black border-white'
                      : 'bg-zinc-900/70 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  {CATEGORY_LABELS[cat]} ({count})
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setSortBy('featured');
              }}
              className="text-[11px] font-bold text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Filter zurücksetzen
            </button>
          )}
        </div>
      </section>

      {/* Product Listing */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-2xl bg-zinc-950 border border-zinc-900 overflow-hidden animate-pulse"
            >
              <div className="aspect-square bg-zinc-900/70" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-24 bg-zinc-900 rounded" />
                <div className="h-4 w-3/4 bg-zinc-900 rounded" />
                <div className="h-10 w-full bg-zinc-900 rounded-xl mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-10 rounded-3xl bg-zinc-950 border border-zinc-800/90 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-500">
            <Package size={26} aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base font-extrabold text-white">
              {products.length === 0
                ? 'Aktuell sind noch keine Produkte im Shop verfügbar'
                : 'Keine passenden Produkte gefunden'}
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {products.length === 0
                ? 'Neue Displays und Sammlerartikel werden in Kürze freigeschaltet. Schau bald wieder vorbei!'
                : 'Versuche es mit einem anderen Suchbegriff oder setze die aktiven Filter zurück.'}
            </p>
          </div>
          {products.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setSortBy('featured');
              }}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs cursor-pointer transition-colors"
            >
              Alle Produkte anzeigen
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-extrabold text-xs transition-colors"
            >
              Zurück zur Startseite
            </Link>
          )}
        </div>
      ) : selectedCategory === 'all' ? (
        <div className="space-y-10">
          {/* Dedicated Displays Section */}
          {displayProducts.length > 0 && (
            <section className="space-y-4" aria-labelledby="shop-displays-heading">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="shop-displays-heading"
                    className="text-sm font-black uppercase tracking-widest text-white"
                  >
                    Displays &amp; Boxen
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400">
                    {displayProducts.length}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500 hidden sm:inline">
                  Originalverschweißte Booster-Displays (OVP)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {displayProducts.map((product) => (
                  <ProductGridCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Other Shop Products Section */}
          {nonDisplayProducts.length > 0 && (
            <section className="space-y-4" aria-labelledby="shop-other-heading">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="shop-other-heading"
                    className="text-sm font-black uppercase tracking-widest text-white"
                  >
                    {displayProducts.length > 0 ? 'Weitere Produkte' : 'Produkte'}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400">
                    {nonDisplayProducts.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {nonDisplayProducts.map((product) => (
                  <ProductGridCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="space-y-4" aria-label={CATEGORY_LABELS[selectedCategory]}>
          <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              {CATEGORY_LABELS[selectedCategory]}
            </h2>
            <span className="text-xs text-zinc-500 font-semibold">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'Artikel' : 'Artikel'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((product) => (
              <ProductGridCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
