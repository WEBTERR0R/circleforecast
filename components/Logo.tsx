export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="relative grid size-11 shrink-0 place-items-center">
        <img
          src="/logo.png"
          alt=""
          aria-hidden="true"
          className="size-11 object-contain drop-shadow-[0_0_14px_rgba(247,200,87,0.35)]"
        />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block text-base font-black tracking-normal text-white">CircleForecast</span>
          <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.12em] text-mint">Forecast Coins</span>
        </span>
      )}
    </span>
  );
}
