const getShopifyConfig = () => {
  const globalConfig = (window as any).ShopifyStorefrontConfig || {};
  const hostname = window.location.hostname;
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
  return {
    domain:
      !isLocal && globalConfig.domain && globalConfig.domain !== 'localhost'
        ? globalConfig.domain
        : import.meta.env.VITE_SHOPIFY_DOMAIN || 'cardpiratescrew.com',
    token:
      globalConfig.token ||
      import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN ||
      '4fb5c5e0cba28f099773e3d20c3393dc',
  };
};

const config = getShopifyConfig();
const SHOPIFY_DOMAIN = config.domain;
const STOREFRONT_ACCESS_TOKEN = config.token;
const API_VERSION = '2024-01';

const GRAPHQL_URL = `https://${SHOPIFY_DOMAIN}/api/${API_VERSION}/graphql.json`;

async function shopifyFetch<T>(query: string, variables = {}): Promise<T> {
  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': STOREFRONT_ACCESS_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const json = await response.json();
    if (json.errors && !json.data) {
      console.error('Shopify GraphQL Errors:', json.errors);
      throw new Error(json.errors[0].message);
    }

    return json.data;
  } catch (error) {
    console.error('Failed to fetch from Shopify:', error);
    throw error;
  }
}

export interface ShopifyImage {
  url: string;
  altText: string | null;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  sku?: string | null;
  barcode?: string | null;
  price: {
    amount: string;
    currencyCode: string;
  };
  compareAtPrice?: {
    amount: string;
    currencyCode: string;
  } | null;
  selectedOptions?: Array<{
    name: string;
    value: string;
  }>;
  image?: {
    url: string;
  } | null;
  availableForSale: boolean;
  quantityAvailable?: number | null;
}

export interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml: string;
  productType?: string;
  vendor?: string;
  tags?: string[];
  availableForSale?: boolean;
  images: {
    nodes: ShopifyImage[];
  };
  variants: {
    nodes: ShopifyVariant[];
  };
  // Custom metafields for event data
  eventDate?: { value: string };
  eventLocation?: { value: string };
  eventVideoUrl?: { value: string };
  organizerEmail?: { value: string };
  // Optional product/legal metafields returned from Shopify
  legalMetafields?: Array<{ key: string; value: string } | null>;
}

export type ShopCategory = 'Display' | 'Booster' | 'Single' | 'Accessory' | 'Figure' | 'Other';

export type ShopCategorySlug =
  | 'display'
  | 'booster'
  | 'einzelkarte'
  | 'zubehoer'
  | 'figur'
  | 'produkt';

export type TcgKey =
  | 'onepiece'
  | 'pokemon'
  | 'yugioh'
  | 'dragonball'
  | 'unionarena'
  | 'riftbound'
  | 'generic';

export interface ShopProduct extends ShopifyProduct {
  category: ShopCategory;
  categorySlug: ShopCategorySlug;
  tcg: TcgKey;
  price: number;
  currencyCode: string;
  compareAtPrice?: number;
  sku?: string;
  barcode?: string;
  maxQuantity?: number;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  manufacturer?: string;
  releaseYear?: number;
  language?: string;
  setVersion?: string;
  setName?: string;
  isPreorder: boolean;
  releaseDate?: string;
  estimatedDelivery?: string;
  preorderBadge?: string;
  // EU / DE Legal, PAngV & GPSR fields (aligned with New World Legacy)
  taxType: 'standard' | 'differential';
  comparePriceType: '30d_low' | 'uvp';
  lowestPrice30d?: number;
  isOriginalImage: boolean;
  isSealed?: boolean;
  packageContents?: string;
  dimensions?: string;
  material?: string;
  gpsrManufacturerName?: string;
  gpsrManufacturerAddress?: string;
  gpsrManufacturerContact?: string;
  gpsrEuResponsibleName?: string;
  gpsrEuResponsibleAddress?: string;
  gpsrEuResponsibleContact?: string;
  safetyType?: 'toy_under_3' | 'collector_14' | 'none';
  safetyWarning?: string;
}

export const CATEGORY_TO_SLUG: Record<ShopCategory, ShopCategorySlug> = {
  Display: 'display',
  Booster: 'booster',
  Single: 'einzelkarte',
  Accessory: 'zubehoer',
  Figure: 'figur',
  Other: 'produkt',
};

export const CATEGORY_LABELS: Record<ShopCategory, string> = {
  Display: 'Displays',
  Booster: 'Booster',
  Single: 'Einzelkarten',
  Accessory: 'Zubehör',
  Figure: 'Figuren',
  Other: 'Weitere Produkte',
};

export const TCG_LABELS: Record<TcgKey, string> = {
  onepiece: 'One Piece Card Game',
  pokemon: 'Pokémon TCG',
  yugioh: 'Yu-Gi-Oh!',
  dragonball: 'Dragon Ball Super TCG',
  unionarena: 'Union Arena',
  riftbound: 'Riftbound TCG',
  generic: 'Trading Card Game',
};

export function getShopProductUrl(product: Pick<ShopProduct, 'handle' | 'categorySlug'>): string {
  return `/shop/${product.categorySlug}/${encodeURIComponent(product.handle)}`;
}

function cleanMetafieldText(raw: unknown): string | undefined {
  if (raw === null || raw === undefined) return undefined;
  const text = String(raw).trim();
  if (!text) return undefined;
  return text;
}

function normalizeTcg(val: string): TcgKey | undefined {
  const s = val
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
  if (s.includes('onepiece') || s.includes('op0') || s.includes('op1') || s.includes('luffy') || s.includes('strawhat')) {
    return 'onepiece';
  }
  if (s.includes('pokemon') || s.includes('pokmon') || s.includes('pkm') || s.includes('pikachu')) {
    return 'pokemon';
  }
  if (s.includes('unionarena') || s.includes('arena')) return 'unionarena';
  if (s.includes('yugioh') || s.includes('yugi') || s.includes('konami')) return 'yugioh';
  if (s.includes('dragonball') || s.includes('dbs') || s.includes('dbz')) return 'dragonball';
  if (s.includes('riftbound')) return 'riftbound';
  return undefined;
}

function mapCategoryToken(rawVal: string): ShopCategory | undefined {
  const v = rawVal.trim().toLowerCase();
  if (['display', 'displays', 'booster box', 'booster-box', 'box', 'etb', 'bundle', 'case'].includes(v)) {
    return 'Display';
  }
  if (['booster', 'boosters', 'pack', 'packs', 'blister'].includes(v)) {
    return 'Booster';
  }
  if (['single', 'singles', 'einzelkarte', 'einzelkarten'].includes(v)) {
    return 'Single';
  }
  if (
    [
      'accessory',
      'accessories',
      'zubehör',
      'zubehoer',
      'sleeves',
      'hüllen',
      'huellen',
      'binder',
      'ordner',
      'deckbox',
      'deck box',
      'toploader',
      'playmat',
      'spielmatte',
    ].includes(v)
  ) {
    return 'Accessory';
  }
  if (['figure', 'figures', 'figur', 'figuren', 'statue'].includes(v)) {
    return 'Figure';
  }
  return undefined;
}

export function formatProductLanguage(lang?: string): string {
  if (!lang) return 'N/A';
  const normalized = lang.trim().toLowerCase();
  if (normalized === 'de' || normalized === 'deutsch' || normalized === 'german') return 'Deutsch';
  if (normalized === 'en' || normalized === 'englisch' || normalized === 'english') return 'Englisch';
  if (normalized === 'jp' || normalized === 'ja' || normalized === 'japanisch' || normalized === 'japanese') return 'Japanisch';
  if (normalized === 'zh' || normalized === 'cn' || normalized === 'chinesisch' || normalized === 'chinese') return 'Chinesisch';
  if (normalized === 'kr' || normalized === 'ko' || normalized === 'koreanisch' || normalized === 'korean') return 'Koreanisch';
  return lang.trim();
}

/**
 * Determines whether a Shopify product represents a Cardpirates Crew Event/Ticket
 * rather than a regular physical Shop product.
 */
export function isEventProduct(product: ShopifyProduct): boolean {
  if (!product) return false;

  // Explicit Event metafields
  if (product.eventDate?.value || product.eventLocation?.value || product.organizerEmail?.value) {
    return true;
  }

  const typeLower = (product.productType || '').trim().toLowerCase();
  const tagsLower = (product.tags || []).map((t) => t.trim().toLowerCase());

  if (
    typeLower.includes('event') ||
    typeLower.includes('ticket') ||
    typeLower.includes('turnier') ||
    typeLower.includes('cardshow') ||
    typeLower.includes('meetup')
  ) {
    return true;
  }

  if (
    tagsLower.some((t) =>
      ['event', 'events', 'ticket', 'tickets', 'crew-event', 'cardshow', 'turnier'].includes(t)
    )
  ) {
    return true;
  }

  return false;
}

// Helper to parse media (videos and images) from Shopify Storefront API
function mapShopifyProduct(rawProduct: any): ShopifyProduct {
  if (!rawProduct) return rawProduct;

  let videoUrl = rawProduct.eventVideoUrl?.value || undefined;
  const images: ShopifyImage[] = rawProduct.images?.nodes ? [...rawProduct.images.nodes] : [];

  if (rawProduct.media?.nodes) {
    for (const item of rawProduct.media.nodes) {
      if (item.sources && item.sources.length > 0) {
        const mp4Source =
          item.sources.find((s: any) => s.mimeType?.includes('mp4') || s.format === 'mp4') ||
          item.sources[0];
        if (mp4Source?.url && !videoUrl) {
          videoUrl = mp4Source.url;
        }
      } else if (item.embedUrl && !videoUrl) {
        videoUrl = item.embedUrl;
      }

      if (item.previewImage?.url) {
        if (!images.some((img) => img.url === item.previewImage.url)) {
          images.push({ url: item.previewImage.url, altText: item.alt || null });
        }
      }
    }
  }

  return {
    ...rawProduct,
    images: { nodes: images },
    eventVideoUrl: videoUrl ? { value: videoUrl } : rawProduct.eventVideoUrl,
  };
}

/**
 * Maps a raw Shopify product into a rich ShopProduct with category classification
 * and EU/DE legal, PAngV & GPSR fields (matching New World Legacy logic).
 */
export function mapToShopProduct(rawProduct: any): ShopProduct {
  const base = mapShopifyProduct(rawProduct);
  const metaMap: Record<string, string> = {};

  if (Array.isArray(rawProduct?.legalMetafields)) {
    for (const mf of rawProduct.legalMetafields) {
      if (mf && mf.key && mf.value !== null && mf.value !== undefined) {
        const cleaned = cleanMetafieldText(mf.value);
        if (cleaned) {
          metaMap[mf.key] = cleaned;
        }
      }
    }
  }

  const tags = Array.isArray(base.tags) ? base.tags : [];
  const lowerTags = tags.map((t) => String(t).trim().toLowerCase());
  const typeLower = (base.productType || '').toLowerCase();
  const titleLower = (base.title || '').toLowerCase();
  const combinedTypeAndTitle = `${typeLower} ${titleLower}`;

  // 1. Category detection (simple & forgiving: productType, tags, metafields, or title)
  let category: ShopCategory = 'Other';

  if (
    typeLower.includes('single') ||
    typeLower.includes('einzelkarte') ||
    titleLower.includes('single') ||
    titleLower.includes('einzelkarte')
  ) {
    category = 'Single';
  } else if (
    combinedTypeAndTitle.includes('accessory') ||
    combinedTypeAndTitle.includes('accessories') ||
    combinedTypeAndTitle.includes('zubehör') ||
    combinedTypeAndTitle.includes('zubehoer') ||
    combinedTypeAndTitle.includes('binder') ||
    combinedTypeAndTitle.includes('ordner') ||
    combinedTypeAndTitle.includes('sleeve') ||
    combinedTypeAndTitle.includes('hülle') ||
    combinedTypeAndTitle.includes('huellen') ||
    combinedTypeAndTitle.includes('deck box') ||
    combinedTypeAndTitle.includes('deckbox') ||
    combinedTypeAndTitle.includes('toploader') ||
    combinedTypeAndTitle.includes('playmat') ||
    combinedTypeAndTitle.includes('spielmatte') ||
    combinedTypeAndTitle.includes('acryl')
  ) {
    category = 'Accessory';
  } else if (
    combinedTypeAndTitle.includes('figur') ||
    combinedTypeAndTitle.includes('statue') ||
    combinedTypeAndTitle.includes('plush') ||
    combinedTypeAndTitle.includes('plüsch')
  ) {
    category = 'Figure';
  } else if (
    combinedTypeAndTitle.includes('display') ||
    combinedTypeAndTitle.includes('booster box') ||
    combinedTypeAndTitle.includes('booster-box') ||
    combinedTypeAndTitle.includes('elite trainer box') ||
    combinedTypeAndTitle.includes('top trainer box') ||
    combinedTypeAndTitle.includes('top-trainer-box') ||
    combinedTypeAndTitle.includes('etb') ||
    combinedTypeAndTitle.includes('collection box') ||
    combinedTypeAndTitle.includes('kollektion') ||
    combinedTypeAndTitle.includes('bundle') ||
    combinedTypeAndTitle.includes('starter deck') ||
    combinedTypeAndTitle.includes('structure deck') ||
    combinedTypeAndTitle.includes('case')
  ) {
    category = 'Display';
  } else if (
    combinedTypeAndTitle.includes('booster') ||
    combinedTypeAndTitle.includes('pack') ||
    combinedTypeAndTitle.includes('blister')
  ) {
    category = 'Booster';
  }

  // Override via explicit metafield category
  const metaCategoryRaw =
    metaMap.category || metaMap.kategorie || metaMap.display_category || undefined;
  if (metaCategoryRaw) {
    const mapped = mapCategoryToken(metaCategoryRaw);
    if (mapped) category = mapped;
  }

  // 2. Parse metadata from tags & metafields
  let tcg: TcgKey =
    normalizeTcg(metaMap.tcg_category || '') ||
    normalizeTcg(`${base.title} ${base.vendor || ''} ${base.productType || ''}`) ||
    'generic';

  let manufacturer = metaMap.manufacturer || metaMap.hersteller || base.vendor || undefined;
  let setVersion = metaMap.set_version || metaMap.set_number || metaMap.set_nummer || undefined;
  let setName = metaMap.set_name || undefined;
  let language = metaMap.language || metaMap.sprache || undefined;
  let releaseYear: number | undefined = metaMap.release_year || metaMap.erscheinungsjahr
    ? parseInt(metaMap.release_year || metaMap.erscheinungsjahr, 10) || undefined
    : undefined;
  let isPreorder = false;
  let releaseDate = metaMap.release_date || undefined;
  let estimatedDelivery = metaMap.estimated_delivery || metaMap.delivery_date || undefined;
  let preorderBadge = metaMap.preorder_badge || undefined;
  let isSealed: boolean | undefined = undefined;

  const rawPreorderMeta = (metaMap.preorder || metaMap.is_preorder || '').toLowerCase();
  if (['true', '1', 'yes', 'ja'].includes(rawPreorderMeta)) {
    isPreorder = true;
  }

  for (const tag of tags) {
    const trimmed = String(tag).trim();
    const lower = trimmed.toLowerCase();

    if (lower.startsWith('category:') || lower.startsWith('kategorie:')) {
      const val = trimmed.slice(trimmed.indexOf(':') + 1).trim();
      const mapped = mapCategoryToken(val);
      if (mapped) category = mapped;
    } else if (lower === 'display' || lower === 'displays') {
      category = 'Display';
    } else if (lower === 'booster' || lower === 'boosters') {
      if (category === 'Other') category = 'Booster';
    } else if (lower.startsWith('tcg:')) {
      const mapped = normalizeTcg(lower.slice(4));
      if (mapped) tcg = mapped;
    } else if (lower.startsWith('manufacturer:') || lower.startsWith('hersteller:')) {
      manufacturer = trimmed.slice(trimmed.indexOf(':') + 1).trim();
    } else if (lower.startsWith('set:') || lower.startsWith('setversion:')) {
      setVersion = trimmed.slice(trimmed.indexOf(':') + 1).trim();
    } else if (lower.startsWith('setname:')) {
      setName = trimmed.slice(trimmed.indexOf(':') + 1).trim();
    } else if (lower.startsWith('year:') || lower.startsWith('jahr:')) {
      releaseYear = parseInt(trimmed.slice(trimmed.indexOf(':') + 1).trim(), 10) || releaseYear;
    } else if (lower.startsWith('lang:') || lower.startsWith('language:') || lower.startsWith('sprache:')) {
      language = trimmed.slice(trimmed.indexOf(':') + 1).trim();
    } else if (['vorbestellung', 'preorder', 'pre-order'].includes(lower)) {
      isPreorder = true;
    } else if (lower === 'sealed' || lower === 'ovp') {
      isSealed = true;
    } else {
      const detectedTcg = normalizeTcg(lower);
      if (detectedTcg && tcg === 'generic') tcg = detectedTcg;
    }
  }

  // Fallback language detection from title
  if (!language) {
    if (/\b(deutsch|german|ger|de)\b/i.test(base.title)) language = 'Deutsch';
    else if (/\b(englisch|english|eng|en)\b/i.test(base.title)) language = 'Englisch';
    else if (/\b(japanisch|japanese|jpn|jp)\b/i.test(base.title)) language = 'Japanisch';
  }

  // 3. Pricing & Stock from primary variant
  const variants = base.variants?.nodes || [];
  const primaryVariant = variants.find((v) => v.availableForSale) || variants[0];
  const price = parseFloat(primaryVariant?.price?.amount || '0') || 0;
  const currencyCode = primaryVariant?.price?.currencyCode || 'EUR';
  const compareAtPriceRaw = primaryVariant?.compareAtPrice?.amount
    ? parseFloat(primaryVariant.compareAtPrice.amount)
    : undefined;
  const compareAtPrice =
    typeof compareAtPriceRaw === 'number' && Number.isFinite(compareAtPriceRaw) && compareAtPriceRaw > price
      ? compareAtPriceRaw
      : undefined;

  const anyAvailable =
    base.availableForSale !== false && variants.some((v) => v.availableForSale !== false);

  const trackedQuantities = variants
    .map((v) => v.quantityAvailable)
    .filter((q): q is number => typeof q === 'number');
  const totalTrackedStock =
    trackedQuantities.length > 0 ? trackedQuantities.reduce((a, b) => a + Math.max(0, b), 0) : undefined;

  let stockStatus: ShopProduct['stockStatus'] = 'in_stock';
  if (!anyAvailable || totalTrackedStock === 0) {
    stockStatus = 'out_of_stock';
  } else if (typeof totalTrackedStock === 'number' && totalTrackedStock > 0 && totalTrackedStock <= 3) {
    stockStatus = 'low_stock';
  }

  // 4. EU / DE Legal, PAngV & GPSR extraction (exact New World Legacy logic)
  let taxType: ShopProduct['taxType'] = 'standard';
  const rawTaxType = (metaMap.tax_type || '').toLowerCase();
  const rawDiffBool = (metaMap.differenzbesteuert || '').toLowerCase();
  if (
    rawTaxType === 'differential' ||
    rawTaxType === 'differenzbesteuert' ||
    rawTaxType === '25a' ||
    rawDiffBool === 'true' ||
    rawDiffBool === '1' ||
    rawDiffBool === 'yes' ||
    lowerTags.includes('differenzbesteuert') ||
    lowerTags.includes('tax:differential') ||
    lowerTags.includes('25a')
  ) {
    taxType = 'differential';
  }

  let comparePriceType: ShopProduct['comparePriceType'] = '30d_low';
  const rawCompareType = (metaMap.compare_price_type || '').toLowerCase();
  if (
    rawCompareType === 'uvp' ||
    rawCompareType === 'rrp' ||
    rawCompareType === 'msrp' ||
    lowerTags.includes('uvp') ||
    lowerTags.includes('compare:uvp')
  ) {
    comparePriceType = 'uvp';
  }

  let lowestPrice30d: number | undefined = undefined;
  if (metaMap.lowest_price_30d) {
    const parsedLow = parseFloat(metaMap.lowest_price_30d.replace(',', '.'));
    if (Number.isFinite(parsedLow) && parsedLow > 0) {
      lowestPrice30d = parsedLow;
    }
  }

  let isOriginalImage = false;
  const rawOrigImg = (metaMap.original_image || '').toLowerCase();
  const rawImgType = (metaMap.image_type || '').toLowerCase();
  if (
    rawOrigImg === 'true' ||
    rawOrigImg === '1' ||
    rawOrigImg === 'yes' ||
    rawImgType === 'original' ||
    rawImgType === 'originalbild' ||
    lowerTags.includes('originalbild') ||
    lowerTags.includes('image:original')
  ) {
    isOriginalImage = true;
  }

  const packageContents = metaMap.package_contents || metaMap.lieferumfang || undefined;
  const dimensions = metaMap.dimensions || metaMap.masse || undefined;
  const material = metaMap.material || undefined;

  const gpsrManufacturerName = metaMap.gpsr_manufacturer_name || undefined;
  const gpsrManufacturerAddress = metaMap.gpsr_manufacturer_address || undefined;
  const gpsrManufacturerContact = metaMap.gpsr_manufacturer_contact || undefined;
  const gpsrEuResponsibleName = metaMap.gpsr_eu_responsible_name || undefined;
  const gpsrEuResponsibleAddress = metaMap.gpsr_eu_responsible_address || undefined;
  const gpsrEuResponsibleContact = metaMap.gpsr_eu_responsible_contact || undefined;

  let safetyType: ShopProduct['safetyType'] = undefined;
  const rawSafetyType = (metaMap.safety_type || '').toLowerCase();
  if (
    rawSafetyType === 'toy_under_3' ||
    rawSafetyType === 'toy' ||
    lowerTags.includes('safety:toy_under_3')
  ) {
    safetyType = 'toy_under_3';
  } else if (
    rawSafetyType === 'collector_14' ||
    rawSafetyType === 'collector' ||
    lowerTags.includes('safety:collector_14')
  ) {
    safetyType = 'collector_14';
  } else if (rawSafetyType === 'none' || lowerTags.includes('safety:none')) {
    safetyType = 'none';
  }

  const safetyWarning = metaMap.safety_warning || undefined;

  return {
    ...base,
    category,
    categorySlug: CATEGORY_TO_SLUG[category],
    tcg,
    price,
    currencyCode,
    compareAtPrice,
    sku: primaryVariant?.sku || undefined,
    barcode: primaryVariant?.barcode || undefined,
    maxQuantity:
      typeof primaryVariant?.quantityAvailable === 'number' && primaryVariant.quantityAvailable > 0
        ? primaryVariant.quantityAvailable
        : undefined,
    stockStatus,
    manufacturer,
    releaseYear,
    language,
    setVersion,
    setName,
    isPreorder,
    releaseDate,
    estimatedDelivery,
    preorderBadge,
    taxType,
    comparePriceType,
    lowestPrice30d,
    isOriginalImage,
    isSealed,
    packageContents,
    dimensions,
    material,
    gpsrManufacturerName,
    gpsrManufacturerAddress,
    gpsrManufacturerContact,
    gpsrEuResponsibleName,
    gpsrEuResponsibleAddress,
    gpsrEuResponsibleContact,
    safetyType,
    safetyWarning,
  };
}

// Shared GraphQL Product Fields Fragment
const PRODUCT_FIELDS_FRAGMENT = `
  id
  title
  handle
  description
  descriptionHtml
  productType
  vendor
  tags
  availableForSale
  images(first: 10) {
    nodes {
      url
      altText
    }
  }
  media(first: 10) {
    nodes {
      mediaContentType
      alt
      previewImage {
        url
      }
      ... on Video {
        id
        sources {
          url
          mimeType
          format
        }
      }
      ... on ExternalVideo {
        id
        embedUrl
        host
      }
    }
  }
  variants(first: 25) {
    nodes {
      id
      title
      sku
      barcode
      price {
        amount
        currencyCode
      }
      compareAtPrice {
        amount
        currencyCode
      }
      selectedOptions {
        name
        value
      }
      image {
        url
      }
      availableForSale
      quantityAvailable
    }
  }
  eventDate: metafield(namespace: "custom", key: "event_date") {
    value
  }
  eventLocation: metafield(namespace: "custom", key: "event_location") {
    value
  }
  eventVideoUrl: metafield(namespace: "custom", key: "event_video_url") {
    value
  }
  organizerEmail: metafield(namespace: "custom", key: "organizer_email") {
    value
  }
  legalMetafields: metafields(identifiers: [
    { namespace: "custom", key: "category" },
    { namespace: "custom", key: "kategorie" },
    { namespace: "custom", key: "display_category" },
    { namespace: "custom", key: "tcg_category" },
    { namespace: "custom", key: "manufacturer" },
    { namespace: "custom", key: "hersteller" },
    { namespace: "custom", key: "release_year" },
    { namespace: "custom", key: "erscheinungsjahr" },
    { namespace: "custom", key: "language" },
    { namespace: "custom", key: "sprache" },
    { namespace: "custom", key: "set_version" },
    { namespace: "custom", key: "set_number" },
    { namespace: "custom", key: "set_nummer" },
    { namespace: "custom", key: "set_name" },
    { namespace: "custom", key: "preorder" },
    { namespace: "custom", key: "is_preorder" },
    { namespace: "custom", key: "release_date" },
    { namespace: "custom", key: "delivery_date" },
    { namespace: "custom", key: "estimated_delivery" },
    { namespace: "custom", key: "preorder_badge" },
    { namespace: "custom", key: "tax_type" },
    { namespace: "custom", key: "differenzbesteuert" },
    { namespace: "custom", key: "compare_price_type" },
    { namespace: "custom", key: "lowest_price_30d" },
    { namespace: "custom", key: "original_image" },
    { namespace: "custom", key: "image_type" },
    { namespace: "custom", key: "package_contents" },
    { namespace: "custom", key: "lieferumfang" },
    { namespace: "custom", key: "dimensions" },
    { namespace: "custom", key: "masse" },
    { namespace: "custom", key: "material" },
    { namespace: "custom", key: "gpsr_manufacturer_name" },
    { namespace: "custom", key: "gpsr_manufacturer_address" },
    { namespace: "custom", key: "gpsr_manufacturer_contact" },
    { namespace: "custom", key: "gpsr_eu_responsible_name" },
    { namespace: "custom", key: "gpsr_eu_responsible_address" },
    { namespace: "custom", key: "gpsr_eu_responsible_contact" },
    { namespace: "custom", key: "safety_type" },
    { namespace: "custom", key: "safety_warning" }
  ]) {
    key
    value
  }
`;

// Queries
const GET_PRODUCTS_QUERY = `
  query GetProducts($first: Int!) {
    products(first: $first) {
      nodes {
        ${PRODUCT_FIELDS_FRAGMENT}
      }
    }
  }
`;

const GET_PRODUCT_BY_HANDLE_QUERY = `
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      ${PRODUCT_FIELDS_FRAGMENT}
    }
  }
`;

const GET_PRODUCT_BY_ID_QUERY = `
  query GetProductById($id: ID!) {
    product(id: $id) {
      ${PRODUCT_FIELDS_FRAGMENT}
    }
  }
`;

const CREATE_CART_MUTATION = `
  mutation CartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const shopifyService = {
  async getAllProducts(limit = 100): Promise<ShopifyProduct[]> {
    try {
      const data = await shopifyFetch<{ products: { nodes: any[] } }>(GET_PRODUCTS_QUERY, {
        first: limit,
      });
      if (!data.products?.nodes) return [];
      return data.products.nodes.map(mapShopifyProduct);
    } catch (err) {
      console.error('Shopify fetch failed:', err);
      return [];
    }
  },

  async getEvents(limit = 50): Promise<ShopifyProduct[]> {
    const all = await this.getAllProducts(limit);
    return all.filter(isEventProduct);
  },

  async getShopProducts(limit = 100): Promise<ShopProduct[]> {
    try {
      const data = await shopifyFetch<{ products: { nodes: any[] } }>(GET_PRODUCTS_QUERY, {
        first: limit,
      });
      if (!data.products?.nodes) return [];
      return data.products.nodes
        .filter((raw) => !isEventProduct(mapShopifyProduct(raw)))
        .map(mapToShopProduct);
    } catch (err) {
      console.error('Shopify shop products fetch failed:', err);
      return [];
    }
  },

  async getEventByHandle(handle: string): Promise<ShopifyProduct | null> {
    try {
      const data = await shopifyFetch<{ product: any | null }>(GET_PRODUCT_BY_HANDLE_QUERY, {
        handle,
      });
      if (!data.product) return null;
      return mapShopifyProduct(data.product);
    } catch (err) {
      console.error('Shopify fetch product by handle failed:', err);
      return null;
    }
  },

  async getShopProductByHandleOrId(identifier: string): Promise<ShopProduct | null> {
    try {
      const decoded = decodeURIComponent(identifier).trim();
      if (!decoded) return null;

      // Support numeric Shopify ID as well as handle
      if (/^\d+$/.test(decoded)) {
        const byId = await shopifyFetch<{ product: any | null }>(GET_PRODUCT_BY_ID_QUERY, {
          id: `gid://shopify/Product/${decoded}`,
        });
        if (byId.product) return mapToShopProduct(byId.product);
      }

      const byHandle = await shopifyFetch<{ product: any | null }>(GET_PRODUCT_BY_HANDLE_QUERY, {
        handle: decoded,
      });
      if (byHandle.product) return mapToShopProduct(byHandle.product);

      return null;
    } catch (err) {
      console.error('Shopify fetch shop product failed:', err);
      return null;
    }
  },

  async createCheckoutLink(
    variantIdOrItems: string | Array<{ variantId: string; quantity: number }>,
    email: string,
    _checkoutData?: {
      firstName: string;
      lastName: string;
      address1: string;
      city: string;
      zip: string;
      country: string;
      company?: string;
    },
    quantity: number = 1
  ): Promise<string> {
    const lines =
      typeof variantIdOrItems === 'string'
        ? [{ quantity, merchandiseId: variantIdOrItems }]
        : variantIdOrItems.map((item) => ({
            quantity: item.quantity,
            merchandiseId: item.variantId,
          }));

    const cleanEmail = email ? email.trim() : '';
    const isValidEmail = Boolean(cleanEmail && cleanEmail.includes('@') && cleanEmail.includes('.'));

    const input: any = { lines };

    if (isValidEmail) {
      input.buyerIdentity = {
        email: cleanEmail,
      };
    }

    const data = await shopifyFetch<{
      cartCreate: {
        cart: { checkoutUrl: string } | null;
        userErrors: Array<{ message: string }>;
      };
    }>(CREATE_CART_MUTATION, { input });

    if (data.cartCreate?.userErrors && data.cartCreate.userErrors.length > 0) {
      throw new Error(`Shopify Kassen-Fehler: ${data.cartCreate.userErrors[0].message}`);
    }

    if (!data.cartCreate?.cart?.checkoutUrl) {
      throw new Error('Shopify konnte keinen Link zur Kasse erstellen.');
    }

    return data.cartCreate.cart.checkoutUrl;
  },
};
