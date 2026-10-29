"use client";
import RolePage from "@/components/marketing/RolePage";
import { QuoteMock } from "@/components/marketing/Mockups";
import { ROLES } from "@/content/platform";

export default function ShipperPage() {
  return (
    <RolePage
      role={ROLES.shipper}
      mock={<QuoteMock color={ROLES.shipper.color} />}
      creditActions={["Detailed instant quote", "Branded PDF quote", "Post a load", "Book a driver", "Unlock contact", "Container search"]}
    />
  );
}
