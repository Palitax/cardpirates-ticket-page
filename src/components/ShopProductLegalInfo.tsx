import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  FileText,
  Info,
  ShieldAlert,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import type { ShopProduct } from '../services/shopify';
import { formatPrice } from '../utils/formatters';

const FREE_SHIPPING_DE_THRESHOLD = 150;

export interface ShopPriceLegalNoteProps {
  product: ShopProduct;
  unitPrice: number;
  totalPrice?: number;
  compareAtUnitPrice?: number;
  quantity?: number;
  isAvailable: boolean;
  stockCountOverride?: number | null;
  onOpenShippingModal?: () => void;
}

/**
 * Mandatory German / EU PAngV & BGB disclosure block directly beneath product prices
 * (adapted from New World Legacy):
 * - § 11 PAngV: 30-day lowest price or UVP when a strike-through price is shown
 * - §§ 3, 6 PAngV: Statutory VAT (or § 25a UStG margin scheme) + clickable shipping costs trigger
 * - § 312d BGB / Art. 246a EGBGB: Concrete delivery window & availability status
 */
export function ShopPriceLegalNote({
  product,
  unitPrice,
  totalPrice,
  compareAtUnitPrice,
  quantity = 1,
  isAvailable,
  stockCountOverride,
  onOpenShippingModal,
}: ShopPriceLegalNoteProps) {
  const effectiveTotal = typeof totalPrice === 'number' ? totalPrice : unitPrice * quantity;
  const effectiveCompareUnit =
    typeof compareAtUnitPrice === 'number' ? compareAtUnitPrice : product.compareAtPrice;
  const hasDiscountReference =
    typeof effectiveCompareUnit === 'number' && effectiveCompareUnit > unitPrice;

  const referenceUnitAmount =
    product.comparePriceType === 'uvp'
      ? effectiveCompareUnit
      : product.lowestPrice30d ?? effectiveCompareUnit;

  const isDifferentialTax = product.taxType === 'differential';
  const qualifiesFreeDeShipping = effectiveTotal >= FREE_SHIPPING_DE_THRESHOLD;

  const effectiveLowStock =
    typeof stockCountOverride === 'number'
      ? stockCountOverride > 0 && stockCountOverride <= 3
      : product.stockStatus === 'low_stock';

  let dotClass = 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]';
  let deliveryText = 'Auf Lager · Lieferzeit: 2–4 Werktage (DE)';

  if (!isAvailable) {
    dotClass = 'bg-rose-400';
    deliveryText = 'Derzeit ausverkauft';
  } else if (product.isPreorder) {
    dotClass = 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]';
    deliveryText = 'Vorbestellung · Versand zum angegebenen Release-/Liefertermin';
  } else if (effectiveLowStock) {
    dotClass = 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]';
    deliveryText = 'Nur noch wenige verfügbar · Lieferzeit: 2–4 Werktage (DE)';
  }

  return (
    <div className="space-y-2 text-xs text-zinc-400 text-left">
      {/* § 11 PAngV Reference Price Disclosure */}
      {hasDiscountReference && typeof referenceUnitAmount === 'number' && (
        <p className="text-[11px] text-zinc-400 leading-snug">
          {product.comparePriceType === 'uvp'
            ? `UVP: ${formatPrice(referenceUnitAmount, product.currencyCode)}`
            : `Niedrigster Gesamtpreis der letzten 30 Tage: ${formatPrice(referenceUnitAmount, product.currencyCode)}`}
          {quantity > 1 ? ' (pro Stück)' : ''}
        </p>
      )}

      {/* §§ 3, 6 PAngV VAT / Margin Scheme + Clickable Shipping Costs */}
      <div className="text-[11px] text-zinc-400 leading-relaxed flex flex-wrap items-center gap-x-1">
        <span>
          {isDifferentialTax
            ? 'Differenzbesteuert gem. § 25a UStG (kein MwSt.-Ausweis), zzgl.'
            : 'inkl. gesetzl. MwSt., zzgl.'}
        </span>
        {onOpenShippingModal ? (
          <button
            type="button"
            onClick={onOpenShippingModal}
            className="text-zinc-200 underline underline-offset-2 hover:text-white transition-colors cursor-pointer font-semibold"
          >
            Versandkosten
          </button>
        ) : (
          <span className="text-zinc-200 font-semibold">Versandkosten</span>
        )}
        {qualifiesFreeDeShipping && (
          <span className="text-emerald-400 font-semibold">
            (versandkostenfrei innerhalb DE)
          </span>
        )}
      </div>

      {/* § 312d BGB Concrete Delivery Time & Free Shipping Threshold */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] pt-0.5">
        <span className="inline-flex items-center gap-2 text-zinc-200 font-semibold">
          <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span>{deliveryText}</span>
        </span>
        {isAvailable && !qualifiesFreeDeShipping && (
          <span className="text-zinc-500">
            · Versandkostenfrei in DE ab {FREE_SHIPPING_DE_THRESHOLD} €
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Singles Image Classification Badge ("Beispielbild" vs "Originalbild")
 */
export function SingleImageTypeBadge({ isOriginalImage }: { isOriginalImage?: boolean }) {
  const isOriginal = Boolean(isOriginalImage);
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md ${
        isOriginal
          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
          : 'bg-zinc-900/90 border-zinc-700/80 text-zinc-300'
      }`}
    >
      {isOriginal ? (
        <CheckCircle2 size={12} aria-hidden="true" />
      ) : (
        <Camera size={12} aria-hidden="true" />
      )}
      <span>{isOriginal ? 'Originalbild' : 'Beispielbild'}</span>
    </div>
  );
}

/**
 * Semantic specification rows for Item Condition Class, Package Contents,
 * Dimensions, Material, SKU, and EAN/GTIN (only renders real values).
 */
export function ShopExtraSpecRows({
  product,
  skuOverride,
  barcodeOverride,
}: {
  product: ShopProduct;
  skuOverride?: string | null;
  barcodeOverride?: string | null;
}) {
  const itemClassLabel =
    product.category === 'Display' || product.category === 'Booster'
      ? 'Fabrikneu & originalverschweißt (OVP)'
      : product.category === 'Single'
        ? product.isSealed
          ? 'Originalverschweißte Einzelkarte (OVP)'
          : 'Geöffnete Einzelkarte (Sammlerkarte)'
        : 'Neuware';

  const cleanSku = (skuOverride ?? product.sku)?.trim();
  const cleanBarcode = (barcodeOverride ?? product.barcode)?.trim();
  const cleanContents = product.packageContents?.trim();
  const cleanDimensions = product.dimensions?.trim();
  const cleanMaterial = product.material?.trim();

  const extraRows: Array<{ label: string; value: string }> = [
    { label: 'Warenzustand', value: itemClassLabel },
  ];

  if (cleanContents) extraRows.push({ label: 'Lieferumfang', value: cleanContents });
  if (cleanDimensions) extraRows.push({ label: 'Maße / Format', value: cleanDimensions });
  if (cleanMaterial) extraRows.push({ label: 'Material', value: cleanMaterial });
  if (cleanSku) extraRows.push({ label: 'Artikelnummer (SKU)', value: cleanSku });
  if (cleanBarcode) extraRows.push({ label: 'EAN / GTIN', value: cleanBarcode });

  return (
    <>
      {extraRows.map((row, idx) => {
        const isLast = idx === extraRows.length - 1;
        return (
          <tr
            key={row.label}
            className={!isLast ? 'border-b border-zinc-800/80' : undefined}
          >
            <th className="text-left py-2.5 pr-4 text-zinc-400 font-semibold w-[44%] align-top">
              {row.label}:
            </th>
            <td className="py-2.5 text-zinc-100 font-bold break-words">
              {row.value}
            </td>
          </tr>
        );
      })}
    </>
  );
}

function renderContactValue(contact: string) {
  const trimmed = contact.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return (
      <a
        href={trimmed}
        target="_blank"
        rel="noopener noreferrer"
        className="text-zinc-200 underline underline-offset-2 hover:text-white break-all"
      >
        {trimmed}
      </a>
    );
  }
  if (trimmed.includes('@') && !trimmed.includes(' ')) {
    return (
      <a
        href={`mailto:${trimmed}`}
        className="text-zinc-200 underline underline-offset-2 hover:text-white break-all"
      >
        {trimmed}
      </a>
    );
  }
  return <span className="text-zinc-200">{trimmed}</span>;
}

export interface ShopLegalDetailsProps {
  product: ShopProduct;
  activeLegalModal: 'shipping' | 'widerruf' | null;
  onOpenLegalModal: (modal: 'shipping' | 'widerruf') => void;
  onCloseLegalModal: () => void;
}

/**
 * Comprehensive PDP Legal & Compliance Accordions (matching New World Legacy logic):
 * 1. Product Description, Scope of Delivery & Category Notices (Random pull assortment, etc.)
 * 2. Single Card Condition Guide (Singles only)
 * 3. EU GPSR (VO (EU) 2023/988) & Toy Safety (2. ProdSV) Warnings + Manufacturer / EU Responsible Person
 * 4. Shipping, Payment & 14-Day Right of Withdrawal Summary
 */
export function ShopLegalDetails({
  product,
  activeLegalModal,
  onOpenLegalModal,
  onCloseLegalModal,
}: ShopLegalDetailsProps) {
  const resolvedDescription = (product.description || '').trim();
  const hasDescriptionHtml = Boolean(product.descriptionHtml && product.descriptionHtml.trim());

  // 1. Resolve Product Safety Warning (Art. 19 lit. d GPSR & 2. ProdSV)
  let resolvedWarning: string | undefined = undefined;
  if (product.safetyWarning && product.safetyWarning.trim()) {
    resolvedWarning = product.safetyWarning.trim();
  } else if (product.safetyType === 'toy_under_3') {
    resolvedWarning =
      'Achtung: Nicht für Kinder unter 36 Monaten geeignet. Erstickungsgefahr aufgrund verschluckbarer Kleinteile.';
  } else if (product.safetyType === 'collector_14') {
    resolvedWarning =
      'Sammlerartikel – Kein Spielzeug! Empfohlen ab 14 Jahren. Kann verschluckbare Kleinteile oder spitze Elemente enthalten.';
  } else if (product.safetyType === 'none') {
    resolvedWarning = undefined;
  } else if (product.category === 'Display' || product.category === 'Booster') {
    // Statutory default for sealed TCG displays & boosters
    resolvedWarning =
      'Achtung: Nicht für Kinder unter 36 Monaten geeignet. Erstickungsgefahr aufgrund verschluckbarer Kleinteile.';
  }

  // 2. Resolve GPSR Manufacturer & EU Responsible Person (never invent placeholder addresses)
  const validVendor =
    product.manufacturer &&
    product.manufacturer.trim() !== '' &&
    product.manufacturer.trim().toLowerCase() !== 'n/a' &&
    product.manufacturer.trim().toLowerCase() !== 'cardpirates'
      ? product.manufacturer.trim()
      : undefined;

  const gpsrMfrName = product.gpsrManufacturerName?.trim() || validVendor;
  const gpsrMfrAddress = product.gpsrManufacturerAddress?.trim();
  const gpsrMfrContact = product.gpsrManufacturerContact?.trim();

  const gpsrEuName = product.gpsrEuResponsibleName?.trim();
  const gpsrEuAddress = product.gpsrEuResponsibleAddress?.trim();
  const gpsrEuContact = product.gpsrEuResponsibleContact?.trim();

  const hasManufacturerBlock = Boolean(gpsrMfrAddress || gpsrMfrContact);
  const hasEuResponsibleBlock = Boolean(gpsrEuName || gpsrEuAddress || gpsrEuContact);
  const hasGpsrEntities = hasManufacturerBlock || hasEuResponsibleBlock;
  const showGpsrCard = Boolean(resolvedWarning || hasGpsrEntities || gpsrMfrName);

  // 3. Category-specific statutory / general notice
  const categoryNotice =
    product.category === 'Display' || product.category === 'Booster'
      ? 'Hinweis zur Kartensortierung: Die Zusammenstellung der Karten in Booster-Packs und Displays erfolgt zufällig durch den Hersteller. Ein Anspruch auf bestimmte Einzelkarten oder Seltenheitsstufen besteht nicht.'
      : product.category === 'Accessory'
        ? 'Lieferumfang-Hinweis: Sofern auf Produktabbildungen Sammelkarten, Booster oder Displays zur Veranschaulichung gezeigt werden, dienen diese ausschließlich der Dekoration und sind nicht im Lieferumfang enthalten.'
        : product.category === 'Single'
          ? product.isSealed
            ? 'Hinweis zu versiegelten Einzelkarten: Diese Einzelkarte befindet sich ungeöffnet in ihrer originalen Herstellerfolie (OVP). Durch die Folie können minimale produktions- oder verpackungsbedingte Toleranzen nicht vollständig geprüft werden.'
            : 'Hinweis zu Einzelkarten: Einzelkarten sind geöffnete Sammlerstücke. Minimale produktions- oder schnittbedingte Toleranzen können zustandsabhängig vorkommen.'
          : undefined;

  return (
    <>
      <section className="space-y-3 text-left" aria-label="Produktinformationen und rechtliche Hinweise">
        {/* 1. Produktbeschreibung & generelle Hinweise */}
        {(resolvedDescription || hasDescriptionHtml || categoryNotice) && (
          <details className="cp-accordion rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden" open>
            <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer select-none hover:bg-zinc-900/60 transition-colors">
              <span className="flex items-center gap-2.5 text-xs font-extrabold text-white tracking-wide">
                <FileText size={15} className="text-zinc-400 shrink-0" aria-hidden="true" />
                <span>Produktbeschreibung &amp; Hinweise</span>
              </span>
              <ChevronDown
                size={16}
                className="cp-accordion-chevron text-zinc-400 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <div className="px-4 pb-4 pt-1 border-t border-zinc-900 space-y-3">
              {hasDescriptionHtml ? (
                <div
                  className="text-xs sm:text-sm text-zinc-300 leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
                />
              ) : resolvedDescription ? (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {resolvedDescription}
                </p>
              ) : null}

              {categoryNotice && (
                <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-start gap-2.5 text-[11px] text-zinc-300 leading-relaxed">
                  <Info size={15} className="text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{categoryNotice}</p>
                </div>
              )}
            </div>
          </details>
        )}

        {/* 2. Zustands-Leitfaden für Einzelkarten (nur bei Singles) */}
        {product.category === 'Single' && (
          <details className="cp-accordion rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden">
            <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer select-none hover:bg-zinc-900/60 transition-colors">
              <span className="flex items-center gap-2.5 text-xs font-extrabold text-white tracking-wide">
                <ShieldAlert size={15} className="text-zinc-400 shrink-0" aria-hidden="true" />
                <span>Zustands-Leitfaden für Einzelkarten</span>
              </span>
              <ChevronDown
                size={16}
                className="cp-accordion-chevron text-zinc-400 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-zinc-900">
              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="font-bold text-white">Sealed (OVP)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Originalverschweißte Promo- oder Sammlerkarte in ungeöffneter Herstellerfolie.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-white">Mint (MT)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Makelloser Sammlerzustand ohne sichtbare Gebrauchsspuren, Kratzer oder Kantenabrieb.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-white">Near Mint (NM)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Nahezu neuwertiger Zustand („boosterfrisch“). Maximal winzige, kaum erkennbare Produktions- oder Schnittspuren.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-white">Excellent (EX)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Leichte sichtbare Spuren wie dezentes Whitening an Kanten/Ecken oder feine Oberflächenkratzer, ohne Knicke.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-white">Good (GD)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Deutliche Spiel- oder Lagerspuren an Rändern, Ecken oder der Oberfläche; weiterhin sammel- und turniergeeignet.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-white">Light Played / Played / Poor (LP · PL · PO)</dt>
                  <dd className="text-zinc-400 leading-relaxed">
                    Deutlich bespielte bis stark beschädigte Karten (Kantenabrieb, Kratzer oder Knicke).
                  </dd>
                </div>
              </dl>
            </div>
          </details>
        )}

        {/* 3. Herstellerinformation & Produktsicherheit (GPSR) */}
        {showGpsrCard && (
          <details className="cp-accordion rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden">
            <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer select-none hover:bg-zinc-900/60 transition-colors">
              <span className="flex items-center gap-2.5 text-xs font-extrabold text-white tracking-wide">
                <ShieldCheck size={15} className="text-zinc-400 shrink-0" aria-hidden="true" />
                <span>
                  {hasGpsrEntities || gpsrMfrName
                    ? 'Herstellerinformation & Produktsicherheit (GPSR)'
                    : 'Produktsicherheit & Warnhinweise (GPSR)'}
                </span>
              </span>
              <ChevronDown
                size={16}
                className="cp-accordion-chevron text-zinc-400 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-zinc-900 space-y-3">
              {resolvedWarning && (
                <div
                  role="note"
                  className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5"
                >
                  <AlertTriangle
                    size={16}
                    className="text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                      Warn- &amp; Sicherheitshinweise
                    </div>
                    <p className="text-xs text-amber-100/90 leading-relaxed">{resolvedWarning}</p>
                  </div>
                </div>
              )}

              {(hasManufacturerBlock || hasEuResponsibleBlock || gpsrMfrName) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(hasManufacturerBlock || gpsrMfrName) && (
                    <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5 text-xs">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        Hersteller
                      </div>
                      {gpsrMfrName && (
                        <div className="font-extrabold text-white">{gpsrMfrName}</div>
                      )}
                      {gpsrMfrAddress && (
                        <div className="text-zinc-300 leading-snug">
                          <span className="text-zinc-500 font-semibold">Anschrift: </span>
                          {gpsrMfrAddress}
                        </div>
                      )}
                      {gpsrMfrContact && (
                        <div className="text-zinc-300 leading-snug">
                          <span className="text-zinc-500 font-semibold">Kontakt: </span>
                          {renderContactValue(gpsrMfrContact)}
                        </div>
                      )}
                    </div>
                  )}

                  {hasEuResponsibleBlock && (
                    <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5 text-xs">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        EU-Verantwortliche Person / Importeur
                      </div>
                      {gpsrEuName && (
                        <div className="font-extrabold text-white">{gpsrEuName}</div>
                      )}
                      {gpsrEuAddress && (
                        <div className="text-zinc-300 leading-snug">
                          <span className="text-zinc-500 font-semibold">Anschrift: </span>
                          {gpsrEuAddress}
                        </div>
                      )}
                      {gpsrEuContact && (
                        <div className="text-zinc-300 leading-snug">
                          <span className="text-zinc-500 font-semibold">Kontakt: </span>
                          {renderContactValue(gpsrEuContact)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </details>
        )}

        {/* 4. Versand, Zahlung & Widerrufsrecht */}
        <details className="cp-accordion rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden">
          <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer select-none hover:bg-zinc-900/60 transition-colors">
            <span className="flex items-center gap-2.5 text-xs font-extrabold text-white tracking-wide">
              <Truck size={15} className="text-zinc-400 shrink-0" aria-hidden="true" />
              <span>Versand, Zahlung &amp; Widerrufsrecht</span>
            </span>
            <ChevronDown
              size={16}
              className="cp-accordion-chevron text-zinc-400 shrink-0"
              aria-hidden="true"
            />
          </summary>
          <div className="px-4 pb-4 pt-2 border-t border-zinc-900 space-y-3">
            <ul className="space-y-2 text-xs text-zinc-300 leading-relaxed list-disc pl-4">
              <li>
                Versand Deutschland (DHL / Deutsche Post): 4,99 € pauschal · Versandkostenfrei ab
                150 € Bestellwert · Lieferzeit: 2–4 Werktage.
              </li>
              <li>
                Versand International (u. a. AT, CH, EU): 13,99 € pauschal · Versandkostenfrei ab
                250 € Bestellwert.
              </li>
              <li>14 Tage gesetzliches Widerrufsrecht für Verbraucher.</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onOpenLegalModal('shipping')}
                className="text-zinc-200 hover:text-white underline underline-offset-2 cursor-pointer transition-colors"
              >
                Alle Versand- &amp; Zahlungsbedingungen →
              </button>
              <button
                type="button"
                onClick={() => onOpenLegalModal('widerruf')}
                className="text-zinc-200 hover:text-white underline underline-offset-2 cursor-pointer transition-colors"
              >
                Zur Widerrufsbelehrung →
              </button>
            </div>
          </div>
        </details>
      </section>

      {/* Shipping / Widerruf Info Modal */}
      {activeLegalModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            onClick={onCloseLegalModal}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeLegalModal === 'shipping'
                ? 'Versand- und Zahlungsinformationen'
                : 'Widerrufsbelehrung'
            }
            className="relative z-10 w-full max-w-lg max-h-[85vh] bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-left"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-900">
              <h3 className="text-sm font-black text-white">
                {activeLegalModal === 'shipping'
                  ? 'Versand- & Zahlungsinformationen'
                  : 'Widerrufsbelehrung (Warenkauf)'}
              </h3>
              <button
                type="button"
                onClick={onCloseLegalModal}
                aria-label="Schließen"
                className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-zinc-300 leading-relaxed">
              {activeLegalModal === 'shipping' ? (
                <>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Versand &amp; Verpackung</h4>
                    <p>
                      Wir versenden alle Bestellungen (Displays, Booster, Einzelkarten, Figuren und
                      Zubehör) sorgfältig und bruchsicher verpackt mit unserem Versandpartner DHL /
                      Deutsche Post.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Versandkosten</h4>
                    <p>
                      Innerhalb Deutschlands: Pauschal 4,99 € pro Bestellung. Ab einem Bestellwert
                      von 150,00 € liefern wir innerhalb Deutschlands versandkostenfrei.
                    </p>
                    <p>
                      International (u. a. Österreich, Schweiz, EU): Pauschal 13,99 € pro
                      Bestellung. Ab einem Bestellwert von 250,00 € liefern wir international
                      versandkostenfrei.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Lieferzeiten &amp; Vorbestellungen</h4>
                    <p>
                      Die Lieferzeit für lagernde Artikel beträgt innerhalb Deutschlands 2–4
                      Werktage nach Zahlungseingang (international ca. 3–7 Werktage). Bei
                      Vorbestellungen gilt das direkt am jeweiligen Produkt ausgewiesene
                      Erscheinungs- bzw. Lieferdatum.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Zahlungsarten</h4>
                    <p>
                      Im Shopify Checkout stehen dir sichere Zahlungsarten (u. a. PayPal,
                      Kreditkarte, Apple Pay, Google Pay / Shop Pay) zur Verfügung. Alle
                      Produktpreise verstehen sich inklusive gesetzlicher MwSt. (sofern nicht
                      ausdrücklich nach § 25a UStG differenzbesteuert).
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Widerrufsrecht</h4>
                    <p>
                      Verbraucher haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen
                      diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem
                      Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer
                      ist, die Waren in Besitz genommen haben.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Folgen des Widerrufs</h4>
                    <p>
                      Sie tragen die unmittelbaren Kosten der Rücksendung der Waren. Sie müssen für
                      einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust
                      auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der
                      Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist (dies gilt
                      insbesondere beim Aufreißen von Hersteller-Versiegelungen an
                      originalverschweißten Sammelkarten-Displays oder Booster-Packs).
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-white">Kontakt für Widerruf</h4>
                    <p>
                      Bitte sende deine eindeutige Widerrufserklärung an:{' '}
                      <a
                        href="mailto:support@cardpirates.de?subject=Widerruf"
                        className="text-white underline underline-offset-2"
                      >
                        support@cardpirates.de
                      </a>
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 border-t border-zinc-900">
              <button
                type="button"
                onClick={onCloseLegalModal}
                className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs cursor-pointer transition-colors"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Helper hook for managing the shipping/widerruf legal modal state on product detail pages.
 */
export function useShopLegalModal() {
  const [activeLegalModal, setActiveLegalModal] = useState<'shipping' | 'widerruf' | null>(null);
  return {
    activeLegalModal,
    openLegalModal: (modal: 'shipping' | 'widerruf') => setActiveLegalModal(modal),
    closeLegalModal: () => setActiveLegalModal(null),
  };
}
