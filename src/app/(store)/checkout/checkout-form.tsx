"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Address, PaymentMethod } from "@prisma/client";
import { useCart } from "@/components/cart/cart-provider";
import { placeOrderAction, previewCouponAction, type CouponPreview } from "@/actions/order.actions";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";

type SavedAddress = Omit<Address, "createdAt" | "userId">;

type Props = {
  savedAddresses: SavedAddress[];
  shipping: { flatFee: number; freeThreshold: number | null };
  /** "mercadopago" = pago real en Checkout Pro; "mock" = demostración */
  gateway: "mercadopago" | "mock";
};

const EMPTY_ADDRESS = {
  fullName: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "CO",
};

export function CheckoutForm({ savedAddresses, shipping, gateway }: Props) {
  const router = useRouter();
  const { items, subtotal, clear, ready } = useCart();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const defaultAddr = savedAddresses[0];
  const [addressId, setAddressId] = useState<string>(defaultAddr?.id ?? "new");
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CARD");

  // Cupón: `coupon` es el aplicado (validado por el servidor)
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<Extract<CouponPreview, { ok: true }> | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isCheckingCoupon, startCouponTransition] = useTransition();

  const shippingFee =
    shipping.freeThreshold !== null && subtotal >= shipping.freeThreshold ? 0 : shipping.flatFee;
  const discount = coupon?.discount ?? 0;
  const cartItems = items.map((i) => ({ productId: i.productId, quantity: i.quantity }));

  function applyCoupon() {
    setCouponError(null);
    startCouponTransition(async () => {
      const result = await previewCouponAction({ code: couponInput, items: cartItems });
      if (result.ok) {
        setCoupon(result);
        setCouponInput("");
      } else {
        setCouponError(result.message);
      }
    });
  }

  if (ready && items.length === 0) {
    return <p className="text-slate-600">Tu carrito está vacío.</p>;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const selected = savedAddresses.find((a) => a.id === addressId);
    const shippingAddress = selected
      ? {
          fullName: selected.fullName, phone: selected.phone, line1: selected.line1,
          line2: selected.line2 ?? undefined, city: selected.city, state: selected.state,
          postalCode: selected.postalCode ?? undefined, country: selected.country,
        }
      : address;

    startTransition(async () => {
      const result = await placeOrderAction({
        items: cartItems,
        address: shippingAddress,
        paymentMethod,
        saveAddress: !selected && saveAddress,
        couponCode: coupon?.code,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      clear();
      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl); // Checkout Pro de Mercado Pago
        return;
      }
      router.push(`/checkout/exito?pedido=${result.orderNumber}`);
    });
  }

  const field = (name: keyof typeof EMPTY_ADDRESS, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input
        id={name}
        className="input"
        value={address[name]}
        onChange={(e) => setAddress((a) => ({ ...a, [name]: e.target.value }))}
        {...props}
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-8">
        {/* 1. Dirección */}
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">1. Dirección de envío</h2>
          {savedAddresses.length > 0 && (
            <div className="mb-4 space-y-2">
              {savedAddresses.map((a) => (
                <label key={a.id} className="flex cursor-pointer gap-3 rounded-lg border border-slate-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
                  <input type="radio" name="addr" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="accent-brand-600" />
                  <span className="text-sm">
                    <b>{a.label ?? a.fullName}</b> — {a.line1}, {a.city}, {a.state}
                  </span>
                </label>
              ))}
              <label className="flex cursor-pointer gap-3 rounded-lg border border-slate-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
                <input type="radio" name="addr" checked={addressId === "new"} onChange={() => setAddressId("new")} className="accent-brand-600" />
                <span className="text-sm font-medium">Usar una nueva dirección</span>
              </label>
            </div>
          )}

          {addressId === "new" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {field("fullName", "Nombre completo", { required: true, autoComplete: "name" })}
              {field("phone", "Teléfono", { required: true, type: "tel", autoComplete: "tel" })}
              <div className="sm:col-span-2">{field("line1", "Dirección", { required: true, autoComplete: "address-line1" })}</div>
              <div className="sm:col-span-2">{field("line2", "Apto / Torre / Referencia (opcional)")}</div>
              {field("city", "Ciudad", { required: true })}
              {field("state", "Departamento", { required: true })}
              {field("postalCode", "Código postal (opcional)")}
              <label className="flex items-center gap-2 self-end text-sm">
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-brand-600" />
                Guardar en mi libreta de direcciones
              </label>
            </div>
          )}
        </section>

        {/* 2. Método de pago */}
        <section className="card p-6">
          <h2 className="mb-1 text-lg font-semibold">2. Método de pago</h2>
          {gateway === "mercadopago" ? (
            <div className="flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
              <span className="text-2xl" aria-hidden>🔒</span>
              <p>
                Al confirmar te llevaremos al <b>pago seguro de Mercado Pago</b>, donde puedes pagar con tarjeta de
                crédito (hasta 36 cuotas), tarjeta débito, PSE o tu saldo de Mercado Pago. No almacenamos los datos de tu tarjeta.
              </p>
            </div>
          ) : (
            <p className="mb-4 text-xs text-amber-700">
              Modo demostración: no se realiza ningún cobro real.
            </p>
          )}
          <div className={gateway === "mercadopago" ? "hidden" : "grid gap-3 sm:grid-cols-2"}>
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).filter((m) => m !== "MERCADOPAGO").map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
                <input type="radio" name="payment" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} className="accent-brand-600" />
                <span className="text-sm font-medium">{PAYMENT_METHOD_LABELS[m]}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Resumen */}
      <aside className="card h-fit space-y-3 p-6">
        <h2 className="text-lg font-semibold">Resumen</h2>
        <ul className="space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.productId} className="flex justify-between gap-2">
              <span className="text-slate-600">{i.quantity} × {i.title}</span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {/* Cupón de descuento */}
        <div className="border-t border-slate-100 pt-3">
          {coupon ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
              <span>
                Cupón <b className="font-mono">{coupon.code}</b> aplicado
                {coupon.description && <span className="block text-xs">{coupon.description}</span>}
              </span>
              <button type="button" onClick={() => setCoupon(null)} className="text-xs font-medium underline">
                Quitar
              </button>
            </div>
          ) : (
            <>
              <label htmlFor="coupon" className="label">¿Tienes un cupón?</label>
              <div className="flex gap-2">
                <input
                  id="coupon"
                  className="input font-mono uppercase"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter aplica el cupón en vez de enviar el pedido
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (couponInput.trim()) applyCoupon();
                    }
                  }}
                  placeholder="CÓDIGO"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={!couponInput.trim() || isCheckingCoupon || !ready}
                  className="btn-secondary shrink-0"
                >
                  {isCheckingCoupon ? "…" : "Aplicar"}
                </button>
              </div>
              {couponError && <p className="mt-1 text-xs text-rose-600" role="alert">{couponError}</p>}
            </>
          )}
        </div>

        <div className="space-y-1 border-t border-slate-100 pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-700"><span>Descuento</span><span>−{formatPrice(discount)}</span></div>
          )}
          <div className="flex justify-between"><span>Envío</span><span>{shippingFee === 0 ? "Gratis" : formatPrice(shippingFee)}</span></div>
          <div className="flex justify-between pt-2 text-base font-bold"><span>Total</span><span>{formatPrice(subtotal - discount + shippingFee)}</span></div>
        </div>
        {error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}
        <button type="submit" disabled={isPending || !ready} className="btn-primary w-full">
          {isPending ? "Procesando…" : gateway === "mercadopago" ? "Continuar al pago" : "Confirmar pedido"}
        </button>
      </aside>
    </form>
  );
}
