"use client";
import RolePage from "@/components/marketing/RolePage";
import { DispatchBoardMock } from "@/components/marketing/Mockups";
import { ROLES } from "@/content/platform";

export default function DispatchPage() {
  return <RolePage role={ROLES.dispatch} mock={<DispatchBoardMock color={ROLES.dispatch.color} />} />;
}
