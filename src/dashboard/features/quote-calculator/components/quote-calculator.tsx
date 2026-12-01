'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { QuoteCalculatorForm } from './quote-calculator-form';
import { QuoteCalculatorBreakdown } from './quote-calculator-breakdown';
import { QuoteCalculatorRouteMap } from './quote-calculator-route-map';
import dynamic from 'next/dynamic';

// Leaflet needs the browser: load the result map client-side only.
const QuoteResultMap = dynamic(() => import('./quote-result-map'), { ssr: false });
import {
  useAccessorialChargesQuery,
  useCalculateQuoteQuery,
  useCalculateDistanceQuery,
  useCalculateFullRouteQuery,
} from '../api/quote-calculator.queries';
import { useCalculateRouteQuery } from '../api/routes.queries';
import { useTerminalTypesQuery } from '@/dashboard/features/terminal-type/api/terminal-type.queries';
import { useTerminalQuery } from '@/dashboard/features/terminal/api/terminal.queries';
import { useContainerTypesQuery } from '@/dashboard/features/container-type/api/container-type.queries';
import { useStatesQuery } from '@/dashboard/features/state/api/state.queries';
import type {
  ShipmentType,
  TripType,
  FuelSurchargeMode,
  AccessorialCharge,
  QuoteCalculatorCalculations,
} from '../types/quote-calculator.types';
import type { QuoteApiResponse } from '@/dashboard/features/quote-calculator/types/quote-api.types';
import { usePaginatedList } from '@/dashboard/hooks/use-paginated-list';
import { PAGINATION_DEFAULTS } from '@/dashboard/constants/pagination.constants';
import { ApiError } from '@/dashboard/lib/api/client';
import { creditKeys } from '@/dashboard/features/credits/api/credits.queries';
import { useQueryClient } from '@tanstack/react-query';
import { takeQuoteDraft, type QuoteDraft } from '@/lib/quote-draft';
import { fetchTerminals, terminalCoords } from '@/lib/terminals-api';
import { addressSuggestions } from '@/lib/draygo-api';
import { isSignedIn } from '@/lib/draygo-auth';
import { clearPhoneToken, phoneToken } from '@/lib/phone-verification';
import PhoneVerifyModal from '@/components/PhoneVerifyModal';

export function QuoteCalculator() {
  const [shipmentType, setShipmentType] = useState<ShipmentType>('import');
  const [terminalType, setTerminalType] = useState<string>('');
  const [containerType, setContainerType] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  const [terminal, setTerminal] = useState<string>('');
  const [terminalName, setTerminalName] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [deliveryLatitude, setDeliveryLatitude] = useState<number | null>(null);
  const [deliveryLongitude, setDeliveryLongitude] = useState<number | null>(null);
  const [deliveryState, setDeliveryState] = useState<string | null>(null);
  const [deliveryZipcode, setDeliveryZipcode] = useState<string | null>(null);
  const [tripType, setTripType] = useState<TripType>('round');
  const [fuelSurchargeMode, setFuelSurchargeMode] =
    useState<FuelSurchargeMode>('percent');
  const [selectedCharges, setSelectedCharges] = useState<AccessorialCharge[]>([]);
  const [quoteNumber, setQuoteNumber] = useState<string>('');
  const [calculateTrigger, setCalculateTrigger] = useState(0);
  const [geofenceLocation, setGeofenceLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const hasInitializedChargesRef = useRef(false);
  // The final price card at the top of the form column: brought into view after each quote.
  const priceRef = useRef<HTMLDivElement | null>(null);
  // The quote form, for the result's "New quote" button.
  const formRef = useRef<HTMLDivElement | null>(null);
  const [topSlot, setTopSlot] = useState<HTMLDivElement | null>(null);
  const hasInitializedContainerTypeRef = useRef(false);
  const hasInitializedTerminalTypeRef = useRef(false);
  const previousTripTypeRef = useRef(tripType);
  const queryClient = useQueryClient();
  // A quote started on the home page form (website only): taken once, applied when the lists load.
  const draftRef = useRef<QuoteDraft | null | undefined>(undefined);
  const [prefill, setPrefill] = useState<'idle' | 'loading' | 'done'>('idle');
  const [prefillNote, setPrefillNote] = useState<string | null>(null);
  useEffect(() => {
    if (draftRef.current === undefined) draftRef.current = takeQuoteDraft();
    if (draftRef.current) setPrefill('loading');
  }, []);

  // Fetch full terminal details to get location data
  const { data: selectedTerminalData } = useTerminalQuery(terminal || null);

  // Update geofence location when terminal details are loaded
  useEffect(() => {
    if (
      selectedTerminalData?.data?.location?.latitude &&
      selectedTerminalData?.data?.location?.longitude
    ) {
      const lat = parseFloat(selectedTerminalData.data.location.latitude);
      const lng = parseFloat(selectedTerminalData.data.location.longitude);
      if (isFinite(lat) && isFinite(lng)) {
        // eslint-disable-next-line
        setGeofenceLocation({ latitude: lat, longitude: lng });
      }
    }
  }, [
    selectedTerminalData?.data?.location?.latitude,
    selectedTerminalData?.data?.location?.longitude,
  ]);

  const handleTerminalLocationSelect = useCallback(
    (locationData: { latitude: string | null; longitude: string | null }) => {
      if (locationData.latitude && locationData.longitude) {
        const lat = parseFloat(locationData.latitude);
        const lng = parseFloat(locationData.longitude);

        if (isFinite(lat) && isFinite(lng)) {
          setGeofenceLocation({ latitude: lat, longitude: lng });
        }
      }
    },
    [],
  );

  const { data: terminalTypesData } = useTerminalTypesQuery({ limit: 100 });
  const terminalTypes = useMemo(
    () =>
      (terminalTypesData?.data?.data ?? []) as Array<{
        id: string;
        name: string;
      }>,
    [terminalTypesData?.data?.data],
  );

  // Terminal location comes from quote response only
  // Geofence will show after "Get Quote" is clicked

  // Auto-select Drayage as default terminal type
  useEffect(() => {
    if (!hasInitializedTerminalTypeRef.current && terminalTypes.length > 0) {
      const drayageType = terminalTypes.find(
        (type) => type.name.toLowerCase() === 'drayage',
      );
      if (drayageType) {
        hasInitializedTerminalTypeRef.current = true;
        setTerminalType(drayageType.id);
      }
    }
  }, [terminalTypes]);

  // Fetch and auto-select first container type
  const { data: containerTypesData } = useContainerTypesQuery({ limit: 100 });
  const containerTypes = useMemo(
    () =>
      (containerTypesData?.data?.data ?? []) as Array<{
        id: string;
        name: string;
      }>,
    [containerTypesData?.data?.data],
  );

  // Auto-select first container type
  useEffect(() => {
    if (
      !hasInitializedContainerTypeRef.current &&
      containerTypes.length > 0 &&
      !containerType
    ) {
      hasInitializedContainerTypeRef.current = true;
      setContainerType(containerTypes[0].id);
    }
  }, [containerTypes, containerType]);

  const { data: accessorialCharges = [], isFetched: chargesFetched } =
    useAccessorialChargesQuery();

  const statesList = usePaginatedList<{ state: string; abbr?: string }>();
  const { data: statesData } = useStatesQuery({
    limit: PAGINATION_DEFAULTS.DEFAULT_LIMIT,
    cursor: statesList.cursor,
  });

  useEffect(() => {
    if (!statesData?.data?.data || statesData.data.data.length === 0) return;

    const existingStates = new Set(statesList.items.map((s) => s.state));
    const newStates = statesData.data.data
      .filter((s) => !existingStates.has(s.state))
      .map((s) => ({ state: s.state, abbr: s.abbr }));

    if (newStates.length > 0) {
      if (statesList.cursor) {
        statesList.addItems(newStates);
      } else {
        statesList.setItems(newStates);
      }
    }

    if (statesData.data.nextCursor) {
      statesList.setCursor(statesData.data.nextCursor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statesData?.data?.data, statesData?.data?.nextCursor]);

  const stateNameToCodeMap = useMemo(() => {
    const map: Record<string, string> = {};
    statesList.items.forEach((state) => {
      if (state.state && state.abbr) {
        map[state.state] = state.abbr;
      }
    });
    return map;
  }, [statesList.items]);

  const getStateCode = useCallback(
    (stateName: string | null | undefined): string | null => {
      if (!stateName) return null;
      return stateNameToCodeMap[stateName] || stateName;
    },
    [stateNameToCodeMap],
  );

  const handleTerminalTypeChange = useCallback((value: string) => {
    setTerminalType(value);
    setTerminal('');
  }, []);

  const handleAddressLocationSelect = useCallback(
    (locationData: {
      latitude: number;
      longitude: number;
      state?: string;
      zipcode?: string;
    }) => {
      setDeliveryLatitude(locationData.latitude);
      setDeliveryLongitude(locationData.longitude);
      setDeliveryState(getStateCode(locationData.state));
      setDeliveryZipcode(locationData.zipcode || null);
    },
    [getStateCode],
  );

  // Fetch terminal location for route preview
  // Calculate route for preview as user enters delivery address
  // Use geofenceLocation (terminal location) for the preview route
  const { data: previewRouteData } = useCalculateRouteQuery({
    origin: geofenceLocation
      ? `${geofenceLocation.latitude},${geofenceLocation.longitude}`
      : '',
    destination:
      deliveryLatitude && deliveryLongitude
        ? `${deliveryLatitude},${deliveryLongitude}`
        : '',
    tripType: tripType === 'round' ? 'round' : 'one',
    enabled:
      !!geofenceLocation &&
      typeof deliveryLatitude === 'number' &&
      typeof deliveryLongitude === 'number',
  });

  // Call full route API only when "Get Quote" button is clicked
  const {
    data: fullRouteData,
    isLoading: isCalculating,
    error: quoteError,
    isSuccess: quoteSucceeded,
  } = useCalculateFullRouteQuery({
    origin: terminal,
    destination:
      deliveryLatitude && deliveryLongitude
        ? `${deliveryLatitude},${deliveryLongitude}`
        : undefined,
    // Fallback only: the API prices with the pickup terminal's own state.
    pickupStateCode: 'NJ',
    dropoffStateCode: deliveryState || 'NY',
    dropoffZipcode: deliveryZipcode || undefined,
    selectedDate: new Date().toISOString().split('T')[0],
    selectedTime: '10:00 AM',
    grossWeight: weight ? parseInt(weight, 10) : undefined,
    containerType,
    tripType,
    calculateTrigger,
    accessorialChargeIds: selectedCharges.map((charge) => charge.id),
    enabled:
      calculateTrigger > 0 &&
      !!terminal &&
      !!address &&
      typeof deliveryLatitude === 'number' &&
      typeof deliveryLongitude === 'number',
  });

  // Keep old queries disabled (not used anymore)
  useCalculateDistanceQuery({
    terminalId: terminal,
    deliveryAddress: address,
    deliveryLatitude,
    deliveryLongitude,
    tripType,
    enabled: false,
  });

  const { data: quoteData } = useCalculateQuoteQuery({
    terminalId: terminal,
    distance: null,
    enabled: false,
  });

  useEffect(() => {
    if (quoteSucceeded && calculateTrigger > 0) {
      void queryClient.invalidateQueries({ queryKey: creditKeys.balance });
    }
  }, [quoteSucceeded, calculateTrigger, queryClient]);

  // The site API refuses a quote without a valid phone token (e.g. expired): verify again.
  useEffect(() => {
    if (quoteError instanceof ApiError && quoteError.statusCode === 401 && !isSignedIn()) {
      clearPhoneToken();
      setVerifyOpen(true);
    }
  }, [quoteError]);

  const handleGetQuoteClick = useCallback(() => {
    setQuoteNumber(
      `DRG-2026-${Math.floor(Math.random() * 10000)
        .toString()
        .padStart(5, '0')}`,
    );
    setCalculateTrigger((prev) => prev + 1);
  }, []);

  // Visitors who are not signed in verify a phone first (as on DrayageRate); the quote then runs
  // through the site API with the phone token. Signed-in users quote straight away.
  const [verifyOpen, setVerifyOpen] = useState(false);
  const requestQuote = useCallback(() => {
    if (!isSignedIn() && !phoneToken()) {
      setVerifyOpen(true);
      return;
    }
    handleGetQuoteClick();
  }, [handleGetQuoteClick]);

  // Fill the form from the home page draft, then run the quote. Names (typed by a signed-out
  // visitor) are matched to the real terminal type, container type, terminal and address here.
  useEffect(() => {
    const draft = draftRef.current;
    if (!draft || prefill !== 'loading') return;
    if (!terminalTypes.length || !containerTypes.length || !chargesFetched) return;
    // Taken once: later dependency changes (e.g. the state list loading) must not cancel or repeat it.
    draftRef.current = null;
    const byName = (
      list: Array<{ id: string; name: string }>,
      item: { id?: string; name: string } | null,
    ) => {
      if (!item) return undefined;
      const n = item.name.trim().toLowerCase().replace(/[‘’']/g, "'");
      return (
        list.find((x) => x.id === item.id) ??
        list.find((x) => x.name.trim().toLowerCase().replace(/[‘’']/g, "'") === n)
      );
    };
    void (async () => {
      const missing: string[] = [];
      const tType =
        byName(terminalTypes, draft.terminalType) ??
        terminalTypes.find((t) => t.name.toLowerCase() === 'drayage');
      const cType = byName(containerTypes, draft.containerType);
      if (draft.containerType && !cType) missing.push('container type');

      let term: {
        id: string;
        name: string;
        latitude?: number;
        longitude?: number;
      } | null = null;
      if (draft.terminal) {
        try {
          const q = draft.terminal.name.trim();
          const lq = q.toLowerCase();
          const list = await fetchTerminals(q, undefined, 10);
          const hit =
            list.find((t) => t.id === draft.terminal?.id) ??
            list.find((t) => t.code.toLowerCase() === lq) ??
            list.find((t) => t.name.toLowerCase() === lq) ??
            list[0];
          if (hit)
            term = { id: hit.id, name: hit.name, ...(terminalCoords(hit) ?? {}) };
        } catch {
          // left empty: the visitor picks it
        }
        if (!term) missing.push('pickup terminal');
      }

      let addr: {
        label: string;
        latitude: number;
        longitude: number;
        state?: string;
        zipcode?: string;
      } | null = null;
      if (draft.address) {
        const a = draft.address;
        if (typeof a.latitude === 'number' && typeof a.longitude === 'number') {
          addr = {
            label: a.label,
            latitude: a.latitude,
            longitude: a.longitude,
            state: a.state,
            zipcode: a.zipcode,
          };
        } else {
          try {
            const [first] = await addressSuggestions(a.label);
            if (first)
              addr = {
                label: first.label,
                latitude: first.lat,
                longitude: first.lng,
                state: first.state ?? undefined,
                zipcode: first.zip ?? undefined,
              };
          } catch {
            // left empty
          }
        }
        if (!addr) missing.push('address');
      }

      hasInitializedTerminalTypeRef.current = true;
      hasInitializedContainerTypeRef.current = true;
      hasInitializedChargesRef.current = true;
      previousTripTypeRef.current = draft.tripType; // so the trip-type effect doesn't reset the run below
      setShipmentType(draft.shipmentType);
      setTripType(draft.tripType);
      if (tType) setTerminalType(tType.id);
      if (cType) setContainerType(cType.id);
      if (draft.weightId) setWeight(draft.weightId);
      const ids = new Set(draft.accessorialIds);
      setSelectedCharges(accessorialCharges.filter((c) => ids.has(c.id)));
      if (term) {
        setTerminal(term.id);
        setTerminalName(term.name);
        if (typeof term.latitude === 'number' && typeof term.longitude === 'number') {
          setGeofenceLocation({ latitude: term.latitude, longitude: term.longitude });
        }
      }
      if (addr) {
        setAddress(addr.label);
        handleAddressLocationSelect(addr);
      } else if (draft.address) {
        setAddress(draft.address.label);
      }
      setPrefillNote(
        missing.length
          ? `We couldn't match the ${missing.join(' and ')} from the home page. Please choose it below, then press Get Quote.`
          : null,
      );
      setPrefill('done');
      if (term && addr) requestQuote();
    })();
  }, [
    prefill,
    terminalTypes,
    containerTypes,
    chargesFetched,
    accessorialCharges,
    handleAddressLocationSelect,
    requestQuote,
  ]);

  const defaultCharges = useMemo(() => {
    if (accessorialCharges.length === 0) return [];
    return accessorialCharges.filter((charge) => charge.isDefault === true);
  }, [accessorialCharges]);

  useEffect(() => {
    if (
      !hasInitializedChargesRef.current &&
      defaultCharges.length > 0 &&
      selectedCharges.length === 0
    ) {
      hasInitializedChargesRef.current = true;
      setSelectedCharges(defaultCharges);
    }
  }, [defaultCharges, selectedCharges.length]);

  // Reset calculation trigger when trip type changes to ensure fresh data
  useEffect(() => {
    if (previousTripTypeRef.current !== tripType) {
      previousTripTypeRef.current = tripType;
      setCalculateTrigger(0);
    }
  }, [tripType]);

  const toggleAccessorial = (charge: AccessorialCharge) => {
    const isSelected = selectedCharges.some((c) => c.id === charge.id);
    if (isSelected) {
      setSelectedCharges(selectedCharges.filter((c) => c.id !== charge.id));
    } else {
      setSelectedCharges([...selectedCharges, charge]);
    }
  };

  // Calculate accessorial total
  const accessorialTotal = selectedCharges.reduce(
    (sum, charge) => sum + charge.amount,
    0,
  );

  interface FullRouteResponse extends QuoteApiResponse {
    forward?: { points?: Array<{ latitude: number; longitude: number }> };
    return?: { points?: Array<{ latitude: number; longitude: number }> };
    forwardTollData?: {
      distance?: string;
      gallons?: number;
      duration?: number;
      tolls?: number;
      tollsTransponder?: number;
      tollsPersonalized?: number;
      tollRates?: Array<{
        id?: number;
        name?: string;
        exit?: string;
        price?: number;
        type?: string;
        road_name?: string;
        latitude?: number;
        longitude?: number;
      }>;
    };
    returnTollData?: {
      distance?: string;
      gallons?: number;
      duration?: number;
      tolls?: number;
      tollsTransponder?: number;
      tollsPersonalized?: number;
      tollRates?: Array<{
        id?: number;
        name?: string;
        exit?: string;
        price?: number;
        type?: string;
        road_name?: string;
        latitude?: number;
        longitude?: number;
      }>;
    };
    route?: { points?: Array<{ latitude: number; longitude: number }> };
    debug?: { terminalLatitude: number; terminalLongitude: number };
  }

  const responseData = fullRouteData as FullRouteResponse | undefined;
  const pricingData = responseData?.pricing;

  // After a quote, show the final price (top of the column) instead of leaving the visitor at the
  // bottom of the form. Runs once per calculation.
  const shownTriggerRef = useRef(0);
  useEffect(() => {
    if (
      !pricingData ||
      calculateTrigger === 0 ||
      shownTriggerRef.current === calculateTrigger
    )
      return;
    shownTriggerRef.current = calculateTrigger;
    // The card is first in the scrolling form column: scroll that column and the page to the top
    // (scrollIntoView would also push the page under the sticky site header).
    requestAnimationFrame(() => {
      priceRef.current?.parentElement?.scrollTo({ top: 0, behavior: 'smooth' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, [pricingData, calculateTrigger]);

  const calculations: QuoteCalculatorCalculations =
    responseData && pricingData
      ? {
          baseRate: pricingData.drayagePrice || 0,
          distanceFee: pricingData.drayagePrice || 0,
          distance: pricingData.finalDistance || 0,
          fuelGallons: pricingData.finalGallons || 0,
          estimatedTimeMinutes: Math.floor(
            ((responseData.forwardTollData?.duration || 0) +
              (responseData.returnTollData?.duration || 0)) /
              60,
          ), // Convert seconds to minutes (forward + return)
          fuelSurchargePercent: pricingData.surchargePercent || 0,
          fuelCost: pricingData.finalFuelCosts || 0,
          containerMultiplier: 1,
          fuelSurcharge: pricingData.surchargeCalculated || 0,
          fuelSurchargeBreakdown: undefined,
          fuelPrice: pricingData.gasPrice || 0,
          tolls: pricingData.finalTolls || 0,
          tollsTransponder:
            (responseData?.forwardTollData?.tollsTransponder || 0) +
            (responseData?.returnTollData?.tollsTransponder || 0),
          tollsPersonalized:
            (responseData?.forwardTollData?.tollsPersonalized || 0) +
            (responseData?.returnTollData?.tollsPersonalized || 0),
          forwardTolls: responseData?.forwardTollData?.tolls || 0,
          returnTolls: responseData?.returnTollData?.tolls || 0,
          congestionFee: pricingData.portCongestion || 0,
          countyCongestion: 0,
          chassisCharges: pricingData.chassisCharge || 0,
          prePull: pricingData.prePullCharge || 0,
          smartContractFee: pricingData.smartContractFee || 0,
          overweight: pricingData.overweightCost || 0,
          // Layover is in finalEstimatedPrice; show it so the lines add up to the subtotal.
          reefer: pricingData.layOverCharge || 0,
          storage: 0,
          subtotal: pricingData.finalEstimatedPrice || 0,
          accessorialTotal,
          estimatedTotal: Number(
            ((pricingData.finalEstimatedPrice || 0) + accessorialTotal).toFixed(2),
          ),
          // The two prices Laravel offers: Load Board and Driver Express (each = base price +
          // the pickup state's add-on). The API already adds the selected accessorials.
          loadBoardTotal:
            pricingData.finalEstimatedPriceBoard ??
            pricingData.finalEstimatedPrice ??
            0,
          driverExpressTotal:
            pricingData.finalEstimatedPriceExpress ??
            pricingData.finalEstimatedPrice ??
            0,
          quoteNumber,
          drayageTerminal: pricingData.drayageTerminal,
          drayageCounty: pricingData.drayageCounty,
          drayageRegion: pricingData.drayageRegion,
          weather: responseData?.weather,
        }
      : {
          baseRate: 0,
          distanceFee: 0,
          containerMultiplier: 0,
          fuelSurcharge: 0,
          tolls: 0,
          tollsTransponder: 0,
          tollsPersonalized: 0,
          forwardTolls: 0,
          returnTolls: 0,
          congestionFee: 0,
          countyCongestion: 0,
          overweight: 0,
          reefer: 0,
          storage: 0,
          subtotal: 0,
          accessorialTotal,
          estimatedTotal: 0,
          quoteNumber,
          drayageTerminal: 0,
          drayageCounty: 0,
          drayageRegion: 0,
        };

  return (
    <div
      className="quote-calc-root relative"
      style={{ overflow: 'hidden', height: 'calc(100vh - 120px)' }}
    >
      {verifyOpen ? (
        <PhoneVerifyModal
          onVerified={() => {
            setVerifyOpen(false);
            handleGetQuoteClick();
          }}
          onClose={() => setVerifyOpen(false)}
        />
      ) : null}
      {/* Loading Overlay */}
      {isCalculating && (
        <div
          className="fixed inset-0 flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
          }}
        >
          <div className="flex flex-col items-center gap-4">
            {/* Spinner */}
            <div
              className="h-16 w-16 animate-spin rounded-full border-4 border-white border-t-blue-500"
              style={{
                borderTopColor: 'var(--color-primary, #0066cc)',
              }}
            />
            <p className="text-lg font-semibold text-white">Calculating Quote...</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row" style={{ height: '100%' }}>
        {/* Left: the form, then the quote summary (everything except the map). */}
        <div
          className="lg:w-[560px] lg:shrink-0"
          style={{
            overflowY: 'auto',
            paddingRight: '8px',
            pointerEvents: isCalculating ? 'none' : 'auto',
            height: '100%',
          }}
        >
          {/* The quote result (QuoteResult) is rendered here once there is a price. */}
          <div
            ref={(el) => {
              priceRef.current = el;
              setTopSlot(el);
            }}
            className={pricingData ? 'mb-4' : ''}
          />
          {prefill === 'loading' && (
            <p className="mb-4 rounded-lg border border-[var(--border)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
              Loading your quote from the home page…
            </p>
          )}
          {prefillNote && (
            <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-600">
              {prefillNote}
            </p>
          )}
          {quoteError && (
            <p className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600">
              {quoteError instanceof ApiError
                ? quoteError.message
                : 'Detailed quote failed. If a credit was taken, it was returned.'}
            </p>
          )}
          {/* While a result shows, the form is hidden; "New instant quote" brings it back. */}
          <div ref={formRef} className={pricingData ? 'hidden' : 'scroll-mt-4'}>
            <QuoteCalculatorForm
              shipmentType={shipmentType}
              terminalType={terminalType}
              containerType={containerType}
              weight={weight}
              terminal={terminal}
              terminalLabel={terminalName}
              address={address}
              tripType={tripType}
              fuelSurchargeMode={fuelSurchargeMode}
              selectedCharges={selectedCharges}
              accessorialOptions={accessorialCharges}
              terminalTypes={terminalTypes}
              isCalculating={isCalculating}
              onShipmentTypeChange={setShipmentType}
              onTerminalTypeChange={handleTerminalTypeChange}
              onContainerTypeChange={setContainerType}
              onWeightChange={setWeight}
              onTerminalChange={setTerminal}
              onTerminalNameChange={setTerminalName}
              onTerminalLocationSelect={handleTerminalLocationSelect}
              onAddressChange={setAddress}
              onAddressLocationSelect={handleAddressLocationSelect}
              onTripTypeChange={setTripType}
              onFuelSurchargeChange={setFuelSurchargeMode}
              onAccessorialToggle={toggleAccessorial}
              onGetQuote={requestQuote}
            />
          </div>

          <div>
            {/* Renders the result card at the top once priced; nothing before a quote. */}
            <QuoteCalculatorBreakdown
              shipmentType={shipmentType}
              miles={pricingData?.finalDistance || quoteData?.distance || 0}
              terminalName={terminalName}
              terminalId={terminal}
              terminalTypeId={terminalType}
              deliveryAddress={address}
              deliveryLatitude={deliveryLatitude}
              deliveryLongitude={deliveryLongitude}
              deliveryState={deliveryState}
              deliveryCountry={deliveryState}
              tripType={tripType}
              fuelSurchargeMode={fuelSurchargeMode}
              selectedCharges={selectedCharges}
              calculations={calculations}
              weight={weight}
              topSlot={topSlot}
              terminalTypeName={terminalTypes.find((x) => x.id === terminalType)?.name}
              containerTypeName={
                containerTypes.find((x) => x.id === containerType)?.name
              }
              weightLabel={weight ? `${weight}K lb` : undefined}
              tollStops={[
                ...(responseData?.forwardTollData?.tollRates ?? []),
                ...(responseData?.returnTollData?.tollRates ?? []),
              ]
                .filter((t) => t.latitude != null && t.longitude != null)
                .map((t) => ({
                  name: t.name || t.road_name || 'Toll',
                  lat: t.latitude as number,
                  lng: t.longitude as number,
                  cash: t.price ?? 0,
                  transponder: t.price ?? 0,
                }))}
              durationSeconds={
                (responseData?.forwardTollData?.duration ?? 0) +
                (responseData?.returnTollData?.duration ?? 0)
              }
              onNewQuote={() => {
                // Clear the result (the quote query keys on the trigger) and show the form again.
                setCalculateTrigger(0);
                setQuoteNumber('');
                priceRef.current?.parentElement?.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        </div>

        {/* Right: the route map only. */}
        <div
          className="relative h-[420px] overflow-hidden rounded-xl border border-[var(--border)] lg:h-full lg:min-w-0 lg:flex-1"
          style={{ pointerEvents: isCalculating ? 'none' : 'auto' }}
        >
          {pricingData ? (
            // The priced quote: the DrayageRate-style result map (dark basemap, A/B pins, tolls).
            <QuoteResultMap
              key={`result-${calculateTrigger}`}
              from={
                responseData?.debug?.terminalLatitude &&
                responseData?.debug?.terminalLongitude
                  ? {
                      lat: responseData.debug.terminalLatitude,
                      lng: responseData.debug.terminalLongitude,
                    }
                  : geofenceLocation
                    ? {
                        lat: geofenceLocation.latitude,
                        lng: geofenceLocation.longitude,
                      }
                    : { lat: deliveryLatitude ?? 0, lng: deliveryLongitude ?? 0 }
              }
              to={{ lat: deliveryLatitude ?? 0, lng: deliveryLongitude ?? 0 }}
              route={(
                responseData?.forward?.points ??
                responseData?.route?.points ??
                []
              ).map((pt) => [pt.latitude, pt.longitude] as [number, number])}
              tollStops={[
                ...(responseData?.forwardTollData?.tollRates ?? []),
                ...(responseData?.returnTollData?.tollRates ?? []),
              ]
                .filter((t) => t.latitude != null && t.longitude != null)
                .map((t) => ({
                  name: t.name || t.road_name || 'Toll',
                  lat: t.latitude as number,
                  lng: t.longitude as number,
                  cash: t.price ?? 0,
                  transponder: t.price ?? 0,
                }))}
              fromLabel={terminalName || 'Terminal'}
              toLabel={(address || 'Delivery').split(',')[0]}
            />
          ) : (
            <QuoteCalculatorRouteMap
              key={`map-${geofenceLocation ? `${geofenceLocation.latitude}-${geofenceLocation.longitude}` : 'empty'}-${deliveryLatitude && deliveryLongitude ? `${deliveryLatitude}-${deliveryLongitude}` : 'empty'}-${previewRouteData?.success ? 'preview-loaded' : 'no-preview'}-${fullRouteData?.success ? 'full-loaded' : 'no-full'}-${calculateTrigger}`}
              forwardPoints={
                (calculateTrigger === 0 &&
                previewRouteData?.success &&
                previewRouteData?.data
                  ? (previewRouteData.data.forward?.points ??
                    previewRouteData.data.route?.points ??
                    [])
                  : (responseData?.forward?.points ??
                    responseData?.route?.points ??
                    [])) as Array<{ latitude: number; longitude: number }>
              }
              returnPoints={
                (calculateTrigger === 0 &&
                previewRouteData?.success &&
                tripType === 'round'
                  ? (previewRouteData.data?.return?.points ??
                    previewRouteData.data?.route?.points ??
                    [])
                  : (responseData?.return?.points ?? [])) as Array<{
                  latitude: number;
                  longitude: number;
                }>
              }
              terminalLocation={
                responseData?.debug?.terminalLatitude &&
                responseData?.debug?.terminalLongitude
                  ? {
                      latitude: responseData.debug.terminalLatitude,
                      longitude: responseData.debug.terminalLongitude,
                    }
                  : geofenceLocation
                    ? geofenceLocation
                    : undefined
              }
              deliveryLocation={
                deliveryLatitude && deliveryLongitude
                  ? {
                      latitude: deliveryLatitude,
                      longitude: deliveryLongitude,
                    }
                  : undefined
              }
              tollStops={Array.from(
                new Map(
                  [
                    ...(responseData?.forwardTollData?.tollRates?.map((toll) => ({
                      name: toll.name,
                      exit: toll.exit,
                      vendor: toll.road_name,
                      cashRate: toll.price,
                      latitude: toll.latitude,
                      longitude: toll.longitude,
                    })) || []),
                    ...(responseData?.returnTollData?.tollRates?.map((toll) => ({
                      name: toll.name,
                      exit: toll.exit,
                      vendor: toll.road_name,
                      cashRate: toll.price,
                      latitude: toll.latitude,
                      longitude: toll.longitude,
                    })) || []),
                  ].map((toll) => [`${toll.latitude}-${toll.longitude}`, toll]),
                ).values(),
              )}
              terminalBoundary={null}
              geofenceRadius={25}
              height="100%"
            />
          )}
        </div>
      </div>
    </div>
  );
}
