"use client";

export default function RetryButton() {
  return (
    <button
      className="app-pressable mt-2 rounded-full bg-[#005197] px-6 py-2.5 text-sm font-semibold text-white"
      type="button"
      onClick={() => window.location.reload()}
    >
      다시 시도
    </button>
  );
}
