'use client';

import { MapPin, Satellite, Maximize2, Minimize2 } from 'lucide-react';

type OsmMapBaseType = 'map' | 'satellite';

type MapControlsProps = {
  mapType: OsmMapBaseType;
  onMapTypeChange: (type: OsmMapBaseType) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
};

function controlBtnClass(active: boolean) {
  return `flex h-10 w-10 shrink-0 items-center justify-center transition-colors border-b border-[var(--border)] ${
    active
      ? 'text-white hover:opacity-90'
      : 'bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
  }`;
}

export function MapControls({
  mapType,
  onMapTypeChange,
  isFullscreen,
  onToggleFullscreen,
}: MapControlsProps) {
  return (
    <div className="absolute top-3 right-3 z-[1000] w-10 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-md">
      <button
        type="button"
        className={controlBtnClass(mapType === 'map')}
        style={mapType === 'map' ? { backgroundColor: 'var(--primary)' } : {}}
        title="Map view"
        aria-label="Map view"
        onClick={() => onMapTypeChange('map')}
      >
        <MapPin className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        className={controlBtnClass(mapType === 'satellite')}
        style={mapType === 'satellite' ? { backgroundColor: 'var(--primary)' } : {}}
        title="Satellite view"
        aria-label="Satellite view"
        onClick={() => onMapTypeChange('satellite')}
      >
        <Satellite className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        className={`flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
          isFullscreen
            ? 'text-white hover:opacity-90'
            : 'bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
        }`}
        style={isFullscreen ? { backgroundColor: 'var(--primary)' } : {}}
        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        onClick={onToggleFullscreen}
      >
        {isFullscreen ? (
          <Minimize2 className="h-[18px] w-[18px]" />
        ) : (
          <Maximize2 className="h-[18px] w-[18px]" />
        )}
      </button>
    </div>
  );
}
