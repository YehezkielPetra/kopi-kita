import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Coffee,
  LogOut,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { fetchMe, fetchMenu, fetchMyOrders, fetchPaymentMethods, formatIdr } from "./api";
import { AuthModal } from "./components/AuthModal";
import { CheckoutModal } from "./components/CheckoutModal";
import { CupVisualizer } from "./components/CupVisualizer";
import { DrinkCustomizerModal } from "./components/DrinkCustomizerModal";
import GlideSelect from "./components/GlideSelect";
import { MenuSkeleton } from "./components/MenuSkeleton";
import {
  SlushMarquee,
  SlushRibbonBand,
  SlushRibbonHero,
  SlushSticker,
} from "./components/SlushDecorations";
import type {
  CartEntry,
  Category,
  Customizations,
  FulfillmentType,
  MenuItem,
  ModifierGroup,
  OrderRecord,
  PaymentMethodInfo,
  User,
} from "./types";

const TOKEN_STORAGE_KEY = "kopi_kita_token";
const ENTRY_MODE_KEY = "kopi_kita_entry_mode";

const CUP_BACKDROPS = ["#dceeff", "#e9ccff", "#55db9c", "#ffd731", "#e9e9e9"];

const PICKUP_SLOT_OPTIONS = [
  { value: "As soon as ready (10 min)", label: "As soon as ready", tag: "~10 min" },
  { value: "In 20 minutes", label: "In 20 minutes", tag: "Queue" },
  { value: "In 30 minutes", label: "In 30 minutes", tag: "Scheduled" },
  { value: "In 45 minutes", label: "In 45 minutes", tag: "Scheduled" },
];

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodInfo[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Fulfillment state (Dine in / Take away)
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("dine_in");
  const [tableNumber, setTableNumber] = useState("04");
  const [pickupSlot, setPickupSlot] = useState("As soon as ready (10 min)");

  // Auth / Guest state
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showWelcomeGate, setShowWelcomeGate] = useState<boolean>(
    () => !localStorage.getItem(TOKEN_STORAGE_KEY) && !localStorage.getItem(ENTRY_MODE_KEY)
  );

  // Interactive Hero Cup preview state
  const [heroTemp, setHeroTemp] = useState<"iced" | "hot">("iced");
  const [heroIce, setHeroIce] = useState<"less-ice" | "normal" | "extra-ice">("normal");
  const [heroSugar, setHeroSugar] = useState<"25" | "50" | "normal">("normal");
  const [heroSquashKey, setHeroSquashKey] = useState(1);

  // Cart & Modals
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [badgeSquashKey, setBadgeSquashKey] = useState(0);
  const [ticketNodKey, setTicketNodKey] = useState(0);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>([]);
  const [showOrdersDrawer, setShowOrdersDrawer] = useState(false);
  const orderBtnRef = useRef<HTMLButtonElement | null>(null);
  const [arcFlyers, setArcFlyers] = useState<
    { id: number; startX: number; startY: number; dx: number; dy: number; peakY: number; qty: number }[]
  >([]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    fetchMe(token)
      .then((u) => {
        setUser(u);
        return fetchMyOrders(token);
      })
      .then((orders) => setRecentOrders(orders))
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      });
  }, [token]);

  useEffect(() => {
    fetchPaymentMethods()
      .then(setPaymentMethods)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setMenuLoading(true);
    setMenuError(null);

    const timer = window.setTimeout(() => {
      fetchMenu({ category: activeCategory, search: searchQuery })
        .then((data) => {
          if (!active) return;
          setCategories(data.categories);
          setItems(data.items);
          setModifierGroups(data.modifier_groups);
          setMenuLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setMenuError(err instanceof Error ? err.message : "Could not load menu");
          setMenuLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeCategory, searchQuery]);

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const subtotalIdr = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.unit_price_idr * entry.quantity, 0),
    [cart]
  );

  const taxIdr = Math.round(subtotalIdr * 0.1);
  const totalIdr = subtotalIdr + taxIdr;

  const handleAddToCart = (
    item: MenuItem,
    quantity: number,
    customizations: Customizations,
    unitPriceIdr: number,
    summaryLabels: string[]
  ) => {
    const key = `${item.id}-${JSON.stringify(customizations)}`;
    setCart((prev) => {
      const existing = prev.find((e) => e.key === key);
      if (existing) {
        return prev.map((e) =>
          e.key === key ? { ...e, quantity: e.quantity + quantity } : e
        );
      }
      return [
        ...prev,
        {
          key,
          item,
          quantity,
          unit_price_idr: unitPriceIdr,
          customizations,
          summary_labels: summaryLabels,
        },
      ];
    });
    setCustomizingItem(null);

    // Launch a Moving-in-Arcs cup sticker toward the header ORDER pill
    const targetRect = orderBtnRef.current?.getBoundingClientRect();
    if (targetRect) {
      const startX = window.innerWidth / 2;
      const startY = Math.min(window.innerHeight - 120, window.innerHeight * 0.68);
      const dx = targetRect.left + targetRect.width / 2 - startX;
      const dy = targetRect.top + targetRect.height / 2 - startY;
      const peakY = Math.min(dy - 110, -140);
      const flyerId = Date.now() + Math.random();
      setArcFlyers((prev) => [...prev, { id: flyerId, startX, startY, dx, dy, peakY, qty: quantity }]);
      window.setTimeout(() => {
        setBadgeSquashKey((k) => k + 1);
        setTicketNodKey((k) => k + 1);
      }, 420);
      window.setTimeout(() => {
        setArcFlyers((prev) => prev.filter((f) => f.id !== flyerId));
      }, 600);
    } else {
      setBadgeSquashKey((k) => k + 1);
      setTicketNodKey((k) => k + 1);
    }
  };

  const updateCartQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
    setBadgeSquashKey((k) => k + 1);
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((e) => e.key !== key));
    setBadgeSquashKey((k) => k + 1);
  };

  const clearCart = () => {
    setCart([]);
    setBadgeSquashKey((k) => k + 1);
  };

  const handleAuthenticated = (newToken: string, authedUser: User) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    localStorage.setItem(ENTRY_MODE_KEY, "member");
    setToken(newToken);
    setUser(authedUser);
    setShowWelcomeGate(false);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(ENTRY_MODE_KEY);
    setToken(null);
    setUser(null);
    setRecentOrders([]);
    setShowOrdersDrawer(false);
  };

  const handleOrderCompleted = (completedOrder: OrderRecord) => {
    setCart([]);
    setRecentOrders((prev) => [completedOrder, ...prev]);
    if (token) {
      fetchMe(token).then(setUser).catch(() => {});
    }
  };

  if (showWelcomeGate && !user) {
    return (
      <AuthModal
        fullPage
        guestName={guestName}
        onClose={() => {
          localStorage.setItem(ENTRY_MODE_KEY, "guest");
          setShowWelcomeGate(false);
        }}
        onAuthenticated={handleAuthenticated}
        onContinueAsGuest={(name, phone) => {
          localStorage.setItem(ENTRY_MODE_KEY, "guest");
          setGuestName(name);
          setGuestPhone(phone);
          setShowWelcomeGate(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-black pb-24 lg:pb-0">
      {/* Slush Top Marquee Banner */}
      <SlushMarquee />

      {/* Slush Pill Navigation */}
      <header className="sticky top-0 z-30 border-b border-black bg-[#dceeff]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Circular Logo Mark + Pill Nav Links */}
          <div className="flex items-center gap-2">
            <a
              href="#top"
              className="slush-pill kk-btn-tactile flex h-10 shrink-0 items-center gap-2 px-3.5 text-xs whitespace-nowrap"
            >
              <Coffee size={15} strokeWidth={2} />
              <span className="slush-label">KOPI KITA</span>
            </a>

            <nav className="hidden items-center gap-1.5 md:flex">
              <a
                href="#menu"
                className="slush-pill kk-btn-tactile flex h-10 items-center px-3.5 text-xs whitespace-nowrap"
              >
                MENU
              </a>
              <a
                href="#pay-local"
                className="slush-pill kk-btn-tactile flex h-10 items-center px-3.5 text-xs whitespace-nowrap"
              >
                PAY LOCAL
              </a>
            </nav>
          </div>

          {/* Right: Member/Guest Pill + Filled Carbon Order CTA */}
          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowOrdersDrawer(true)}
                  className="slush-pill kk-btn-tactile flex h-10 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                >
                  <Receipt size={14} strokeWidth={2} />
                  <span>ORDERS</span>
                </button>
                <div
                  className="hidden h-10 items-center gap-2 rounded-full border border-black px-3.5 text-xs font-bold whitespace-nowrap md:flex"
                  style={{ backgroundColor: "#ffd731" }}
                >
                  <span>{user.full_name}</span>
                  <span className="font-mono-num">{user.loyalty_points} pts</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="slush-pill kk-btn-tactile flex h-10 w-10 items-center justify-center"
                  aria-label="Sign out"
                >
                  <LogOut size={15} strokeWidth={2} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="slush-pill kk-btn-tactile flex h-10 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
              >
                <UserIcon size={14} strokeWidth={2} />
                <span>{guestName ? `GUEST · ${guestName.toUpperCase()}` : "SIGN IN / GUEST"}</span>
              </button>
            )}

            <button
              ref={orderBtnRef}
              type="button"
              onClick={() => {
                if (cart.length > 0) setCheckoutOpen(true);
                else document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="slush-pill-filled kk-btn-tactile flex h-10 items-center gap-2 px-4 text-xs whitespace-nowrap"
            >
              <ShoppingBag size={14} strokeWidth={2} />
              <span className="hidden sm:inline">ORDER</span>
              <span
                key={badgeSquashKey}
                className="kk-badge-squash font-mono-num flex h-5 min-w-5 items-center justify-center rounded-full border border-black px-1.5 text-[11px] font-bold text-black"
                style={{
                  backgroundColor: totalItemsCount > 0 ? "#ffd731" : "#ffffff",
                }}
              >
                {totalItemsCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Member Order History Modal */}
      {showOrdersDrawer && user && (
        <div
          className="kk-pose-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="orders-modal-title"
          onClick={() => setShowOrdersDrawer(false)}
        >
          <div
            className="kk-pose-sheet slush-card-elevated flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-b-none sm:rounded-[36px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black bg-[#e9ccff] px-6 py-4">
              <div>
                <h2 id="orders-modal-title" className="slush-label text-sm">
                  RECENT ORDERS
                </h2>
                <p className="mt-0.5 text-xs font-medium">
                  {user.full_name} · {user.loyalty_points} pts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOrdersDrawer(false)}
                className="slush-pill kk-btn-tactile flex h-9 w-9 items-center justify-center"
                aria-label="Close order history"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-white p-6">
              {recentOrders.length === 0 ? (
                <p className="py-6 text-center text-sm">
                  No orders yet. Your paid barista tickets will appear here.
                </p>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="slush-card bg-[#dceeff] p-4 text-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono-num text-sm font-bold">
                            #{String(ord.queue_number).padStart(3, "0")} · {ord.order_code}
                          </p>
                          <p className="mt-0.5 font-medium">
                            {ord.fulfillment_type === "dine_in"
                              ? `Dine in · Table ${ord.table_number}`
                              : `Take away · ${ord.pickup_slot || "Counter pickup"}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono-num text-sm font-bold">{formatIdr(ord.total_idr)}</p>
                          <span
                            className="slush-label mt-1 inline-block rounded-full border border-black px-2 py-0.5 text-[10px]"
                            style={{ backgroundColor: "#55db9c" }}
                          >
                            {ord.status}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2.5 border-t border-black pt-2 font-medium">
                        {ord.items.map((i) => `${i.quantity}x ${i.item_name}`).join(", ")} (
                        {ord.items.reduce((acc, i) => acc + i.quantity, 0)}{" "}
                        {ord.items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? "item" : "items"})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BAND 1: SKY WASH (#dceeff) HERO — 3D Blue Ribbon + Crushed Display + Floating Stickers */}
      <section
        id="top"
        className="relative border-b border-black bg-[#dceeff] py-12 lg:py-16"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <SlushRibbonHero />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Sculptural Display Block + Stickers + Fulfillment Controls */}
            <div className="lg:col-span-7">
              {/* Floating collage stickers */}
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <SlushSticker variant="ember" label="FRESH ROAST" rotate="-4deg" />
                <SlushSticker variant="sunburst" label="GULA AREN" rotate="3deg" />
                <SlushSticker variant="mint" label="QRIS READY" rotate="-2deg" />
              </div>

              <h1 className="font-lateral text-[68px] text-black sm:text-[104px] xl:text-[138px]">
                KOPI
                <br />
                KITA
              </h1>

              <p className="mt-6 max-w-xl text-lg font-medium leading-snug text-black sm:text-2xl">
                Indonesian specialty coffee brewed to your exact cup — ice, sugar, milk, dine-in or take-away, paid locally in seconds.
              </p>

              {/* Fulfillment Pill Toggle + Primary Filled CTA */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-full border border-black bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType("dine_in")}
                    className={`kk-btn-tactile flex h-10 items-center gap-2 rounded-full px-4 text-xs font-bold tracking-[0.032em] uppercase ${
                      fulfillmentType === "dine_in"
                        ? "bg-black text-white"
                        : "bg-white text-black"
                    }`}
                  >
                    <UtensilsCrossed size={14} strokeWidth={2} />
                    Dine in
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType("take_away")}
                    className={`kk-btn-tactile flex h-10 items-center gap-2 rounded-full px-4 text-xs font-bold tracking-[0.032em] uppercase ${
                      fulfillmentType === "take_away"
                        ? "bg-black text-white"
                        : "bg-white text-black"
                    }`}
                  >
                    <ShoppingBag size={14} strokeWidth={2} />
                    Take away
                  </button>
                </div>

                <a
                  href="#menu"
                  className="slush-pill-filled kk-btn-tactile inline-flex h-12 items-center px-6 text-xs"
                >
                  ORDER COFFEE NOW
                </a>
              </div>

              {/* Fulfillment meta pill bar */}
              <div
                key={fulfillmentType}
                className="kk-pose-step mt-4 inline-flex flex-wrap items-center gap-3 rounded-[20px] border border-black bg-white px-4 py-2.5 text-xs font-medium"
              >
                {fulfillmentType === "dine_in" ? (
                  <>
                    <span className="slush-label">Table number</span>
                    <input
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      aria-label="Table number"
                      className="font-mono-num w-14 rounded-full border border-black bg-[#ffd731] px-2 py-1 text-center text-xs font-bold"
                    />
                    <span>Order as guest or sign in for loyalty points</span>
                  </>
                ) : (
                  <>
                    <span className="slush-label">Pickup slot</span>
                    <GlideSelect
                      options={PICKUP_SLOT_OPTIONS}
                      value={pickupSlot}
                      onChange={(val) => setPickupSlot(val)}
                      ariaLabel="Pickup window"
                      showTags
                      surfaceColor="#e9ccff"
                      highlightColor="#ffd731"
                      textColor="#000000"
                      accentColor="#000000"
                      size="sm"
                      radius={16}
                      menuWidth={236}
                      placement="bottom"
                      align="left"
                      popDuration={180}
                      glideDuration={220}
                      rememberPosition
                      className="glide-select--slush"
                    />
                    <span>Counter pickup · Jl. Kemang Raya 18</span>
                  </>
                )}
              </div>
            </div>

            {/* Right: Interactive Signature Cup Card (Elevated 36px Slush Card) */}
            <div className="relative lg:col-span-5">
              <div className="slush-card-elevated relative p-6">
                {/* Rotated sticker overlapping top-right corner */}
                <div className="absolute -top-4 right-5 z-10">
                  <SlushSticker variant="violet" label="RP 26.000" rotate="5deg" />
                </div>

                <p className="slush-label text-[11px]">HOUSE SIGNATURE · GARUT & GAYO</p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight">
                  Es Kopi Susu Gula Aren
                </h2>

                <div className="my-5 flex items-center justify-center rounded-[24px] border border-black bg-[#e9ccff] py-4">
                  <CupVisualizer
                    drinkType="aren"
                    size="regular"
                    temperature={heroTemp}
                    iceLevel={heroIce}
                    sugarLevel={heroSugar}
                    squashKey={heroSquashKey}
                  />
                </div>

                {/* Live tactile Squash & Stretch + Secondary Action controls */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="slush-label">Serving</span>
                    <div className="flex gap-1.5">
                      {(["iced", "hot"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={heroTemp === t}
                          onClick={() => {
                            setHeroTemp(t);
                            setHeroSquashKey((k) => k + 1);
                          }}
                          className={`kk-btn-tactile rounded-full border border-black px-3 py-1 text-[11px] font-bold uppercase ${
                            heroTemp === t ? "bg-black text-white" : "bg-white text-black"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {heroTemp === "iced" && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="slush-label">Ice level</span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            { id: "less-ice", label: "Less" },
                            { id: "normal", label: "Normal" },
                            { id: "extra-ice", label: "Extra" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={heroIce === opt.id}
                            onClick={() => setHeroIce(opt.id)}
                            className={`kk-btn-tactile rounded-full border border-black px-3 py-1 text-[11px] font-bold uppercase ${
                              heroIce === opt.id ? "bg-[#55db9c] text-black" : "bg-white text-black"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="slush-label">Gula aren</span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { id: "25", label: "25%" },
                          { id: "50", label: "50%" },
                          { id: "normal", label: "100%" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={heroSugar === opt.id}
                          onClick={() => setHeroSugar(opt.id)}
                          className={`kk-btn-tactile rounded-full border border-black px-3 py-1 text-[11px] font-bold uppercase ${
                            heroSugar === opt.id ? "bg-[#ffd731] text-black" : "bg-white text-black"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: PAPER WHITE (#ffffff) DYNAMIC MENU + STICKY ORDER TICKET */}
      <main id="menu" className="border-b border-black bg-white py-12 lg:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="slush-label text-xs">LIVE FROM POSTGRESQL MENU</p>
              <h2 className="font-lateral mt-2 text-5xl sm:text-7xl">
                PICK YOUR CUP
              </h2>
            </div>

            <div className="relative w-full lg:w-72">
              <Search
                size={15}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-black"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search drinks or origin..."
                aria-label="Search menu"
                className="h-11 w-full rounded-full border border-black bg-white pr-4 pl-10 text-sm font-medium"
              />
            </div>
          </div>

          {/* Category Pill Row */}
          <div className="mb-8 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`kk-btn-tactile h-10 rounded-full border border-black px-4 text-xs font-bold tracking-[0.032em] uppercase ${
                activeCategory === "all" ? "bg-black text-white" : "bg-white text-black"
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setActiveCategory(cat.slug)}
                  className={`kk-btn-tactile h-10 rounded-full border border-black px-4 text-xs font-bold tracking-[0.032em] uppercase ${
                    active ? "bg-black text-white" : "bg-white text-black"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Menu Cards */}
            <div className="lg:col-span-8">
              {menuLoading ? (
                <MenuSkeleton count={6} />
              ) : menuError ? (
                <div className="slush-card bg-[#e9e9e9] p-8 text-center">
                  <p className="text-sm font-bold">Could not reach the Kopi Kita menu server</p>
                  <p className="mt-1 text-xs">{menuError}</p>
                </div>
              ) : items.length === 0 ? (
                <div className="slush-card bg-[#e9e9e9] p-8 text-center">
                  <p className="text-sm font-bold">No drinks match &ldquo;{searchQuery}&rdquo;.</p>
                </div>
              ) : (
                <div className="kk-pose-step grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {items.map((item, idx) => {
                    const backdrop = CUP_BACKDROPS[idx % CUP_BACKDROPS.length];
                    return (
                      <article
                        key={item.id}
                        className="slush-card flex flex-col justify-between p-6"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="slush-label rounded-full border border-black px-2.5 py-0.5 text-[10px]"
                                  style={{ backgroundColor: backdrop }}
                                >
                                  {item.origin || item.category_name}
                                </span>
                                {item.is_signature && (
                                  <span
                                    className="slush-label rounded-full border border-black px-2.5 py-0.5 text-[10px] text-white"
                                    style={{ backgroundColor: "#fb4903" }}
                                  >
                                    SIGNATURE
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-2.5 text-lg font-bold leading-tight">
                                {item.name}
                              </h3>
                              <p className="mt-1.5 text-sm leading-snug text-black/80">
                                {item.description}
                              </p>
                            </div>
                            <div
                              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[20px] border border-black"
                              style={{ backgroundColor: backdrop }}
                            >
                              <CupVisualizer drinkType={item.drink_type} compact />
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-black pt-4">
                          <span className="font-mono-num text-base font-bold">
                            {formatIdr(item.base_price_idr)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCustomizingItem(item)}
                            className="slush-pill kk-btn-tactile flex h-10 items-center gap-1.5 px-4 text-xs"
                          >
                            <Plus size={14} strokeWidth={2.2} />
                            CUSTOMIZE
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Sticky Slush Order Ticket Card */}
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24">
                <div
                  key={ticketNodKey}
                  className="slush-card-elevated kk-ticket-nod overflow-hidden"
                >
                  <div className="flex items-start justify-between border-b border-black bg-[#ffd731] px-6 py-4">
                    <div>
                      <p className="slush-label text-[11px]">ORDER TICKET</p>
                      <h3 className="mt-0.5 text-lg font-bold">
                        {fulfillmentType === "dine_in"
                          ? `Dine in · Table ${tableNumber || "—"}`
                          : "Take away"}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {cart.length > 0 && (
                        <button
                          type="button"
                          onClick={clearCart}
                          className="slush-pill kk-btn-tactile px-2.5 py-1 text-[10px]"
                          aria-label="Clear cart"
                        >
                          CLEAR
                        </button>
                      )}
                      <span className="slush-label rounded-full border border-black bg-white px-3 py-1 text-[11px]">
                        {user ? user.full_name.split(" ")[0] : guestName || "GUEST"}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-6">
                    {cart.length === 0 ? (
                      <div className="py-8 text-center">
                        <p className="text-sm font-bold">Your cup tray is empty</p>
                        <p className="mt-1 text-xs text-black/75">
                          Select any coffee to customize size, ice, sugar, and milk
                        </p>
                      </div>
                    ) : (
                      <>
                        <ul className="max-h-[40vh] space-y-4 overflow-y-auto pr-1">
                          {cart.map((entry) => (
                            <li key={entry.key} className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold">{entry.item.name}</p>
                                {entry.summary_labels.length > 0 && (
                                  <p className="mt-0.5 text-xs text-black/75">
                                    {entry.summary_labels.join(" · ")}
                                  </p>
                                )}
                                {entry.customizations.note && (
                                  <p className="mt-0.5 text-xs font-bold text-[#fb4903]">
                                    Note: {entry.customizations.note}
                                  </p>
                                )}
                                <div className="mt-2 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQuantity(entry.key, -1)}
                                    className="slush-pill kk-btn-tactile flex h-7 w-7 items-center justify-center"
                                    aria-label={`Decrease ${entry.item.name}`}
                                  >
                                    <Minus size={12} strokeWidth={2} />
                                  </button>
                                  <span className="font-mono-num w-5 text-center text-xs font-bold">
                                    {entry.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQuantity(entry.key, 1)}
                                    className="slush-pill kk-btn-tactile flex h-7 w-7 items-center justify-center"
                                    aria-label={`Increase ${entry.item.name}`}
                                  >
                                    <Plus size={12} strokeWidth={2} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeCartItem(entry.key)}
                                    className="slush-pill kk-btn-tactile ml-1 flex h-7 items-center gap-1 px-2 text-[10px]"
                                    aria-label={`Remove ${entry.item.name}`}
                                  >
                                    <Trash2 size={11} strokeWidth={2} />
                                    Remove
                                  </button>
                                </div>
                              </div>
                              <span className="font-mono-num shrink-0 text-sm font-bold">
                                {formatIdr(entry.unit_price_idr * entry.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="kk-ticket-divider my-5" />

                        <div className="space-y-1.5 text-sm">
                          <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-mono-num font-bold">{formatIdr(subtotalIdr)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>PB1 tax (10%)</span>
                            <span className="font-mono-num font-bold">{formatIdr(taxIdr)}</span>
                          </div>
                          <div className="flex justify-between pt-2 text-base font-bold">
                            <span>Total</span>
                            <span className="font-mono-num">{formatIdr(totalIdr)}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setCheckoutOpen(true)}
                          className="slush-pill-filled kk-btn-tactile mt-5 h-12 w-full text-xs"
                        >
                          PROCEED TO PAYMENT
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* BAND 3: CONCRETE GRAY (#cccccc) SECONDARY SECTION — 3D Ribbon + Voltage Violet QRIS Card */}
      <section
        id="pay-local"
        className="relative overflow-hidden bg-[#cccccc] py-16 lg:py-20"
      >
        <SlushRibbonBand />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-4 flex flex-wrap gap-3">
                <SlushSticker variant="mint" label="ZERO FEE" rotate="-5deg" />
                <SlushSticker variant="lavender" label="INSTANT CONFIRM" rotate="3deg" />
              </div>

              <h2 className="font-lateral text-[56px] text-black sm:text-[96px] xl:text-[128px]">
                PAY LOCAL
              </h2>

              <p className="mt-5 max-w-lg text-lg font-medium text-black">
                Settle your cup instantly with QRIS, GoPay, OVO, DANA, ShopeePay, or BCA Virtual Account — straight from your table or before pickup.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {["QRIS", "GOPAY", "OVO", "DANA", "SHOPEEPAY", "BCA VA"].map((method) => (
                  <span
                    key={method}
                    className="slush-label rounded-full border border-black bg-white px-4 py-2 text-xs"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>

            {/* Slush Signature Split QR Card (#5c4ade Voltage Violet + White QR panel) */}
            <div className="lg:col-span-5">
              <div className="grid grid-cols-1 overflow-hidden rounded-[20px] border border-black bg-[#5c4ade] sm:grid-cols-2">
                <div className="flex items-center justify-center border-b border-black bg-white p-5 sm:border-r sm:border-b-0">
                  <svg
                    viewBox="0 0 11 11"
                    className="h-36 w-36"
                    shapeRendering="crispEdges"
                    role="img"
                    aria-label="Kopi Kita QRIS preview"
                  >
                    <rect width="11" height="11" fill="#ffffff" />
                    {[
                      [0,0],[1,0],[2,0],[4,0],[6,0],[8,0],[9,0],[10,0],
                      [0,1],[2,1],[5,1],[8,1],[10,1],
                      [0,2],[1,2],[2,2],[4,2],[6,2],[8,2],[9,2],[10,2],
                      [3,4],[5,4],[7,4],[9,4],
                      [1,5],[4,5],[5,5],[6,5],[8,5],[10,5],
                      [0,6],[2,6],[6,6],[7,6],[9,6],
                      [0,8],[1,8],[2,8],[4,8],[7,8],[9,8],[10,8],
                      [0,9],[2,9],[5,9],[8,9],[10,9],
                      [0,10],[1,10],[2,10],[4,10],[6,10],[8,10],[10,10],
                    ].map(([x, y], i) => (
                      <rect key={i} x={x} y={y} width="1" height="1" fill="#000000" />
                    ))}
                  </svg>
                </div>
                <div className="flex flex-col items-start justify-center p-6 text-white">
                  <span className="slush-label rounded-full border border-black bg-[#ffd731] px-3 py-1 text-[10px] text-black">
                    BANK INDONESIA QRIS
                  </span>
                  <p className="slush-label mt-4 text-lg">SCAN AT TABLE</p>
                  <p className="mt-2 text-xs leading-relaxed text-white/90">
                    Add your drinks above to generate a live QRIS or Virtual Account session for your order.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Floating Order Bar */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black bg-[#ffd731] p-3 lg:hidden">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="slush-pill-filled kk-btn-tactile flex h-12 w-full items-center justify-between px-5 text-xs"
          >
            <span>
              {totalItemsCount} {totalItemsCount === 1 ? "ITEM" : "ITEMS"} ·{" "}
              {fulfillmentType === "dine_in" ? `TABLE ${tableNumber}` : "TAKE AWAY"}
            </span>
            <span className="font-mono-num">{formatIdr(totalIdr)}</span>
          </button>
        </div>
      )}

      {/* Moving in Arcs — Flying Cup Sticker into Order Pill */}
      {arcFlyers.map((flyer) => (
        <div
          key={flyer.id}
          className="kk-arc-flyer-x"
          style={
            {
              left: `${flyer.startX}px`,
              top: `${flyer.startY}px`,
              "--arc-dx": `${flyer.dx}px`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        >
          <div
            className="kk-arc-flyer-y flex items-center gap-1.5 rounded-full border border-black bg-[#ffd731] px-3 py-1.5 text-xs font-bold text-black"
            style={
              {
                "--arc-dy": `${flyer.dy}px`,
                "--arc-peak-y": `${flyer.peakY}px`,
              } as React.CSSProperties
            }
          >
            <Coffee size={14} strokeWidth={2.2} />
            <span className="font-mono-num">+{flyer.qty}</span>
          </div>
        </div>
      ))}

      {/* Modals */}
      {customizingItem && (
        <DrinkCustomizerModal
          item={customizingItem}
          modifierGroups={modifierGroups}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {authModalOpen && (
        <AuthModal
          guestName={guestName}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={handleAuthenticated}
          onContinueAsGuest={(name, phone) => {
            setGuestName(name);
            setGuestPhone(phone);
          }}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          cart={cart}
          fulfillmentType={fulfillmentType}
          tableNumber={tableNumber}
          pickupSlot={pickupSlot}
          user={user}
          token={token}
          guestName={guestName}
          guestPhone={guestPhone}
          paymentMethods={paymentMethods}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={(key) => {
            const nextCount = cart.filter((e) => e.key !== key).length;
            removeCartItem(key);
            if (nextCount === 0) setCheckoutOpen(false);
          }}
          onClose={() => setCheckoutOpen(false)}
          onOrderCompleted={handleOrderCompleted}
        />
      )}
    </div>
  );
}
