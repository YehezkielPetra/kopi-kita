import React, { useMemo, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { formatIdr } from "../api";
import type { Customizations, MenuItem, ModifierGroup } from "../types";
import { CupVisualizer } from "./CupVisualizer";

interface DrinkCustomizerModalProps {
  item: MenuItem;
  modifierGroups: ModifierGroup[];
  onClose: () => void;
  onAddToCart: (
    item: MenuItem,
    quantity: number,
    customizations: Customizations,
    unitPriceIdr: number,
    summaryLabels: string[]
  ) => void;
}

export const DrinkCustomizerModal: React.FC<DrinkCustomizerModalProps> = ({
  item,
  modifierGroups,
  onClose,
  onAddToCart,
}) => {
  const isPastry = item.drink_type === "pastry";

  const [size, setSize] = useState("regular");
  const [temperature, setTemperature] = useState<string | null>(
    isPastry ? null : item.supports_temp ? "iced" : "iced"
  );
  const [iceLevel, setIceLevel] = useState<string | null>(
    isPastry || !item.supports_ice ? null : "normal"
  );
  const [sugarLevel, setSugarLevel] = useState<string | null>(
    isPastry || !item.supports_sugar ? null : "normal"
  );
  const [milk, setMilk] = useState<string | null>(
    isPastry || !item.supports_milk ? null : "fresh-milk"
  );
  const [addons, setAddons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [squashKey, setSquashKey] = useState(1);

  const groupsBySlug = useMemo(() => {
    const map: Record<string, ModifierGroup> = {};
    for (const g of modifierGroups) {
      map[g.slug] = g;
    }
    return map;
  }, [modifierGroups]);

  const bumpSquash = () => setSquashKey((k) => k + 1);

  const toggleAddon = (slug: string) => {
    setAddons((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
    bumpSquash();
  };

  const { unitPrice, summaryLabels } = useMemo(() => {
    let price = item.base_price_idr;
    const labels: string[] = [];

    if (!isPastry) {
      const sizeOpt = groupsBySlug.size?.options.find((o) => o.slug === size);
      if (sizeOpt) {
        price += sizeOpt.price_delta_idr;
        labels.push(size === "large" ? "Large" : "Regular");
      }

      if (item.supports_temp && temperature) {
        labels.push(temperature === "hot" ? "Hot" : "Iced");
      }

      if (item.supports_ice && temperature !== "hot" && iceLevel) {
        const iceOpt = groupsBySlug.ice_level?.options.find((o) => o.slug === iceLevel);
        if (iceOpt) labels.push(iceOpt.label);
      }

      if (item.supports_sugar && sugarLevel) {
        const sugarOpt = groupsBySlug.sugar_level?.options.find((o) => o.slug === sugarLevel);
        if (sugarOpt) labels.push(`Sugar ${sugarOpt.label}`);
      }

      if (item.supports_milk && milk) {
        const milkOpt = groupsBySlug.milk?.options.find((o) => o.slug === milk);
        if (milkOpt) {
          price += milkOpt.price_delta_idr;
          if (milk !== "fresh-milk") labels.push(milkOpt.label);
        }
      }

      for (const slug of addons) {
        const opt = groupsBySlug.addons?.options.find((o) => o.slug === slug);
        if (opt) {
          price += opt.price_delta_idr;
          labels.push(`+ ${opt.label}`);
        }
      }
    }

    return { unitPrice: price, summaryLabels: labels };
  }, [
    item,
    isPastry,
    groupsBySlug,
    size,
    temperature,
    iceLevel,
    sugarLevel,
    milk,
    addons,
  ]);

  const handleConfirm = () => {
    const customizations: Customizations = {
      size: isPastry ? "regular" : size,
      temperature: isPastry ? null : temperature,
      ice_level: isPastry || temperature === "hot" || !item.supports_ice ? null : iceLevel,
      sugar_level: isPastry || !item.supports_sugar ? null : sugarLevel,
      milk: isPastry || !item.supports_milk ? null : milk,
      addons: isPastry ? [] : addons,
      note: note.trim(),
    };
    onAddToCart(item, quantity, customizations, unitPrice, summaryLabels);
  };

  return (
    <div
      className="kk-pose-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
      onClick={onClose}
    >
      <div
        className="kk-pose-sheet slush-card-elevated flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-b-none sm:rounded-[36px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-black bg-[#dceeff] px-6 py-5">
          <div>
            <p className="slush-label text-[11px]">
              {item.origin || item.category_name}
            </p>
            <h2 id="customizer-title" className="mt-1 text-2xl font-bold tracking-tight">
              {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="slush-pill kk-btn-tactile flex h-10 w-10 items-center justify-center"
            aria-label="Close customizer"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto bg-white px-6 py-5">
          <div className="mb-6 flex flex-col items-center gap-5 rounded-[24px] border border-black bg-[#e9ccff] p-4 sm:flex-row">
            <div className="shrink-0">
              <CupVisualizer
                drinkType={item.drink_type}
                size={size}
                temperature={temperature}
                iceLevel={iceLevel}
                sugarLevel={sugarLevel}
                milk={milk}
                hasSeaSaltCream={addons.includes("sea-salt-cream")}
                hasExtraShot={addons.includes("extra-shot")}
                squashKey={squashKey}
              />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-medium leading-relaxed">{item.description}</p>
              {item.roast_note && (
                <p className="mt-2 text-xs font-bold">
                  Notes: <span className="font-medium">{item.roast_note}</span>
                </p>
              )}
              <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                {summaryLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="rounded-full border border-black bg-white px-2.5 py-0.5 text-[11px] font-bold"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {!isPastry && (
            <div className="space-y-6">
              {/* Size */}
              {groupsBySlug.size && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.size.name}</h3>
                    <span className="text-xs font-bold">Required</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {groupsBySlug.size.options.map((opt) => {
                      const active = size === opt.slug;
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => {
                            setSize(opt.slug);
                            bumpSquash();
                          }}
                          className={`kk-btn-tactile flex items-center justify-between rounded-full border border-black px-4 py-2.5 text-left text-sm font-bold ${
                            active ? "bg-[#ffd731] text-black" : "bg-white text-black"
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="font-mono-num text-xs">
                            {opt.price_delta_idr > 0 ? `+${formatIdr(opt.price_delta_idr)}` : "Incl."}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Temperature */}
              {item.supports_temp && groupsBySlug.temperature && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.temperature.name}</h3>
                    <span className="text-xs font-bold">Required</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {groupsBySlug.temperature.options.map((opt) => {
                      const active = temperature === opt.slug;
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => {
                            setTemperature(opt.slug);
                            bumpSquash();
                          }}
                          className={`kk-btn-tactile flex items-center justify-between rounded-full border border-black px-4 py-2.5 text-sm font-bold ${
                            active ? "bg-black text-white" : "bg-white text-black"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={15} strokeWidth={2.5} />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Ice level */}
              {item.supports_ice && temperature !== "hot" && groupsBySlug.ice_level && (
                <section className="kk-pose-step">
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.ice_level.name}</h3>
                    <span className="text-xs font-medium">Select one</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {groupsBySlug.ice_level.options.map((opt) => {
                      const active = iceLevel === opt.slug;
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => setIceLevel(opt.slug)}
                          className={`kk-btn-tactile rounded-full border border-black px-3 py-2 text-center text-xs font-bold ${
                            active ? "bg-[#55db9c] text-black" : "bg-white text-black"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Sugar level */}
              {item.supports_sugar && groupsBySlug.sugar_level && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.sugar_level.name}</h3>
                    <span className="text-xs font-medium">Select one</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {groupsBySlug.sugar_level.options.map((opt) => {
                      const active = sugarLevel === opt.slug;
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => setSugarLevel(opt.slug)}
                          className={`kk-btn-tactile rounded-full border border-black px-3 py-2 text-center text-xs font-bold ${
                            active ? "bg-[#ffd731] text-black" : "bg-white text-black"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Milk choice */}
              {item.supports_milk && groupsBySlug.milk && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.milk.name}</h3>
                    <span className="text-xs font-medium">Optional swap</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {groupsBySlug.milk.options.map((opt) => {
                      const active = milk === opt.slug;
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => setMilk(opt.slug)}
                          className={`kk-btn-tactile flex items-center justify-between rounded-full border border-black px-4 py-2 text-left text-xs font-bold ${
                            active ? "bg-[#e9ccff] text-black" : "bg-white text-black"
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="font-mono-num">
                            {opt.price_delta_idr > 0 ? `+${formatIdr(opt.price_delta_idr)}` : "Incl."}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Add-ons */}
              {groupsBySlug.addons && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="slush-label text-xs">{groupsBySlug.addons.name}</h3>
                    <span className="text-xs font-medium">Optional</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {groupsBySlug.addons.options.map((opt) => {
                      const active = addons.includes(opt.slug);
                      return (
                        <button
                          key={opt.slug}
                          type="button"
                          onClick={() => toggleAddon(opt.slug)}
                          className={`kk-btn-tactile flex items-center justify-between rounded-full border border-black px-4 py-2 text-left text-xs font-bold ${
                            active ? "bg-[#dceeff] text-black" : "bg-white text-black"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border border-black ${
                                active ? "bg-black text-white" : "bg-white"
                              }`}
                            >
                              {active && <Check size={11} strokeWidth={2.5} />}
                            </span>
                            <span>{opt.label}</span>
                          </span>
                          <span className="font-mono-num">+{formatIdr(opt.price_delta_idr)}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Barista / Kitchen note */}
          <section className="mt-6">
            <label htmlFor="drink-note" className="slush-label mb-2 block text-xs">
              {isPastry ? "Kitchen note" : "Barista note"}
            </label>
            <input
              id="drink-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isPastry
                  ? "Warm it up, slice in half, or separate bag"
                  : "Separate ice, extra warm, or cup name"
              }
              maxLength={120}
              className="w-full rounded-full border border-black bg-white px-4 py-2.5 text-sm font-medium"
            />
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-black bg-white px-6 py-4">
          <div className="flex items-center rounded-full border border-black bg-[#e9e9e9] p-0.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="kk-btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black"
              aria-label="Decrease quantity"
            >
              <Minus size={15} strokeWidth={2} />
            </button>
            <span className="font-mono-num w-9 text-center text-sm font-bold">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="kk-btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black"
              aria-label="Increase quantity"
            >
              <Plus size={15} strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="slush-pill-filled kk-btn-tactile flex h-12 flex-1 items-center justify-between px-6 text-xs"
          >
            <span>ADD TO ORDER</span>
            <span className="font-mono-num">{formatIdr(unitPrice * quantity)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
