"use client";
import { useFormStatus } from "react-dom";

export function TombolMasuk() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} aria-busy={pending}
      className="w-full rounded-[16px] bg-cta py-3 font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta disabled:opacity-70">
      {pending ? "Memeriksa…" : "Masuk"}
    </button>
  );
}
