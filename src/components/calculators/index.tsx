"use client";
import type { CalculatorKey } from "@/content/features";
import FscCalculator from "./FscCalculator";
import DemurrageCalculator from "./DemurrageCalculator";
import DistanceCalculator from "./DistanceCalculator";
import PortDirectory from "./PortDirectory";
import ContainerSpecs from "./ContainerSpecs";
import AccessorialGuide from "./AccessorialGuide";
import Co2Calculator from "./Co2Calculator";
import UnitConverterTool from "./UnitConverterTool";

// Free calculators embedded on their /features detail pages (formerly /tools/*).
export const CALCULATORS: Record<CalculatorKey, () => React.ReactElement> = {
  fsc: FscCalculator,
  demurrage: DemurrageCalculator,
  distance: DistanceCalculator,
  ports: PortDirectory,
  containers: ContainerSpecs,
  accessorials: AccessorialGuide,
  co2: Co2Calculator,
  converter: UnitConverterTool,
};
