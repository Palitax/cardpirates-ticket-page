import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import {
  shopifyService,
  CATEGORY_LABELS,
  TCG_LABELS,
  formatProductLanguage,
  getShopProductUrl,
  type ShopProduct,
} from '../services/shopify';
import type { CartItem } from '../components/CartDrawer';
import {
  ShopExtraSpecRows,
  ShopLegalDetails,
  ShopPriceLegalNote,
  SingleImageTypeBadge,
  useShopLegalModal,
} from '../components/ShopProductLegalInfo';
import { formatPrice } from '../utils/formatters';

interface ShopProductDetailPageProps {
  onAddToCart: (item: CartItem) => void;
}

export default function ShopProductDetailPage({ onAddToCart }: ShopProductDetailPageProps) {
  const { handle } = useParams<{ category?: string; handle: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<ShopProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const { activeLegalModal, openLegalModal, closeLegalModal } = useShopLegalModal();

  useEffect(() => {
    if (!handle) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    shopifyService
      .getShopProductByHandleOrId(handle)
      .then((res) => {
        if (!mounted) return;
        setProduct(res);
        setActiveImageIndex(0);
        setQuantity(1);
        if (res) {
          document.title = `${res.title} | Cardpirates Shop`;
          const firstAvail =
            res.variants.nodes.find((v) => v.availableForSale) || res.variants.nodes[0];
          setSelectedVariantId(firstAvail?.id || '');
        } else {
          document.title = 'Produkt nicht gefunden | Cardpirates Shop';
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [handle]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
        <p className="text-zinc-500 text-xs font-semibold">Produktdetails werden geladen...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4 text-center px-4">
        <div className="w-14 h-14 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-500">
          <Package size={26} />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-black text-white">Produkt nicht gefunden</h1>
          <p className="text-xs text-zinc-400">
            Dieses Produkt ist aktuell nicht verfügbar oder wurde entfernt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="min-h-[44px] px-5 py-2.5 bg-white hover:bg-zinc-200 rounded-xl text-xs font-extrabold text-black transition-all cursor-pointer"
        >
          Zurück zum Shop
        </button>
      </div>
    );
  }

  const variants = product.variants.nodes || [];
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants.find((v) => v.availableForSale) ||
    variants[0];

  const hasMultipleVariants =
    variants.length > 1 &&
    variants.some((v) => v.title && v.title.toLowerCase() !== 'default title');

  const unitPrice = parseFloat(activeVariant?.price?.amount || String(product.price)) || product.price;
  const currencyCode = activeVariant?.price?.currencyCode || product.currencyCode || 'EUR';
  const compareAtUnitPriceRaw = activeVariant?.compareAtPrice?.amount
    ? parseFloat(activeVariant.compareAtPrice.amount)
    : product.compareAtPrice;
  const compareAtUnitPrice =
    typeof compareAtUnitPriceRaw === 'number' && compareAtUnitPriceRaw > unitPrice
      ? compareAtUnitPriceRaw
      : undefined;

  const isAvailable =
    Boolean(activeVariant) &&
    activeVariant.availableForSale !== false &&
    activeVariant.quantityAvailable !== 0 &&
    product.stockStatus !== 'out_of_stock';

  const variantStock =
    typeof activeVariant?.quantityAvailable === 'number' && activeVariant.quantityAvailable > 0
      ? activeVariant.quantityAvailable
      : undefined;
  const effectiveMaxQty = variantStock ? Math.min(99, variantStock) : 99;
  const canSelectCase = product.category === 'Display' && effectiveMaxQty >= 12;

  const totalPrice = unitPrice * quantity;
  const images = product.images.nodes || [];
  const activeImageUrl = images[activeImageIndex]?.url || activeVariant?.image?.url || images[0]?.url;

  const categoryLabel = CATEGORY_LABELS[product.category];
  const categoryBadgeLabel =
    product.category === 'Display'
      ? 'Sealed Display'
      : product.category === 'Booster'
        ? 'Booster Pack'
        : categoryLabel;

  const displayVariantLabel =
    activeVariant?.title && activeVariant.title.toLowerCase() !== 'default title'
      ? activeVariant.title
      : categoryBadgeLabel;

  const handleAdd = () => {
    if (!isAvailable || !activeVariant) return;
    onAddToCart({
      id: activeVariant.id,
      eventId: product.id,
      eventTitle: product.title,
      variantId: activeVariant.id,
      variantTitle: displayVariantLabel,
      price: activeVariant.price,
      quantity,
      availableForSale: activeVariant.availableForSale,
      quantityAvailable: activeVariant.quantityAvailable,
      image: activeImageUrl,
      itemType: 'shop',
      productUrl: getShopProductUrl(product),
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  const formattedLanguage = formatProductLanguage(product.language);

  return (
    <div className="space-y-6 pb-28 md:pb-14 text-left max-w-4xl mx-auto px-4 pt-20 md:pt-16 lg:pt-6 animate-fade-in">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 py-2 border-b border-zinc-900 text-xs text-zinc-400"
      >
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors font-bold"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Zurück zum Shop</span>
        </Link>
        <span className="text-zinc-700" aria-hidden="true">
          /
        </span>
        <Link to="/" className="hover:text-white transition-colors">
          Startseite
        </Link>
        <span className="text-zinc-700" aria-hidden="true">
          /
        </span>
        <Link to="/shop" className="hover:text-white transition-colors">
          Shop
        </Link>
        <span className="text-zinc-700" aria-hidden="true">
          /
        </span>
        <span className="text-zinc-200 font-semibold truncate max-w-[200px] sm:max-w-xs">
          {product.title}
        </span>
      </nav>

      {/* Main Two-Column PDP Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Product Gallery */}
        <div className="md:col-span-6 space-y-3 md:sticky md:top-8">
          <div className="relative aspect-square rounded-3xl overflow-hidden border border-zinc-800/90 bg-zinc-950 flex items-center justify-center p-6">
            {activeImageUrl ? (
              <img
                src={activeImageUrl}
                alt={product.title}
                fetchPriority="high"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2.5 text-zinc-600">
                <Package size={44} aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-widest">
                  {categoryBadgeLabel}
                </span>
              </div>
            )}

            {/* Singles Original / Sample Image Badge (from New World Legacy) */}
            {product.category === 'Single' && (
              <div className="absolute top-3.5 left-3.5">
                <SingleImageTypeBadge isOriginalImage={product.isOriginalImage} />
              </div>
            )}
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`Produktbild ${idx + 1} anzeigen`}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 bg-zinc-950 p-1 shrink-0 transition-all cursor-pointer ${
                    idx === activeImageIndex
                      ? 'border-white'
                      : 'border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <img
                    src={img.url}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Title, Legal Price Block, Quantity, Buy CTA, Specs & Legal Accordions */}
        <div className="md:col-span-6 space-y-5 min-w-0">
          {/* Category & TCG Badges + Title */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {product.tcg !== 'generic' && (
                <span className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] font-extrabold uppercase tracking-wider text-zinc-200">
                  {TCG_LABELS[product.tcg]}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-[10px] font-extrabold uppercase tracking-wider text-white">
                {categoryBadgeLabel}
              </span>
              {product.isPreorder && (
                <span className="px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-500/40 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                  {product.preorderBadge || 'Vorbestellung'}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              {product.title}
            </h1>
          </div>

          {/* Live Price & Mandatory PAngV / BGB Legal Block */}
          <div className="space-y-3 pb-4 border-b border-zinc-900">
            <div className="flex flex-wrap items-baseline gap-3">
              <span
                className={`text-3xl font-black tracking-tight ${
                  compareAtUnitPrice ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatPrice(totalPrice, currencyCode)}
              </span>
              {quantity > 1 && (
                <span className="text-xs text-zinc-400 font-semibold">
                  ({formatPrice(unitPrice, currencyCode)} / Stück)
                </span>
              )}
              {compareAtUnitPrice && (
                <span className="text-base text-zinc-500 line-through font-bold">
                  {formatPrice(compareAtUnitPrice * quantity, currencyCode)}
                </span>
              )}
            </div>

            <ShopPriceLegalNote
              product={product}
              unitPrice={unitPrice}
              totalPrice={totalPrice}
              compareAtUnitPrice={compareAtUnitPrice}
              quantity={quantity}
              isAvailable={isAvailable}
              stockCountOverride={activeVariant?.quantityAvailable}
              onOpenShippingModal={() => openLegalModal('shipping')}
            />
          </div>

          {/* Pre-Order Info Box (matching New World Legacy) */}
          {product.isPreorder && (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/35 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
                <Calendar size={15} aria-hidden="true" />
                <span>Vorbestellungsinformation</span>
              </div>
              {(product.releaseDate || product.estimatedDelivery) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {product.releaseDate && (
                    <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
                      <span className="block text-[10px] font-bold uppercase text-zinc-500">
                        Offizieller Release
                      </span>
                      <span className="font-extrabold text-white">{product.releaseDate}</span>
                    </div>
                  )}
                  {product.estimatedDelivery && (
                    <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
                      <span className="block text-[10px] font-bold uppercase text-zinc-500">
                        Erwartete Lieferung
                      </span>
                      <span className="font-extrabold text-sky-300">
                        {product.estimatedDelivery}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Dies ist ein Vorbestellartikel. Der Versand erfolgt pünktlich zum angegebenen
                Release-/Liefertermin.
              </p>
            </div>
          )}

          {/* Purchase Box (Variants, Quantity Stepper & Add-to-Cart) */}
          <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800/90 space-y-4 shadow-xl">
            {/* Variant Selector (only when real variants exist) */}
            {hasMultipleVariants && (
              <div className="space-y-2">
                <span className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  Ausführung wählen
                </span>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => {
                    const isSelected = v.id === activeVariant?.id;
                    const vOut = v.availableForSale === false || v.quantityAvailable === 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={vOut}
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQuantity(1);
                        }}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                          isSelected
                            ? 'bg-white text-black border-white'
                            : vOut
                              ? 'bg-zinc-900/40 text-zinc-600 border-zinc-900 line-through cursor-not-allowed'
                              : 'bg-zinc-900 text-zinc-200 border-zinc-800 hover:border-zinc-600 cursor-pointer'
                        }`}
                      >
                        {v.title} · {formatPrice(v.price.amount, v.price.currencyCode)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            {isAvailable && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="shop-qty-input"
                    className="text-[10px] font-bold uppercase tracking-widest text-zinc-400"
                  >
                    Menge auswählen
                  </label>
                  {variantStock && variantStock <= 20 && (
                    <span className="text-[11px] font-semibold text-zinc-400">
                      Max. {variantStock} auf Lager
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Menge verringern"
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:text-zinc-600 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      id="shop-qty-input"
                      type="number"
                      min={1}
                      max={effectiveMaxQty}
                      value={quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (isNaN(val) || val < 1) setQuantity(1);
                        else setQuantity(Math.min(effectiveMaxQty, val));
                      }}
                      className="w-12 text-center bg-transparent text-sm font-black text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(effectiveMaxQty, q + 1))}
                      disabled={quantity >= effectiveMaxQty}
                      aria-label="Menge erhöhen"
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:text-zinc-600 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  {/* Quick-select Case (12 Displays) pill if available */}
                  {canSelectCase && (
                    <button
                      type="button"
                      onClick={() => setQuantity((prev) => (prev === 12 ? 1 : 12))}
                      aria-pressed={quantity === 12}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        quantity === 12
                          ? 'bg-white text-black border-white'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600 hover:text-white'
                      }`}
                    >
                      <Package size={14} aria-hidden="true" />
                      <span>Case (12 Displays)</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Primary Add-to-Cart Button */}
            {isAvailable ? (
              <button
                type="button"
                onClick={handleAdd}
                className={`w-full min-h-[52px] py-3.5 px-5 rounded-xl font-extrabold text-sm border transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                  justAdded
                    ? 'bg-emerald-500 border-emerald-400 text-black'
                    : 'bg-white hover:bg-zinc-200 border-white text-black'
                }`}
              >
                {justAdded ? (
                  <>
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>Zum Warenkorb hinzugefügt</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} aria-hidden="true" />
                    <span>
                      {product.isPreorder ? 'Jetzt vorbestellen' : 'In den Warenkorb'} –{' '}
                      {formatPrice(totalPrice, currencyCode)}
                    </span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-full min-h-[52px] py-3.5 px-5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold text-sm cursor-not-allowed"
              >
                Derzeit ausverkauft
              </button>
            )}
          </div>

          {/* Product Specifications Table (Semantic HTML Table, matching New World Legacy) */}
          <div className="rounded-2xl bg-zinc-950 border border-zinc-800/90 px-4 py-2">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {product.manufacturer && (
                  <tr className="border-b border-zinc-800/80">
                    <th className="text-left py-2.5 pr-4 text-zinc-400 font-semibold w-[44%]">
                      Hersteller:
                    </th>
                    <td className="py-2.5 text-zinc-100 font-bold">{product.manufacturer}</td>
                  </tr>
                )}
                {product.releaseYear && (
                  <tr className="border-b border-zinc-800/80">
                    <th className="text-left py-2.5 pr-4 text-zinc-400 font-semibold">
                      Release Jahr:
                    </th>
                    <td className="py-2.5 text-zinc-100 font-bold">{product.releaseYear}</td>
                  </tr>
                )}
                {product.language && (
                  <tr className="border-b border-zinc-800/80">
                    <th className="text-left py-2.5 pr-4 text-zinc-400 font-semibold">Sprache:</th>
                    <td className="py-2.5 text-zinc-100 font-bold">{formattedLanguage}</td>
                  </tr>
                )}
                {product.setVersion && (
                  <tr className="border-b border-zinc-800/80">
                    <th className="text-left py-2.5 pr-4 text-zinc-400 font-semibold">
                      Set Nummer:
                    </th>
                    <td className="py-2.5 text-zinc-100 font-bold">{product.setVersion}</td>
                  </tr>
                )}
                <ShopExtraSpecRows
                  product={product}
                  skuOverride={activeVariant?.sku}
                  barcodeOverride={activeVariant?.barcode}
                />
              </tbody>
            </table>
          </div>

          {/* Collapsible Legal, GPSR, Manufacturer, Description & Shipping Accordions */}
          <ShopLegalDetails
            product={product}
            activeLegalModal={activeLegalModal}
            onOpenLegalModal={openLegalModal}
            onCloseLegalModal={closeLegalModal}
          />
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-800/80 p-4 pb-safe flex items-center justify-between md:hidden shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
        <div className="flex flex-col text-left">
          <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
            Gesamt ({quantity}x)
          </span>
          <span className="text-lg font-extrabold text-white leading-none mt-0.5">
            {formatPrice(totalPrice, currencyCode)}
          </span>
        </div>

        {isAvailable ? (
          <button
            type="button"
            onClick={handleAdd}
            className="min-h-[44px] py-2.5 px-5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs border border-white transition-all active:scale-[0.98] cursor-pointer shadow-lg flex items-center gap-1.5"
          >
            <ShoppingBag size={14} aria-hidden="true" />
            <span>{product.isPreorder ? 'Vorbestellen' : 'In den Warenkorb'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="min-h-[44px] py-2.5 px-5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold text-xs cursor-not-allowed"
          >
            Ausverkauft
          </button>
        )}
      </div>
    </div>
  );
}
