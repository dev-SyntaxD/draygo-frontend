'use client';

import {
  useCallback,
  useMemo,
  useLayoutEffect,
  useEffect,
  useRef,
  useReducer,
} from 'react';
import { Label } from '@/dashboard/components/ui/label';
import { SearchableSelect } from '@/dashboard/components/ui/searchable-select';
import { AddressAutocomplete } from '@/dashboard/components/common/address-autocomplete';
import { useTerminalsQuery } from '@/dashboard/features/terminal/api/terminal.queries';
import { useContainerTypesQuery } from '@/dashboard/features/container-type/api/container-type.queries';
import { WEIGHT_OPTIONS } from '../constants/weight.constants';
import { PAGINATION_DEFAULTS } from '@/dashboard/constants/pagination.constants';
import type {
  AccessorialCharge,
  ShipmentType,
  TripType,
  FuelSurchargeMode,
} from '../types/quote-calculator.types';
import type { ContainerType } from '@/dashboard/features/container-type/types/container-type.types';

interface QuoteCalculatorFormProps {
  shipmentType: ShipmentType;
  terminalType: string;
  containerType: string;
  weight: string;
  terminal: string;
  /** Name of the selected terminal, shown when it isn't in the loaded options (prefilled). */
  terminalLabel?: string;
  address: string;
  tripType: TripType;
  fuelSurchargeMode: FuelSurchargeMode;
  selectedCharges: AccessorialCharge[];
  accessorialOptions: AccessorialCharge[];
  terminalTypes: Array<{ id: string; name: string }>;
  isCalculating?: boolean;
  onShipmentTypeChange: (type: ShipmentType) => void;
  onTerminalTypeChange: (value: string) => void;
  onContainerTypeChange: (value: string) => void;
  onWeightChange: (value: string) => void;
  onTerminalChange: (value: string) => void;
  onTerminalNameChange?: (name: string) => void;
  onTerminalLocationSelect?: (locationData: {
    latitude: string | null;
    longitude: string | null;
  }) => void;
  onAddressChange: (value: string) => void;
  onAddressLocationSelect?: (locationData: {
    latitude: number;
    longitude: number;
    country?: string;
    state?: string;
  }) => void;
  onTripTypeChange: (type: TripType) => void;
  onFuelSurchargeChange: (mode: FuelSurchargeMode) => void;
  onAccessorialToggle: (charge: AccessorialCharge) => void;
  onGetQuote?: () => void;
}

export function QuoteCalculatorForm({
  shipmentType,
  terminalType,
  containerType,
  weight,
  terminal,
  terminalLabel,
  address,
  tripType,
  fuelSurchargeMode,
  selectedCharges,
  accessorialOptions,
  terminalTypes,
  isCalculating = false,
  onShipmentTypeChange,
  onTerminalTypeChange,
  onContainerTypeChange,
  onWeightChange,
  onTerminalChange,
  onTerminalNameChange,
  onTerminalLocationSelect,
  onAddressChange,
  onAddressLocationSelect,
  onTripTypeChange,
  onFuelSurchargeChange,
  onAccessorialToggle,
  onGetQuote,
}: QuoteCalculatorFormProps) {
  interface TerminalState {
    searchTerm: string;
    allTerminals: Array<{
      id: string;
      name: string;
      code: string;
      state?: string | null;
      latitude?: string | null;
      longitude?: string | null;
    }>;
    cursor: string | null;
  }

  type TerminalAction =
    | { type: 'SET_SEARCH'; payload: string }
    | { type: 'SET_TERMINALS'; payload: TerminalState['allTerminals'] }
    | { type: 'SET_CURSOR'; payload: string | null }
    | { type: 'APPEND_TERMINALS'; payload: TerminalState['allTerminals'] }
    | { type: 'RESET' };

  const terminalReducer = (
    state: TerminalState,
    action: TerminalAction,
  ): TerminalState => {
    switch (action.type) {
      case 'SET_SEARCH':
        return { ...state, searchTerm: action.payload, cursor: null };
      case 'SET_TERMINALS':
        return { ...state, allTerminals: action.payload };
      case 'SET_CURSOR':
        return { ...state, cursor: action.payload };
      case 'APPEND_TERMINALS':
        return { ...state, allTerminals: [...state.allTerminals, ...action.payload] };
      case 'RESET':
        return { searchTerm: '', allTerminals: [], cursor: null };
      default:
        return state;
    }
  };

  // Fetch container types
  const { data: containerTypesData } = useContainerTypesQuery({ limit: 100 });

  const containerTypeOptions = useMemo(() => {
    const types = containerTypesData?.data?.data;
    if (!types) return [];
    return types.map((type: ContainerType) => ({
      value: type.id,
      label: type.name,
    }));
  }, [containerTypesData?.data?.data]);

  const [terminalState, dispatchTerminal] = useReducer(terminalReducer, {
    searchTerm: '',
    allTerminals: [],
    cursor: null,
  });
  const nextCursorRef = useRef<string | null>(null);
  const processedDataRef = useRef<string | null>(null);

  const { data: terminalsData, isLoading: isLoadingTerminals } = useTerminalsQuery({
    limit: PAGINATION_DEFAULTS.SMALL_LIMIT,
    cursor: terminalState.searchTerm ? undefined : terminalState.cursor,
    search: terminalState.searchTerm || undefined,
    ...(terminalType && { terminalTypeId: Number(terminalType) }),
    enabled: !!terminalType,
  });

  useLayoutEffect(() => {
    const terminalsDataArray = terminalsData?.data?.data as
      | Array<{
          id: string;
          name: string;
          code: string;
          location?: { state?: string; latitude?: string; longitude?: string };
        }>
      | undefined;
    if (!terminalsDataArray || terminalsDataArray.length === 0) return;

    const dataKey = JSON.stringify({
      ids: terminalsDataArray.map((t) => t.id),
      search: terminalState.searchTerm,
    });

    if (processedDataRef.current === dataKey) return;
    processedDataRef.current = dataKey;

    const terminals: TerminalState['allTerminals'] = terminalsDataArray.map((t) => ({
      id: t.id,
      name: t.name,
      code: t.code,
      state: t.location?.state,
      latitude: t.location?.latitude,
      longitude: t.location?.longitude,
    }));

    if (terminalsData?.data?.nextCursor) {
      nextCursorRef.current = terminalsData.data.nextCursor as string;
    }

    if (terminalState.searchTerm) {
      dispatchTerminal({ type: 'SET_TERMINALS', payload: terminals });
    } else {
      const existingIds = new Set(terminalState.allTerminals.map((t) => t.id));
      const newTerminals = terminals.filter((t) => !existingIds.has(t.id));

      if (newTerminals.length > 0) {
        if (terminalState.cursor) {
          dispatchTerminal({ type: 'APPEND_TERMINALS', payload: newTerminals });
        } else {
          dispatchTerminal({ type: 'SET_TERMINALS', payload: terminals });
        }
      }
    }
  }, [
    terminalsData?.data?.data,
    terminalsData?.data?.nextCursor,
    terminalState.searchTerm,
    terminalState.cursor,
    terminalState.allTerminals,
  ]);

  const handleTerminalLoadMore = () => {
    if (nextCursorRef.current) {
      dispatchTerminal({ type: 'SET_CURSOR', payload: nextCursorRef.current });
    }
  };

  const terminalOptions = useMemo(() => {
    const options = terminalState.allTerminals.map((t) => ({
      value: t.id,
      label: `(${t.state || '-'}) ${t.name}`,
    }));
    if (terminal && terminalLabel && !options.some((o) => o.value === terminal)) {
      options.unshift({ value: terminal, label: terminalLabel });
    }
    return options;
  }, [terminalState.allTerminals, terminal, terminalLabel]);

  useEffect(() => {
    if (terminalType) {
      dispatchTerminal({ type: 'RESET' });
      nextCursorRef.current = null;
      processedDataRef.current = null;
    }
  }, [terminalType]);

  const getShipmentLabel = useCallback((type: ShipmentType) => {
    switch (type) {
      case 'street_turn':
        return 'Street turn';
      case 'port_to_port':
        return 'Port→Port';
      default:
        return type.charAt(0).toUpperCase() + type.slice(1);
    }
  }, []);

  const handleTerminalSelect = useCallback(
    (terminalId: string) => {
      onTerminalChange(terminalId);
      const selectedTerminal = terminalState.allTerminals.find(
        (t) => t.id === terminalId,
      );
      if (selectedTerminal) {
        if (onTerminalNameChange) {
          onTerminalNameChange(selectedTerminal.name);
        }
        if (onTerminalLocationSelect) {
          onTerminalLocationSelect({
            latitude: selectedTerminal.latitude || null,
            longitude: selectedTerminal.longitude || null,
          });
        }
      }
    },
    [
      terminalState.allTerminals,
      onTerminalChange,
      onTerminalNameChange,
      onTerminalLocationSelect,
    ],
  );

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[var(--color-primary)] px-5 py-3.5 text-white">
        <h2 className="text-lg font-bold">Build a Quote</h2>
      </div>

      {/* Content */}
      <div className="space-y-4 p-5">
        {/* Shipment Type */}
        <div className="space-y-2">
          <Label className="font-medium text-[var(--foreground)]">Shipment Type</Label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {(
              ['import', 'export', 'empty', 'street_turn', 'port_to_port'] as const
            ).map((type) => (
              <button
                key={type}
                onClick={() => onShipmentTypeChange(type)}
                className={`cursor-pointer rounded-lg px-2 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                  shipmentType === type
                    ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand)] hover:text-white'
                }`}
              >
                {getShipmentLabel(type)}
              </button>
            ))}
          </div>
        </div>

        {/* Terminal Type & Trip Type (combined for Drayage) */}
        {(() => {
          const selectedTerminalType = terminalTypes.find(
            (type) => type.id === terminalType,
          );
          const isDrayage = selectedTerminalType?.name.toLowerCase() === 'drayage';

          return (
            <>
              {isDrayage ? (
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <SearchableSelect
                        options={terminalTypes.map((type) => ({
                          value: type.id,
                          label: type.name,
                        }))}
                        value={terminalType}
                        onChange={onTerminalTypeChange}
                        placeholder="Select terminal type..."
                        searchPlaceholder="Search terminal types..."
                      />
                    </div>
                    {(['one', 'round'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => onTripTypeChange(type)}
                        className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                          tripType === type
                            ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                            : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand)] hover:text-white'
                        }`}
                      >
                        {type === 'one' ? 'One-way' : 'Round-trip'}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Label className="font-medium text-[var(--foreground)]">
                    Terminal Type
                  </Label>
                  <SearchableSelect
                    options={terminalTypes.map((type) => ({
                      value: type.id,
                      label: type.name,
                    }))}
                    value={terminalType}
                    onChange={onTerminalTypeChange}
                    placeholder="Select terminal type..."
                    searchPlaceholder="Search terminal types..."
                  />
                </div>
              )}
            </>
          );
        })()}

        {/* Terminal and Address */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label className="font-medium text-[var(--foreground)]">Terminal</Label>
            <SearchableSelect
              options={terminalOptions}
              value={terminal}
              onChange={handleTerminalSelect}
              onSearchChange={(value) =>
                dispatchTerminal({ type: 'SET_SEARCH', payload: value })
              }
              placeholder={
                terminalType ? 'Search terminals...' : 'Select Terminal Type first...'
              }
              searchPlaceholder="Search by name or code..."
              isLoading={isLoadingTerminals}
              onLoadMore={handleTerminalLoadMore}
              hasMore={!!terminalsData?.data?.nextCursor}
              isLoadingMore={isLoadingTerminals}
              disabled={!terminalType}
            />
          </div>

          <div>
            <Label className="font-medium text-[var(--foreground)]">
              Delivery / Pickup Address
            </Label>
            <AddressAutocomplete
              placeholder="Street, city, state or ZIP"
              value={address}
              onChange={onAddressChange}
              onLocationSelect={onAddressLocationSelect}
              className="border-[var(--border)]"
            />
          </div>
        </div>

        {/* Container Type and Weight */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
          <div>
            <Label className="font-medium text-[var(--foreground)]">
              Container Type
            </Label>
            <SearchableSelect
              options={containerTypeOptions}
              value={containerType}
              onChange={onContainerTypeChange}
              placeholder="Select container type..."
              searchPlaceholder="Search container types..."
            />
          </div>

          <div>
            <Label className="font-medium text-[var(--foreground)]">Weight</Label>
            <SearchableSelect
              options={WEIGHT_OPTIONS.map((w) => ({
                value: w.id,
                label: w.name,
              }))}
              value={weight}
              onChange={onWeightChange}
              placeholder="Select weight..."
              searchPlaceholder="Search weights..."
            />
          </div>
        </div>

        {/* Trip Type (only show if not Drayage - Drayage has it inline) */}
        {(() => {
          const selectedTerminalType = terminalTypes.find(
            (type) => type.id === terminalType,
          );
          const isDrayage = selectedTerminalType?.name.toLowerCase() === 'drayage';
          return !isDrayage ? (
            <div className="space-y-3">
              <Label className="font-medium text-[var(--foreground)]">Trip Type</Label>
              <div className="flex gap-2">
                {(['one', 'round'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => onTripTypeChange(type)}
                    className={`flex-1 cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                      tripType === type
                        ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                        : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand)] hover:text-white'
                    }`}
                  >
                    {type === 'one' ? 'One-way' : 'Round-trip'}
                  </button>
                ))}
              </div>
            </div>
          ) : null;
        })()}

        {/* Fuel Surcharge Mode */}
        <div className="space-y-3">
          <Label className="font-medium text-[var(--foreground)]">Surcharge Mode</Label>
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
            {(['percent', 'permile', 'fixed', 'none'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onFuelSurchargeChange(mode)}
                className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                  fuelSurchargeMode === mode
                    ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand)] hover:text-white'
                }`}
              >
                {mode === 'percent'
                  ? '% Linehaul'
                  : mode === 'permile'
                    ? '$ / Mile'
                    : mode === 'fixed'
                      ? 'Fixed $'
                      : 'None'}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            {fuelSurchargeMode === 'percent'
              ? '18% of linehaul'
              : fuelSurchargeMode === 'permile'
                ? '$ per mile'
                : fuelSurchargeMode === 'fixed'
                  ? 'Fixed amount'
                  : 'No fuel surcharge'}
          </p>
        </div>

        {/* Accessorial Charges */}
        <div className="space-y-3">
          <Label className="font-medium text-[var(--foreground)]">
            Accessorial Charges
          </Label>
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
            {accessorialOptions.map((charge) => {
              const isSelected = selectedCharges.some((c) => c.id === charge.id);
              return (
                <label
                  key={charge.id}
                  className={`flex cursor-pointer items-center gap-3 rounded px-2 py-2 transition-colors ${
                    isSelected
                      ? 'border border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                      : 'border border-transparent hover:bg-[var(--accent-brand)]/20'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onAccessorialToggle(charge)}
                    className="h-4 w-4 cursor-pointer rounded border-[var(--border)]"
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <div className="flex flex-1 items-center justify-between gap-2">
                    <span
                      className={`text-sm ${
                        isSelected
                          ? 'font-semibold text-[var(--color-primary)]'
                          : 'text-[var(--foreground)]'
                      }`}
                    >
                      {charge.name}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        isSelected
                          ? 'text-[var(--color-primary)]'
                          : 'text-[var(--muted-foreground)]'
                      }`}
                    >
                      ${Number(charge.amount).toFixed(2)}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Get Instant Quote Button */}
        <div className="sticky bottom-0 z-10 bg-[var(--surface)] pt-3 pb-4">
          <button
            onClick={onGetQuote}
            disabled={!terminal || !address || isCalculating}
            className={`w-full rounded-lg px-6 py-3 text-center font-bold text-white transition-all ${
              terminal && address && !isCalculating
                ? 'cursor-pointer bg-[var(--color-primary)] shadow-lg hover:bg-[var(--color-primary)]/90'
                : 'cursor-not-allowed bg-[var(--muted-foreground)] opacity-50'
            }`}
          >
            {isCalculating ? 'CALCULATING...' : 'GET INSTANT QUOTE'}
          </button>
        </div>
      </div>
    </div>
  );
}
