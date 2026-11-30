export function createDropLocationMarkerHTML() {
  return `
    <div class="relative flex h-10 w-10 items-center justify-center [filter:drop-shadow(0_2px_8px_rgba(0,0,0,0.35))]">
      <span class="pointer-events-none absolute -top-[15px] -right-[15px] -bottom-[25px] -left-[25px] z-0 animate-map-marker-pulse rounded-full bg-[#dc143c]"></span>
      <img src="/assets/icons/map_route_end_warehouse_drayage.svg" alt="Drop Location" class="relative z-[2] h-10 w-10" />
    </div>
  `;
}
