"use client";
import RolePage from "@/components/marketing/RolePage";
import { TrackingMock } from "@/components/marketing/Mockups";
import { ROLES } from "@/content/platform";

export default function BrokerPage() {
  return (
    <RolePage
      role={ROLES.broker}
      mock={<TrackingMock color={ROLES.broker.color} />}
      creditActions={["Detailed instant quote", "Branded PDF quote", "Post a load", "Book a driver", "Unlock contact"]}
    />
  );
}
