import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Clock,
  Copy,
  Minus,
  Plus,
  QrCode,
  Receipt,
  ShoppingBag,
  Smartphone,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { confirmPayment, createOrder, formatIdr } from "../api";
import GlideSelect from "./GlideSelect";
import type {
  CartEntry,
  FulfillmentType,
  OrderRecord,
  PaymentMethodCode,
  PaymentMethodInfo,
  User,
} from "../types";

interface CheckoutModalProps {
  cart: CartEntry[];
  fulfillmentType: FulfillmentType;
  tableNumber: string;
  pickupSlot: string;
  user: User | null;
  token: string | null;
  guestName: string;
  guestPhone: string;
  paymentMethods: PaymentMethodInfo[];
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClose: () => void;
  onOrderCompleted: (order: OrderRecord) => void;
}

const PICKUP_SLOT_OPTIONS = [
  { value: "As soon as ready (10 min)", label: "As soon as ready", tag: "~10 min" },
  { value: "In 20 minutes", label: "In 20 minutes", tag: "Queue" },
  { value: "In 30 minutes", label: "In 30 minutes", tag: "Scheduled" },
  { value: "In 45 minutes", label: "In 45 minutes", tag: "Scheduled" },
];

const CUSTOMIZATION_LABELS: Record<string, string> = {
  regular: "Regular",
  large: "Large",
  iced: "Iced",
  hot: "Hot",
  "no-ice": "No ice",
  "less-ice": "Less ice",
  normal: "Normal",
  "extra-ice": "Extra ice",
  "0": "0% unsweetened",
  "25": "25% light",
  "50": "50% half",
  "fresh-milk": "Fresh milk",
  "oat-milk": "Oat milk",
  "almond-milk": "Almond milk",
  "soy-milk": "Soy milk",
  "extra-shot": "+ Extra espresso shot",
  "aren-syrup": "+ Extra gula aren",
  "sea-salt-cream": "+ Sea salt cream",
  "espresso-jelly": "+ Coffee jelly",
};

function formatTicketCustomizations(c: OrderRecord["items"][number]["customizations"]): string[] {
  const isDrink = Boolean(
    c.temperature || c.ice_level || c.sugar_level || c.milk || (c.addons && c.addons.length > 0)
  );
  if (!isDrink) return [];

  const parts: string[] = [];
  if (c.size) parts.push(CUSTOMIZATION_LABELS[c.size] ?? c.size);
  if (c.temperature) parts.push(CUSTOMIZATION_LABELS[c.temperature] ?? c.temperature);
  if (c.ice_level && c.temperature !== "hot") {
    const iceLabel =
      c.ice_level === "normal" ? "Normal ice" : CUSTOMIZATION_LABELS[c.ice_level] ?? c.ice_level;
    parts.push(iceLabel);
  }
  if (c.sugar_level) {
    const sugarLabel =
      c.sugar_level === "normal"
        ? "100% sugar"
        : `${CUSTOMIZATION_LABELS[c.sugar_level] ?? c.sugar_level} sugar`;
    parts.push(sugarLabel);
  }
  if (c.milk && c.milk !== "fresh-milk") {
    parts.push(CUSTOMIZATION_LABELS[c.milk] ?? c.milk);
  }
  if (c.addons && c.addons.length > 0) {
    for (const addon of c.addons) {
      parts.push(CUSTOMIZATION_LABELS[addon] ?? `+ ${addon}`);
    }
  }
  return parts;
}

function buildDeterministicQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (row: number, col: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[row + r][col + c] = border || inner;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 3 !== 0;
    }
  }
  return grid;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  cart,
  fulfillmentType,
  tableNumber,
  pickupSlot,
  user,
  token,
  guestName,
  guestPhone,
  paymentMethods,
  onUpdateQuantity,
  onRemoveItem,
  onClose,
  onOrderCompleted,
}) => {
  const [step, setStep] = useState<"review" | "creating" | "pay" | "confirmed">("review");
  const [customerName, setCustomerName] = useState(user?.full_name || guestName || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || guestPhone || "");
  const [localTable, setLocalTable] = useState(tableNumber || "04");
  const [localPickup, setLocalPickup] = useState(pickupSlot || "As soon as ready (10 min)");
  const [notes, setNotes] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodCode>("qris");
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.unit_price_idr * item.quantity, 0),
    [cart]
  );
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;
  const totalQty = useMemo(() => cart.reduce((a, b) => a + b.quantity, 0), [cart]);

  useEffect(() => {
    if (step !== "pay") return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError("Enter your name for the barista ticket");
      return;
    }
    if (fulfillmentType === "dine_in" && !localTable.trim()) {
      setError("Enter your table number for dine-in service");
      return;
    }

    setStep("creating");
    try {
      const created = await createOrder(
        {
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          is_guest: !user,
          fulfillment_type: fulfillmentType,
          table_number: fulfillmentType === "dine_in" ? localTable.trim() : null,
          pickup_slot: fulfillmentType === "take_away" ? localPickup : null,
          notes: notes.trim(),
          payment_method: selectedMethod,
          items: cart.map((entry) => ({
            menu_item_id: entry.item.id,
            quantity: entry.quantity,
            customizations: entry.customizations,
          })),
        },
        token
      );
      setOrder(created);
      setSecondsLeft(15 * 60);
      setStep("pay");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create order");
      setStep("review");
    }
  };

  const handleConfirmPayment = async () => {
    if (!order?.payment) return;
    setConfirming(true);
    setError(null);
    try {
      const settled = await confirmPayment(order.payment.id);
      setOrder(settled);
      setStep("confirmed");
      onOrderCompleted(settled);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment confirmation failed");
    } finally {
      setConfirming(false);
    }
  };

  const copyText = (value: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).catch(() => {});
    } else {
      try {
        const el = document.createElement("textarea");
        el.value = value;
        el.setAttribute("readonly", "");
        el.style.position = "absolute";
        el.style.left = "-9999px";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      } catch {
        // ignore
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const qrMatrix = useMemo(() => {
    if (!order?.payment?.payment_payload?.qr_string) return null;
    return buildDeterministicQrMatrix(order.payment.payment_payload.qr_string);
  }, [order]);

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  const renderMethodIcon = (code: PaymentMethodCode) => {
    if (code === "qris") return <QrCode size={16} strokeWidth={2} />;
    if (code === "bca_va") return <Building2 size={16} strokeWidth={2} />;
    return <Smartphone size={16} strokeWidth={2} />;
  };

  return (
    <div
      className="kk-pose-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={onClose}
    >
      <div
        className="kk-pose-sheet slush-card-elevated flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-b-none sm:rounded-[36px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b border-black px-6 py-4"
          style={{
            backgroundColor:
              step === "confirmed" ? "#55db9c" : step === "pay" ? "#5c4ade" : "#dceeff",
            color: step === "pay" ? "#ffffff" : "#000000",
          }}
        >
          <div>
            <p className="slush-label text-[11px]">
              {step === "review" && "STEP 1 OF 2 · DETAILS & PAYMENT"}
              {step === "creating" && "PREPARING PAYMENT SESSION"}
              {step === "pay" && "STEP 2 OF 2 · COMPLETE PAYMENT"}
              {step === "confirmed" && "ORDER SENT TO ESPRESSO BAR"}
            </p>
            <h2 id="checkout-title" className="mt-0.5 text-xl font-bold">
              {step === "confirmed" ? "Barista ticket" : "Checkout"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="slush-pill kk-btn-tactile flex h-9 w-9 items-center justify-center"
            aria-label="Close checkout"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-white px-6 py-5">
          {step === "review" && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="kk-pose-step space-y-5">
              {/* Order items with quantity & remove controls */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between">
                  <h3 className="slush-label text-xs">Your order</h3>
                  <span className="text-xs font-bold">
                    {totalQty} {totalQty === 1 ? "item" : "items"}
                  </span>
                </div>
                <div className="slush-card divide-y divide-black bg-white">
                  {cart.map((entry) => (
                    <div key={entry.key} className="flex items-start justify-between gap-3 p-3.5">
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
                            onClick={() => {
                              if (entry.quantity <= 1) onRemoveItem(entry.key);
                              else onUpdateQuantity(entry.key, -1);
                            }}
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
                            onClick={() => onUpdateQuantity(entry.key, 1)}
                            className="slush-pill kk-btn-tactile flex h-7 w-7 items-center justify-center"
                            aria-label={`Increase ${entry.item.name}`}
                          >
                            <Plus size={12} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(entry.key)}
                            className="slush-pill kk-btn-tactile ml-1 flex h-7 items-center gap-1 px-2.5 text-[10px]"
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
                    </div>
                  ))}
                </div>
              </div>

              {/* Fulfillment bar */}
              <div className="slush-card flex items-center justify-between bg-[#e9ccff] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-black bg-white">
                    {fulfillmentType === "dine_in" ? (
                      <UtensilsCrossed size={16} strokeWidth={2} />
                    ) : (
                      <ShoppingBag size={16} strokeWidth={2} />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold">
                      {fulfillmentType === "dine_in" ? "Dine in" : "Take away"}
                    </p>
                    <p className="text-xs">
                      {fulfillmentType === "dine_in"
                        ? "Served directly to your table"
                        : "Ready at the Kemang pickup counter"}
                    </p>
                  </div>
                </div>
                {fulfillmentType === "dine_in" ? (
                  <div className="flex items-center gap-2">
                    <label htmlFor="table-input" className="slush-label text-[11px]">
                      Table
                    </label>
                    <input
                      id="table-input"
                      type="text"
                      value={localTable}
                      onChange={(e) => setLocalTable(e.target.value)}
                      className="font-mono-num w-16 rounded-full border border-black bg-[#ffd731] px-2.5 py-1.5 text-center text-sm font-bold"
                    />
                  </div>
                ) : (
                  <GlideSelect
                    options={PICKUP_SLOT_OPTIONS}
                    value={localPickup}
                    onChange={(val) => setLocalPickup(val)}
                    ariaLabel="Pickup time"
                    showTags
                    surfaceColor="#ffffff"
                    highlightColor="#ffd731"
                    textColor="#000000"
                    accentColor="#000000"
                    size="sm"
                    radius={16}
                    menuWidth={236}
                    placement="bottom"
                    align="right"
                    popDuration={180}
                    glideDuration={220}
                    rememberPosition
                    className="glide-select--slush"
                  />
                )}
              </div>

              {/* Customer info */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="co-name" className="slush-label mb-1.5 block text-[11px]">
                    {user ? "Member name" : "Guest name"}
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Name for barista"
                    className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="co-phone" className="slush-label mb-1.5 block text-[11px]">
                    WhatsApp / phone
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Indonesian payment methods */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between">
                  <h3 className="slush-label text-xs">Local payment method</h3>
                  <span className="text-xs font-bold">IDR · Zero fee</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {paymentMethods.map((pm) => {
                    const active = selectedMethod === pm.code;
                    return (
                      <button
                        key={pm.code}
                        type="button"
                        onClick={() => setSelectedMethod(pm.code)}
                        className={`kk-btn-tactile flex items-start gap-3 rounded-[20px] border border-black p-3 text-left ${
                          active ? "bg-[#ffd731]" : "bg-white"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black ${
                            active ? "bg-black text-white" : "bg-[#dceeff] text-black"
                          }`}
                        >
                          {renderMethodIcon(pm.code)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold">{pm.name}</span>
                            <span className="text-[11px] font-bold">{pm.eta_label}</span>
                          </span>
                          <span className="mt-0.5 block text-xs">{pm.category}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order note */}
              <div>
                <label htmlFor="co-note" className="slush-label mb-1.5 block text-[11px]">
                  Order note (optional)
                </label>
                <input
                  id="co-note"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Paper bag, wooden stirrer, or allergen note"
                  className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                />
              </div>

              {/* Totals */}
              <div className="slush-card space-y-2 bg-[#e9e9e9] p-4 text-sm">
                <div className="flex justify-between">
                  <span>
                    Subtotal ({totalQty} {totalQty === 1 ? "item" : "items"})
                  </span>
                  <span className="font-mono-num font-bold">{formatIdr(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>PB1 restaurant tax (10%)</span>
                  <span className="font-mono-num font-bold">{formatIdr(tax)}</span>
                </div>
                <div className="flex justify-between border-t border-black pt-2 text-base font-bold">
                  <span>Total</span>
                  <span className="font-mono-num">{formatIdr(total)}</span>
                </div>
              </div>

              {error && <p className="text-xs font-bold text-[#fb4903]">{error}</p>}
            </form>
          )}

          {/* Skeleton Shimmer */}
          {step === "creating" && (
            <div className="space-y-5 py-4" aria-busy="true">
              <div className="flex flex-col items-center gap-3">
                <div className="kk-skeleton h-5 w-40 rounded-full" />
                <div className="kk-skeleton h-52 w-52 rounded-[20px] border border-black" />
                <div className="kk-skeleton h-4 w-56 rounded-full" />
              </div>
              <div className="kk-skeleton h-12 w-full rounded-full" />
            </div>
          )}

          {/* Step 2: Live Indonesian Payment Sheet */}
          {step === "pay" && order?.payment && (
            <div className="kk-pose-step space-y-5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="font-mono-num">{order.payment.provider_ref}</span>
                <span className="flex items-center gap-1.5 rounded-full border border-black bg-[#ffd731] px-3 py-1 font-mono-num">
                  <Clock size={13} strokeWidth={2} />
                  Expires in {formattedTimer}
                </span>
              </div>

              {order.payment.method === "qris" && qrMatrix && (
                <div className="overflow-hidden rounded-[20px] border border-black bg-[#5c4ade] p-6 text-center text-white">
                  <div className="mb-3 flex w-full items-center justify-between text-xs font-bold">
                    <span>QRIS · BANK INDONESIA</span>
                    <span className="font-mono-num">{order.payment.payment_payload.nmid}</span>
                  </div>
                  <p className="slush-label text-sm">{order.payment.payment_payload.merchant_name}</p>
                  <div className="mx-auto my-4 inline-block rounded-[20px] border border-black bg-white p-3.5">
                    <svg
                      viewBox="0 0 21 21"
                      className="h-44 w-44"
                      shapeRendering="crispEdges"
                      role="img"
                      aria-label="QRIS payment code"
                    >
                      <rect width="21" height="21" fill="#ffffff" />
                      {qrMatrix.map((row, r) =>
                        row.map(
                          (cell, c) =>
                            cell && (
                              <rect
                                key={`${r}-${c}`}
                                x={c}
                                y={r}
                                width="1"
                                height="1"
                                fill="#000000"
                              />
                            )
                        )
                      )}
                    </svg>
                  </div>
                  <p className="font-mono-num text-2xl font-bold">
                    {formatIdr(order.payment.amount_idr)}
                  </p>
                  <p className="mx-auto mt-2 max-w-xs text-xs text-white/90">
                    {order.payment.payment_payload.instruction}
                  </p>
                </div>
              )}

              {order.payment.method === "bca_va" && (
                <div className="slush-card space-y-4 bg-[#dceeff] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">
                      {order.payment.payment_payload.bank_name}
                    </span>
                    <span className="slush-label rounded-full border border-black bg-white px-2.5 py-0.5 text-[10px]">
                      Virtual Account
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-[20px] border border-black bg-white px-4 py-3">
                    <span className="font-mono-num text-lg font-bold tracking-wider">
                      {order.payment.payment_payload.va_number}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(order.payment?.payment_payload.va_number ?? "")}
                      className="slush-pill kk-btn-tactile flex items-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Amount due</span>
                    <span className="font-mono-num font-bold">
                      {formatIdr(order.payment.amount_idr)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    {order.payment.payment_payload.instruction}
                  </p>
                </div>
              )}

              {order.payment.method !== "qris" && order.payment.method !== "bca_va" && (
                <div className="slush-card space-y-4 bg-[#e9ccff] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">
                      {order.payment.payment_payload.wallet_name}
                    </span>
                    <span className="font-mono-num text-xs font-bold">
                      {order.payment.payment_payload.phone_target}
                    </span>
                  </div>
                  <p className="font-mono-num text-2xl font-bold">
                    {formatIdr(order.payment.amount_idr)}
                  </p>
                  <p className="text-xs leading-relaxed">
                    {order.payment.payment_payload.instruction}
                  </p>
                </div>
              )}

              {error && <p className="text-xs font-bold text-[#fb4903]">{error}</p>}
            </div>
          )}

          {/* Step 3: Confirmed Barista Ticket Stub */}
          {step === "confirmed" && order && (
            <div className="kk-pose-step kk-ticket-nod">
              <div className="slush-card bg-[#dceeff] p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="slush-label text-[11px]">QUEUE TICKET</p>
                    <p className="font-mono-num mt-1 text-4xl font-bold">
                      #{String(order.queue_number).padStart(3, "0")}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="slush-label inline-flex items-center gap-1.5 rounded-full border border-black bg-[#55db9c] px-3 py-1 text-xs">
                      <Check size={13} strokeWidth={2.5} />
                      Paid
                    </span>
                    <p className="font-mono-num mt-1.5 text-xs font-bold">{order.order_code}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full border border-black bg-white px-3 py-1">
                    {order.fulfillment_type === "dine_in"
                      ? `Dine in · Table ${order.table_number}`
                      : `Take away · ${order.pickup_slot}`}
                  </span>
                  <span className="rounded-full border border-black bg-[#ffd731] px-3 py-1">
                    {order.customer_name} ({order.is_guest ? "Guest" : "Member"})
                  </span>
                </div>

                <div className="kk-ticket-divider my-5" />

                <ul className="space-y-3 text-sm">
                  {order.items.map((item) => {
                    const formattedParts = formatTicketCustomizations(item.customizations);
                    return (
                      <li key={item.id} className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-bold">
                            {item.quantity}x {item.item_name}
                          </p>
                          {formattedParts.length > 0 && (
                            <p className="mt-0.5 text-xs">{formattedParts.join(" · ")}</p>
                          )}
                          {item.customizations.note && (
                            <p className="mt-0.5 text-xs font-bold text-[#fb4903]">
                              Note: {item.customizations.note}
                            </p>
                          )}
                        </div>
                        <span className="font-mono-num shrink-0 font-bold">
                          {formatIdr(item.line_total_idr)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="kk-ticket-divider my-5" />

                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="flex items-center gap-2">
                    <Receipt size={15} strokeWidth={2} />
                    Total paid (
                    {paymentMethods.find((m) => m.code === order.payment?.method)?.name ??
                      order.payment?.method.toUpperCase()}
                    )
                  </span>
                  <span className="font-mono-num">{formatIdr(order.total_idr)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-black bg-white px-6 py-4">
          {step === "review" && (
            <button
              type="submit"
              form="checkout-form"
              className="slush-pill-filled kk-btn-tactile flex h-12 w-full items-center justify-between px-6 text-xs"
            >
              <span>PAY WITH {paymentMethods.find((m) => m.code === selectedMethod)?.name}</span>
              <span className="font-mono-num">{formatIdr(total)}</span>
            </button>
          )}

          {step === "pay" && (
            <button
              type="button"
              disabled={confirming}
              onClick={handleConfirmPayment}
              className="slush-pill-filled kk-btn-tactile flex h-12 w-full items-center justify-center px-6 text-xs disabled:opacity-60"
            >
              {confirming ? "VERIFYING PAYMENT" : "I HAVE COMPLETED PAYMENT"}
            </button>
          )}

          {step === "confirmed" && (
            <button
              type="button"
              onClick={onClose}
              className="slush-pill-filled kk-btn-tactile h-12 w-full text-xs"
            >
              DONE
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
