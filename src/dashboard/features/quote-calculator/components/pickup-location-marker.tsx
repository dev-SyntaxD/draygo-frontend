export function createPickupLocationMarkerHTML() {
  return `
    <div class="relative flex h-10 w-10 items-center justify-center [filter:drop-shadow(0_2px_8px_rgba(0,0,0,0.35))]">
      <span class="pointer-events-none absolute -top-[15px] -right-[15px] -bottom-[25px] -left-[25px] animate-map-marker-pulse rounded-full bg-[#00113f]"></span>
      <img src="/assets/icons/map_route_start_truck_drayage.svg" alt="Pickup Location" class="relative z-[2] h-10 w-10" />
    </div>
  `;
}
