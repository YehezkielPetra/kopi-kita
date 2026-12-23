import React, { useState } from "react";
import { User as UserIcon, X } from "lucide-react";
import { loginUser, registerUser } from "../api";
import type { User } from "../types";

interface AuthModalProps {
  guestName: string;
  onClose: () => void;
  onAuthenticated: (token: string, user: User) => void;
  onContinueAsGuest: (name: string, phone: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  guestName,
  onClose,
  onAuthenticated,
  onContinueAsGuest,
}) => {
  const [mode, setMode] = useState<"guest" | "login" | "register">("login");
  const [fullName, setFullName] = useState(guestName || "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "guest") {
      const cleanName = fullName.trim() || "Guest";
      onContinueAsGuest(cleanName, phone.trim());
      onClose();
      return;
    }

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

  const fillDemoCredentials = () => {
    setMode("login");
    setEmail("raka@kopikita.id");
    setPassword("kopikita123");
    setError(null);
  };

  return (
    <div
      className="kk-pose-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="kk-pose-sheet slush-card-elevated w-full max-w-md overflow-hidden rounded-b-none sm:rounded-[36px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black bg-[#ffd731] px-6 py-4">
          <div className="flex items-center gap-2">
            <UserIcon size={17} strokeWidth={2} />
            <h2 id="auth-modal-title" className="slush-label text-sm">
              ACCOUNT OR GUEST
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="slush-pill kk-btn-tactile flex h-9 w-9 items-center justify-center"
            aria-label="Close account modal"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Mode switch */}
        <div className="bg-white px-6 pt-5">
          <div className="grid grid-cols-3 gap-1 rounded-full border border-black bg-[#e9e9e9] p-1">
            {(
              [
                { id: "login", label: "Sign in" },
                { id: "register", label: "Register" },
                { id: "guest", label: "Guest" },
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
          {mode === "guest" && (
            <>
              <p className="text-sm">
                Order straight away without a password. We only use your name for the barista call-out.
              </p>
              <div>
                <label htmlFor="guest-name" className="slush-label mb-1.5 block text-[11px]">
                  Name on cup
                </label>
                <input
                  id="guest-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nadia"
                  className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                />
              </div>
              <div>
                <label htmlFor="guest-phone" className="slush-label mb-1.5 block text-[11px]">
                  Phone number (optional)
                </label>
                <input
                  id="guest-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
                />
              </div>
            </>
          )}

          {mode === "login" && (
            <>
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
                  Email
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
                    Phone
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
              : mode === "guest"
                ? "CONTINUE AS GUEST"
                : mode === "login"
                  ? "SIGN IN"
                  : "CREATE ACCOUNT"}
          </button>
        </form>
      </div>
    </div>
  );
};
