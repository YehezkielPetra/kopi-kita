import React, { useState } from "react";
import { ArrowRight, Check, Coffee, Mail, MessageCircle, Tag, User as UserIcon, X } from "lucide-react";
import { loginUser, registerUser } from "../api";
import type { User } from "../types";
import { SlushMarquee, SlushRibbonHero, SlushSticker } from "./SlushDecorations";

interface AuthModalProps {
  guestName: string;
  fullPage?: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: User) => void;
  onContinueAsGuest: (name: string, phone: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  guestName,
  fullPage = false,
  onClose,
  onAuthenticated,
  onContinueAsGuest,
}) => {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState(guestName || "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await loginUser(email, password);
        onAuthenticated(res.access_token, res.user);
        onClose();
      } else {
        const res = await registerUser({
          full_name: fullName,
          email,
          phone,
          password,
          email_opt_in: emailOptIn,
          whatsapp_opt_in: whatsappOptIn,
        });
        onAuthenticated(res.access_token, res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickGuest = () => {
    onContinueAsGuest(guestName || "", "");
    onClose();
  };

  const fillDemoCredentials = () => {
    setMode("login");
    setEmail("raka@kopikita.id");
    setPassword("kopikita123");
    setError(null);
  };

  const authCard = (
    <div
      className="kk-pose-sheet slush-card-elevated w-full max-w-md overflow-hidden rounded-b-none sm:rounded-[36px]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-black bg-[#ffd731] px-6 py-4">
        <div className="flex items-center gap-2">
          <UserIcon size={17} strokeWidth={2} />
          <h2 id="auth-modal-title" className="slush-label text-sm">
            {fullPage ? "SIGN IN FOR DISCOUNTS" : "MEMBER OR GUEST"}
          </h2>
        </div>
        {!fullPage && (
          <button
            type="button"
            onClick={onClose}
            className="slush-pill kk-btn-tactile flex h-9 w-9 items-center justify-center"
            aria-label="Close account modal"
          >
            <X size={16} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Mode switch */}
      <div className="bg-white px-6 pt-5">
        <div className="grid grid-cols-2 gap-1 rounded-full border border-black bg-[#e9e9e9] p-1">
          {(
            [
              { id: "login", label: "Sign in" },
              { id: "register", label: "Create account" },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                }}
                className={`kk-btn-tactile rounded-full px-2 py-2 text-xs font-bold uppercase ${
                  active ? "bg-black text-white" : "bg-transparent text-black"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="kk-pose-step space-y-4 bg-white px-6 py-5" key={mode}>
        {mode === "login" && (
          <>
            <p className="text-xs font-medium text-black/80">
              Sign in to collect loyalty points and receive member-only discount drops on Email & WhatsApp.
            </p>
            <div>
              <label htmlFor="login-email" className="slush-label mb-1.5 block text-[11px]">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="raka@kopikita.id"
                className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="slush-label mb-1.5 block text-[11px]">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
              />
            </div>
            <div className="flex items-center justify-between rounded-[20px] border border-black bg-[#dceeff] px-4 py-2.5 text-xs font-medium">
              <span>Demo member: raka@kopikita.id</span>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="slush-pill px-3 py-1 text-[11px]"
              >
                Fill
              </button>
            </div>
          </>
        )}

        {mode === "register" && (
          <>
            <div>
              <label htmlFor="reg-name" className="slush-label mb-1.5 block text-[11px]">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Siti Rahma"
                className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="slush-label mb-1.5 block text-[11px]">
                Email (for vouchers & receipts)
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="siti@example.id"
                className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-phone" className="slush-label mb-1.5 block text-[11px]">
                  WhatsApp number
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-8899-0011"
                  className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                />
              </div>
              <div>
                <label htmlFor="reg-pass" className="slush-label mb-1.5 block text-[11px]">
                  Password
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 chars"
                  className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                />
              </div>
            </div>

            {/* Promo opt-in toggles for future store discounts */}
            <div className="space-y-2 rounded-[20px] border border-black bg-[#e9ccff] p-3.5 text-xs">
              <p className="slush-label text-[10px]">DISCOUNT & PROMO ALERTS</p>
              <label className="flex cursor-pointer items-center gap-2.5 font-medium">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={whatsappOptIn}
                  onClick={() => setWhatsappOptIn((v) => !v)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-black ${
                    whatsappOptIn ? "bg-[#55db9c]" : "bg-white"
                  }`}
                >
                  {whatsappOptIn && <Check size={12} strokeWidth={2.5} />}
                </button>
                <MessageCircle size={14} strokeWidth={2} />
                <span>Send me flash discounts via WhatsApp</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 font-medium">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={emailOptIn}
                  onClick={() => setEmailOptIn((v) => !v)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-black ${
                    emailOptIn ? "bg-[#55db9c]" : "bg-white"
                  }`}
                >
                  {emailOptIn && <Check size={12} strokeWidth={2.5} />}
                </button>
                <Mail size={14} strokeWidth={2} />
                <span>Send me seasonal promos by email</span>
              </label>
            </div>
          </>
        )}

        {error && <p className="text-xs font-bold text-[#fb4903]">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="slush-pill-filled kk-btn-tactile h-12 w-full text-xs disabled:opacity-60"
        >
          {submitting
            ? "PLEASE WAIT"
            : mode === "login"
              ? "SIGN IN & ORDER"
              : "CREATE ACCOUNT & GET PROMOS"}
        </button>

        {/* Zero-friction 1-click Guest option */}
        <div className="border-t border-black pt-4">
          <button
            type="button"
            onClick={handleQuickGuest}
            className="slush-pill kk-btn-tactile flex h-11 w-full items-center justify-center gap-2 text-xs"
          >
            <span>CONTINUE AS GUEST</span>
            <ArrowRight size={14} strokeWidth={2.2} />
          </button>
          <p className="mt-2 text-center text-[11px] font-medium text-black/75">
            No account needed — browse the menu and pay with QRIS right away.
          </p>
        </div>
      </form>
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-screen bg-[#dceeff] text-black">
        <SlushMarquee />
        <div className="relative overflow-hidden py-10 lg:py-16">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <SlushRibbonHero />
          </div>
          <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="mb-5 flex flex-wrap gap-3">
                  <SlushSticker variant="ember" label="MEMBER PROMOS" rotate="-4deg" />
                  <SlushSticker variant="mint" label="WHATSAPP ALERTS" rotate="3deg" />
                  <SlushSticker variant="lavender" label="50 WELCOME PTS" rotate="-2deg" />
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-4 py-1.5 text-xs font-bold">
                  <Coffee size={15} strokeWidth={2} />
                  <span>KOPI KITA · KEMANG</span>
                </div>

                <h1 className="font-lateral mt-4 text-[64px] text-black sm:text-[96px] xl:text-[120px]">
                  KOPI
                  <br />
                  KITA
                </h1>

                <p className="mt-5 max-w-lg text-lg font-medium leading-snug">
                  Sign in with your email &amp; WhatsApp so we can notify you whenever new coffee discounts drop — or jump straight into the menu as a guest.
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-3.5 py-2">
                    <Tag size={14} strokeWidth={2} />
                    Member-only discount drops
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#ffd731] px-3.5 py-2">
                    <MessageCircle size={14} strokeWidth={2} />
                    WhatsApp &amp; Email updates
                  </span>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-6 lg:justify-end">
                {authCard}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="kk-pose-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      {authCard}
    </div>
  );
};
