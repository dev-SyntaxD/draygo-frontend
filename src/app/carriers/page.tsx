"use client";
import RolePage from "@/components/marketing/RolePage";
import { LoadBoardMock } from "@/components/marketing/Mockups";
import { ROLES } from "@/content/platform";

export default function CarriersPage() {
  return <RolePage role={ROLES.carrier} mock={<LoadBoardMock color={ROLES.carrier.color} />} />;
}
