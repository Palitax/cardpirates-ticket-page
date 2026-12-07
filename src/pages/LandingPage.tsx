import { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, Check, ShoppingBag, Store, ExternalLink } from 'lucide-react';
import { shopifyService } from '../services/shopify';
import type { ShopifyProduct } from '../services/shopify';
import EventCard from '../components/EventCard';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@heroui/react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import logoSchrift from '../assets/cardpirates-schrift-weiss.png';
import logoAnimVideo from '../assets/cardpirates-logo-kleiner.mp4';
import whatsappQrImg from '../assets/whatsapp-community-qr.png';
import { syncService } from '../services/syncService';
import { formatPrice } from '../utils/formatters';

const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/JcT8i8eSF0X4pAbfZOy0Gs?s=qs&p=i&iam=2';

import { newsletterService } from '../services/newsletterService';
import TicketInventoryBadge from '../components/TicketInventoryBadge';
import { getBoughtTicketsCountForEvent, MAX_TICKETS_PER_EVENT, isEventSoldOut } from '../utils/ticketLimits';

const ENABLE_QR_CODE = false;

interface TicketTimerProps {
  targetDate: string;
}

function TicketTimer({ targetDate }: TicketTimerProps) {
  const [timeLeft, setTimeLeft] = useState(() => calculate(targetDate));

  function calculate(dateStr: string) {
    const diff = +new Date(dateStr) - +new Date();
    if (diff <= 0) return 'Event läuft';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60) % 60));
    const secs = Math.floor((diff / 1000) % 60);

    const pad = (n: number) => String(n).padStart(2, '0');
    if (days > 0) {
      return `${days}t ${pad(hours)}st ${pad(mins)}m`;
    }
    return `${pad(hours)}st ${pad(mins)}m ${pad(secs)}s`;
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculate(targetDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider text-center mb-1 flex items-center justify-center gap-1.5 shrink-0 select-none">
      <span className="relative flex h-1.5 w-1.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
      </span>
      <span>Einlass in:</span>
      <span className="font-mono text-zinc-800 font-extrabold">{timeLeft}</span>
    </div>
  );
}

interface LandingPageProps {
  onQuickBuy: (event: ShopifyProduct) => void;
  currentUser: any | null;
  onRegisterTrigger: () => void;
}

export default function LandingPage({ onQuickBuy, currentUser, onRegisterTrigger }: LandingPageProps) {
  const navigate = useNavigate();
  const logoSchriftUrl = (window as any).ShopifyAssets?.logoSchriftUrl || logoSchrift;
  const logoAnimVideoUrl = (window as any).ShopifyAssets?.logoAnimVideoUrl || logoAnimVideo;
  const whatsappQrUrl = (window as any).ShopifyAssets?.whatsappQrUrl || whatsappQrImg;
  const [events, setEvents] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Carousel State for Mobile Swipe
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [hasSwiped, setHasSwiped] = useState(() => {
    return localStorage.getItem('has_swiped_carousel') === 'true';
  });

  useEffect(() => {
    if (carouselIndex !== 0 && !hasSwiped) {
      setHasSwiped(true);
      localStorage.setItem('has_swiped_carousel', 'true');
    }
  }, [carouselIndex, hasSwiped]);

  // Newsletter form state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

  // Local Purchased Tickets Check
  const [purchasedTickets, setPurchasedTickets] = useState<any[]>([]);
  const [activeQrModal, setActiveQrModal] = useState<{ ticketIds: string[]; title: string; activeIndex: number } | null>(null);

  const fetchPurchasedTickets = async () => {
    if (currentUser) {
      const key = `purchased_tickets_${currentUser.shopify_customer_id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setPurchasedTickets(parsed);
          const verified = await syncService.verifyAndSyncUserTickets(currentUser.shopify_customer_id, parsed);
          setPurchasedTickets(verified);
          return;
        } catch (e) {
          console.error(e);
        }
      }
    }
    setPurchasedTickets([]);
  };

  useEffect(() => {
    fetchPurchasedTickets();
    window.addEventListener('focus', fetchPurchasedTickets);
    return () => {
      window.removeEventListener('focus', fetchPurchasedTickets);
    };
  }, [currentUser]);

  // Request/release screen wake lock for scanning
  useEffect(() => {
    let lock: any = null;
    const getLock = async () => {
      if (activeQrModal && 'wakeLock' in navigator) {
        try {
          lock = await (navigator as any).wakeLock.request('screen');
        } catch (e) {
          console.warn('Wake Lock request failed:', e);
        }
      }
    };
    getLock();
    return () => {
      if (lock) {
        lock.release().catch((e: any) => console.warn(e));
      }
    };
  }, [activeQrModal]);

  useEffect(() => {
    document.title = 'Cardpirates';
    async function loadEvents() {
      try {
        const products = await shopifyService.getEvents();
        setEvents(products);
        setCarouselIndex(0);
      } catch (err) {
        console.error('Failed to load events schedule', err);
      } finally {
        setLoading(false);
      }
    }
    loadEvents();
  }, []);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      const res = await newsletterService.subscribe(newsletterEmail, 'landing_page');
      if (res.success) {
        setNewsletterSubmitted(true);
        setNewsletterEmail('');
      }
    }
  };

  const handleRegisterClick = () => {
    onRegisterTrigger();
  };

  const renderMainContent = () => {
    return (
      <>
        {/* Conditional Top Shop Header Bar (shown above the Cardpirates logo when events exist) */}
        {!loading && events.length > 0 && (
          <div className="max-w-xl mx-auto pt-2 md:pt-12 lg:pt-0">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-zinc-950/90 backdrop-blur-md border border-zinc-800/90 shadow-lg shadow-black/40">
              <div className="flex items-center gap-2 min-w-0">
                <Store size={14} className="text-zinc-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-zinc-300 truncate">
                  Cardpirates Online-Shop
                </span>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition-all active:scale-[0.98] shrink-0"
              >
                <span>Hier geht’s zum Shop</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        <header className="text-center pt-1.5 pb-1.5 max-w-xl sm:max-w-3xl mx-auto space-y-2 flex flex-col items-center">
          <div className="flex flex-col items-center space-y-0.5">
            <img 
              src={logoSchriftUrl} 
              alt="Cardpirates" 
              className="w-[70%] h-auto object-contain select-none pointer-events-none drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]" 
            />
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              {currentUser ? `Ahoi, ${currentUser.first_name}!` : 'Werde Teil der Crew!'}
            </h1>
          </div>
          <p className="text-sm text-zinc-400 leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            Triff uns und unsere Community auf einem unserer spannenden Events. Von exklusiven Cardshows über packende Turniere bis hin zu gemütlichen Community Meetups und Trade Nights.
          </p>
          {!currentUser && (
            <motion.button
              onClick={handleRegisterClick}
              animate={{
                boxShadow: [
                  "0 0 8px rgba(255, 255, 255, 0.35)",
                  "0 0 24px rgba(255, 255, 255, 0.85)",
                  "0 0 8px rgba(255, 255, 255, 0.35)"
                ]
              }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="mt-2 py-3 px-6 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition-all active:scale-[0.98] cursor-pointer border border-white"
            >
              Jetzt registrieren
            </motion.button>
          )}
        </header>

        {/* Event Schedule Section */}
        <section className="space-y-6 text-center">
          
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
              <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
              <p className="text-zinc-500 text-sm font-semibold">Lade Event-Zeitplan...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="p-8 bg-zinc-950 border border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-center gap-4 max-w-xl mx-auto">
              <AlertCircle size={32} className="text-zinc-600" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-zinc-200 font-bold text-sm">Aktuell sind keine Events geplant.</p>
                <p className="text-zinc-500 text-xs leading-relaxed">
                  Schau stattdessen in unserem Online-Shop vorbei und entdecke aktuelle Displays &amp; TCG-Produkte.
                </p>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs border border-white transition-all active:scale-[0.98] shadow-md"
              >
                <ShoppingBag size={14} aria-hidden="true" />
                <span>Im Shop stöbern</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              {/* Mobile Swipe-Stack Carousel (Fanned layout, physical ticket cutouts) */}
              <div className="md:hidden flex flex-col items-center select-none">
                
                {/* Stack Wrapper */}
                <div className="relative w-full h-[455px] flex items-center justify-center overflow-visible touch-pan-y">
                  {events.map((event, idx) => {
                    const offset = idx - carouselIndex;
                    const absOffset = Math.abs(offset);
                    
                    if (absOffset > 2) return null; // Render max 3 active cards for viewport speed
                    
                    const zIndex = 20 - absOffset;
                    const scale = 1 - absOffset * 0.08;
                    const rotateAngle = offset * 4.5; // Curved fan-out tilt
                    const xTranslation = offset * 115; // Spread offset to peek out sides
                    const opacity = 1 - absOffset * 0.35;

                    return (
                      <motion.div
                        key={event.id}
                        style={{
                          zIndex,
                          originY: 0.95
                        }}
                        animate={{
                          x: xTranslation,
                          scale,
                          rotate: rotateAngle,
                          opacity,
                        }}
                        drag={offset === 0 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.25}
                        onDragEnd={(_, info) => {
                          const threshold = 40;
                          if (info.offset.x < -threshold && carouselIndex < events.length - 1) {
                            setCarouselIndex(prev => prev + 1);
                          } else if (info.offset.x > threshold && carouselIndex > 0) {
                            setCarouselIndex(prev => prev - 1);
                          }
                        }}
                        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                        onClick={() => {
                          if (offset === 0) {
                            navigate(`/events/${event.handle}`);
                          } else {
                            setCarouselIndex(idx);
                          }
                        }}
                        className={`absolute left-1/2 -ml-[115px] w-[230px] h-[435px] bg-transparent border-none outline-none select-none ${offset === 0 ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        {/* Soft Premium Shadow Layer to fix Safari GPU drop-shadow clipping/pixelation bugs */}
                        <div 
                          className={`absolute pointer-events-none transition-all duration-300 rounded-[24px] bg-black ${
                            offset === 0 
                              ? 'inset-1.5 opacity-60 blur-xl' 
                              : 'inset-3.5 opacity-40 blur-md'
                          }`}
                        />

                        {/* Inner Card Container clipped into physical ticket for hardware-accelerated animations */}
                        <div 
                          style={{
                            clipPath: "path('M 0 16 A 16 16 0 0 1 16 0 L 214 0 A 16 16 0 0 1 230 16 L 230 252 A 8 8 0 0 0 230 268 L 230 419 A 16 16 0 0 1 214 435 L 16 435 A 16 16 0 0 1 0 419 L 0 268 A 8 8 0 0 0 0 252 Z')"
                          }}
                          className="w-full h-full bg-black rounded-[24px] overflow-hidden flex flex-col justify-between relative z-10"
                        >
                          {/* Card Cover image/video with fading gradient blend */}
                          <div className="relative h-[175px] w-full overflow-hidden shrink-0 bg-black flex items-center justify-center">
                            {/* Inventory Badge Overlay */}
                            {(() => {
                              const isSoldOut = isEventSoldOut(event, currentUser);
                              const minQuantityAvailable = event.variants.nodes.reduce<number | null>((min, v) => {
                                if (typeof v.quantityAvailable === 'number') {
                                  return min === null ? v.quantityAvailable : Math.min(min, v.quantityAvailable);
                                }
                                return min;
                              }, null);
                              return (
                                <div className="absolute top-3 left-3 z-30 pointer-events-none">
                                  <TicketInventoryBadge availableForSale={!isSoldOut} quantityAvailable={minQuantityAvailable} size="sm" />
                                </div>
                              );
                            })()}

                            {/* Event Cover Video */}
                            <video
                              autoPlay
                              loop
                              muted
                              playsInline
                              poster={event.images.nodes[0]?.url}
                              className="w-full h-full object-cover"
                              src={event.eventVideoUrl?.value || logoAnimVideoUrl}
                            />

                            {/* Balanced Top Fadeout Overlay blending smoothly into black page background */}
                            <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black via-black/85 to-transparent pointer-events-none z-20" />

                            {/* Bottom Fadeout Overlay blending into white ticket stub */}
                            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none z-20" />
                          </div>

                          {/* Card details */}
                          <div className="flex-1 p-3.5 pt-1.5 flex flex-col justify-between bg-white text-zinc-800">
                            {/* Event Title below cover logo */}
                            <div className="text-center px-1 pb-2 shrink-0">
                              <h3 className="text-xs font-black text-zinc-900 tracking-tight leading-snug uppercase">
                                {event.title}
                              </h3>
                            </div>

                            <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-left">
                              <div className="min-w-0">
                                <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Ort</span>
                                <span className="block text-[10px] text-zinc-800 font-extrabold truncate">{event.eventLocation?.value || 'TBA'}</span>
                              </div>
                              <div className="min-w-0">
                                <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Datum</span>
                                <span className="block text-[10px] text-zinc-800 font-extrabold truncate">
                                  {event.eventDate?.value ? new Date(event.eventDate.value).toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: '2-digit' }) : 'TBA'}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Uhrzeit</span>
                                <span className="block text-[10px] text-zinc-800 font-extrabold truncate">
                                  {event.eventDate?.value ? new Date(event.eventDate.value).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'TBA'}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Kategorie</span>
                                <span className="block text-[9px] text-zinc-500 font-extrabold truncate uppercase tracking-widest">Crew-Event</span>
                              </div>
                            </div>

                            {/* Perforation Line with CSS Notches */}
                            <div className="relative my-2 shrink-0">
                              <div className="border-t border-dashed border-zinc-200 w-full" />
                            </div>

                            {/* Bottom Barcode or Buy Ticket Button */}
                            <div className="flex flex-col items-center justify-center shrink-0 min-h-[40px] w-full">
                              {event.eventDate?.value && (
                                <TicketTimer targetDate={event.eventDate.value} />
                              )}
                              {(() => {
                                const matchingTickets = purchasedTickets.filter(t => t.event_id === event.id || t.id === event.id);
                                const totalBought = getBoughtTicketsCountForEvent(currentUser?.shopify_customer_id, event.id, event.title);
                                const isMaxLimit = totalBought >= MAX_TICKETS_PER_EVENT;
                                const isSoldOut = isEventSoldOut(event, currentUser);

                                if (isSoldOut && matchingTickets.length === 0) {
                                  return (
                                    <button
                                      disabled
                                      className="w-full py-2.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold text-xs cursor-not-allowed opacity-90 flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                      <span>Ausverkauft</span>
                                    </button>
                                  );
                                }

                                if (matchingTickets.length > 0) {
                                  return (
                                    <div className="flex flex-col items-center gap-2 select-none mb-1 text-center shrink-0 w-full px-2">
                                      <div 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveQrModal({ 
                                            ticketIds: matchingTickets.map(t => t.id), 
                                            title: event.title, 
                                            activeIndex: 0 
                                          });
                                        }}
                                        className="flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.05] active:scale-[0.97] transition-all select-none"
                                        title="Tippen zum Vorzeigen"
                                      >
                                        {/* Glowing Green Circle with Checkmark */}
                                        <div className="relative w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                                          <Check size={20} className="text-emerald-500" strokeWidth={3} />
                                          
                                          {/* Ticket Count Badge (if quantity > 1) */}
                                          {matchingTickets.length > 1 && (
                                            <div className="absolute top-0 right-0 w-4.5 h-4.5 bg-emerald-600 border border-white text-white rounded-full flex items-center justify-center font-black text-[8px] shadow-sm z-20">
                                              {matchingTickets.length}
                                            </div>
                                          )}
                                        </div>
                                        
                                        <span className="text-[9px] font-black uppercase text-emerald-600 tracking-wider">
                                          Du bist an Board!
                                        </span>
                                      </div>

                                      {isSoldOut ? (
                                        <button
                                          disabled
                                          className="w-full py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-600 font-extrabold text-[10px] cursor-not-allowed opacity-80"
                                        >
                                          Ausverkauft
                                        </button>
                                      ) : isMaxLimit ? (
                                        <button
                                          disabled
                                          className="w-full py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-600 font-extrabold text-[10px] cursor-not-allowed opacity-80"
                                        >
                                          Limit (10/10) erreicht
                                        </button>
                                      ) : (
                                        <Button
                                          variant="outline"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onQuickBuy(event);
                                          }}
                                          className="w-full py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-black font-extrabold text-[11px] active:scale-98 transition-all flex items-center justify-center cursor-pointer border border-zinc-300"
                                        >
                                          weiteres Ticket kaufen
                                        </Button>
                                      )}
                                    </div>
                                  );
                                }

                                if (isSoldOut) {
                                  return (
                                    <button
                                      disabled
                                      className="w-full py-2.5 rounded-full bg-zinc-200 text-zinc-500 font-extrabold text-xs cursor-not-allowed border border-zinc-300"
                                    >
                                      Ausverkauft
                                    </button>
                                  );
                                }

                                if (isMaxLimit) {
                                  return (
                                    <button
                                      disabled
                                      className="w-full py-2.5 rounded-full bg-rose-100 text-rose-700 font-extrabold text-xs cursor-not-allowed border border-rose-300"
                                    >
                                      Limit (10/10) erreicht
                                    </button>
                                  );
                                }

                                const isMultiVariant = event.variants.nodes.length > 1;
                                const selectedVariant = currentUser ? (
                                  (() => {
                                    const isBusiness = currentUser.user_type === 'business';
                                    return event.variants.nodes.find(v => 
                                      isBusiness 
                                        ? (v.title.toLowerCase().includes('aussteller') || v.title.toLowerCase().includes('business'))
                                        : (v.title.toLowerCase().includes('privat') || v.title.toLowerCase().includes('einzel'))
                                    ) || event.variants.nodes[0];
                                  })()
                                ) : event.variants.nodes[0];

                                const formattedPriceStr = currentUser 
                                  ? formatPrice(selectedVariant.price.amount, selectedVariant.price.currencyCode)
                                  : (isMultiVariant 
                                      ? `ab ${formatPrice(event.variants.nodes[0]?.price.amount, event.variants.nodes[0]?.price.currencyCode)}`
                                      : formatPrice(event.variants.nodes[0]?.price.amount, event.variants.nodes[0]?.price.currencyCode));

                                return (
                                  <Button
                                    variant="primary"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onQuickBuy(event);
                                    }}
                                    className="w-full py-2.5 rounded-full bg-black hover:bg-zinc-950 text-white font-extrabold text-xs shadow-md active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-black"
                                  >
                                    Ticket kaufen ({formattedPriceStr})
                                  </Button>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Carousel Indicators */}
                <div className="flex gap-1.5 mt-3 justify-center items-center">
                  {events.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCarouselIndex(idx)}
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${idx === carouselIndex ? 'w-4.5 bg-white' : 'bg-zinc-700'}`}
                      aria-label={`Gehe zu Event ${idx + 1}`}
                    />
                  ))}
                </div>

                {/* Swipe Tutorial */}
                {!hasSwiped && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-center gap-1.5 mt-4 text-[10px] uppercase tracking-widest text-zinc-500 font-bold pointer-events-none"
                  >
                    <motion.span
                      animate={{ x: [-8, 8, -8] }}
                      transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                      className="text-xs"
                    >
                      ↔️
                    </motion.span>
                    <span>Wische zum Durchblättern</span>
                  </motion.div>
                )}
              </div>

              {/* Desktop List View */}
              <div className="hidden md:flex flex-col items-stretch gap-6 w-fit min-w-[896px] max-w-full mx-auto px-10 pb-6">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onQuickBuy={onQuickBuy}
                    purchasedTickets={purchasedTickets}
                    onShowQr={(ticketIds, title) => setActiveQrModal({ ticketIds, title, activeIndex: 0 })}
                    currentUser={currentUser}
                    onRegisterTrigger={onRegisterTrigger}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* Community Call to Actions & Newsletter (Bottom of Page) */}
        <section className="pt-10 border-t border-zinc-900 max-w-xl mx-auto text-center space-y-6">
          <div className="flex flex-col items-center gap-5">
            {/* WhatsApp Community QR-Code Card */}
            <div className="w-full max-w-sm p-6 rounded-3xl bg-zinc-950/90 border border-zinc-800/90 shadow-xl space-y-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>WhatsApp Community</span>
                </div>
                <h2 className="text-base font-black text-white tracking-tight">
                  Tritt unserer WhatsApp-Community bei
                </h2>
              </div>

              <a
                href={WHATSAPP_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp-Community per QR-Code oder Direktlink beitreten"
                className="block w-44 h-44 mx-auto bg-white p-2.5 rounded-2xl shadow-lg hover:scale-[1.02] active:scale-[0.99] transition-transform"
              >
                <img
                  src={whatsappQrUrl}
                  alt="WhatsApp-Community QR-Code"
                  className="w-full h-full object-contain rounded-lg"
                />
              </a>

              <div className="space-y-2.5">
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Scanne den QR-Code mit deiner Smartphone-Kamera oder tritt direkt über den Link bei.
                </p>
                <a
                  href={WHATSAPP_COMMUNITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-white font-bold text-xs transition-all active:scale-[0.98]"
                >
                  <span>Direkt in WhatsApp öffnen</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Email Newsletter Input container */}
            <div className="w-full max-w-sm space-y-2 mt-2 pt-3 border-t border-zinc-800">
              {newsletterSubmitted ? (
                <p className="text-xs text-white font-semibold bg-zinc-900 border border-zinc-800 py-2.5 px-4 rounded-xl text-center animate-fade-in">
                  ✓ Danke für deine Anmeldung zum Newsletter!
                </p>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                  <input
                    type="email"
                    placeholder="Deine E-Mail-Adresse"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    required
                    className="flex-1 bg-zinc-950 border border-zinc-900 focus:border-white rounded-xl px-4 py-2.5 text-base text-white placeholder-zinc-700 outline-none transition-all"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    className="bg-white hover:bg-zinc-200 text-black border border-white rounded-xl text-xs font-bold px-4 py-2.5 transition-all cursor-pointer"
                  >
                    Anmelden
                  </Button>
                </form>
              )}
              <p className="text-[10px] text-zinc-500 text-center leading-normal">
                Melde dich hier für unseren E-Mail-Newsletter an, um keine Ticket-Verkäufe zu verpassen.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  };

  return (
    <div 
      className="px-4 sm:px-6 pb-24 pt-16 md:pt-4 max-w-7xl mx-auto space-y-12 animate-fade-in text-zinc-300 transition-opacity duration-150 overflow-x-hidden"
    >
      {renderMainContent()}
      
      {activeQrModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          {/* Backdrop for Desktop/Web, also closes the modal */}
          <div 
            onClick={() => setActiveQrModal(null)}
            className="absolute inset-0 bg-black/75 md:bg-black/60 backdrop-blur-sm"
          />
          
          {/* Modal Container */}
          <div 
            className="relative bg-white text-zinc-950 w-full h-full md:h-auto md:max-w-md md:rounded-3xl flex flex-col items-center justify-between p-6 sm:p-8 select-none shadow-2xl animate-fade-in z-10 overflow-y-auto overscroll-contain"
          >
            <div className="w-full max-w-xs flex flex-col items-center my-auto py-4">
                <div className="text-center space-y-1.5 w-full">
                  <h2 className="text-base font-black leading-snug text-zinc-900 px-2">
                    {activeQrModal.title}
                  </h2>
                </div>
                
                {ENABLE_QR_CODE ? (
                  <>
                    <div className="my-6 bg-white p-4 rounded-3xl shadow-xl flex justify-center items-center border border-zinc-150/50">
                      <QRCodeSVG 
                        value={activeQrModal.ticketIds[activeQrModal.activeIndex]}
                        size={200}
                        bgColor={"#ffffff"}
                        fgColor={"#09090b"}
                        level={"Q"}
                      />
                    </div>
                    <div className="text-center space-y-2 mb-4">
                      <p className="text-xs font-bold text-zinc-800">Bitte zeige diesen QR-Code am Einlass vor.</p>
                      <p className="text-[9px] text-zinc-500 max-w-[90%] mx-auto leading-relaxed">
                        Stelle deine Display-Helligkeit für optimale Scanbarkeit auf das Maximum.
                      </p>
                    </div>
                  </>
                ) : (() => {
                  const currentTicketId = activeQrModal.ticketIds[activeQrModal.activeIndex];
                  const ticket = purchasedTickets.find(t => t.id === currentTicketId);
                  if (!ticket) return null;

                  const formattedDate = ticket.date 
                    ? new Date(ticket.date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : 'TBA';

                  return (
                    <div className="w-full space-y-4 my-6 p-5 bg-zinc-50 border border-zinc-150 rounded-2xl text-left">
                      <div className="space-y-1">
                        <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Ticket-Inhaber</span>
                        <span className="block text-sm font-extrabold text-zinc-800">
                          {ticket.firstName || currentUser?.first_name || ''} {ticket.lastName || currentUser?.last_name || ''}
                        </span>
                      </div>

                      <div className="space-y-1 border-t border-zinc-200/60 pt-3">
                        <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Ort & Datum</span>
                        <span className="block text-[10px] text-zinc-700 font-extrabold leading-normal">
                          {ticket.location || 'TBA'} <br />
                          {formattedDate}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 border-t border-zinc-200/60 pt-3">
                        <div className="space-y-1">
                          <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Ticketnummer</span>
                          <span className="block text-xs font-mono font-black text-red-650 uppercase tracking-wider">
                            {ticket.ticketNumber || `CP-${ticket.id.substring(0, 6).toUpperCase()}`}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="block text-[8px] text-zinc-400 font-bold uppercase tracking-wider">Status</span>
                          <span className="block text-xs font-bold text-emerald-600 uppercase">Gültig</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {activeQrModal.ticketIds.length > 1 && (
                  <div className="flex items-center justify-between w-full mt-2 select-none">
                    <button
                      onClick={() => setActiveQrModal(prev => prev ? { ...prev, activeIndex: (prev.activeIndex - 1 + prev.ticketIds.length) % prev.ticketIds.length } : null)}
                      className="bg-zinc-100 hover:bg-zinc-250 text-zinc-800 font-bold rounded-lg text-[10px] px-3 py-1.5 cursor-pointer transition-all active:scale-[0.95]"
                    >
                      &larr; Zurück
                    </button>
                    <span className="text-xs font-black text-zinc-500 font-mono">
                      {activeQrModal.activeIndex + 1} / {activeQrModal.ticketIds.length}
                    </span>
                    <button
                      onClick={() => setActiveQrModal(prev => prev ? { ...prev, activeIndex: (prev.activeIndex + 1) % prev.ticketIds.length } : null)}
                      className="bg-zinc-100 hover:bg-zinc-250 text-zinc-800 font-bold rounded-lg text-[10px] px-3 py-1.5 cursor-pointer transition-all active:scale-[0.95]"
                    >
                      Weiter &rarr;
                    </button>
                  </div>
                 )}

                {/* Bottom Close Button */}
                <Button
                  variant="primary"
                  onPress={() => setActiveQrModal(null)}
                  className="w-full mt-5 py-3 rounded-2xl bg-zinc-950 hover:bg-black text-white font-extrabold text-xs cursor-pointer border border-zinc-900 active:scale-[0.98] shadow-lg flex items-center justify-center gap-1.5"
                >
                  Schließen
                </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
