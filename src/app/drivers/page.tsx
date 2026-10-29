"use client";
import RolePage from "@/components/marketing/RolePage";
import { DriverJobMock } from "@/components/marketing/Mockups";
import { ROLES } from "@/content/platform";

export default function DriversPage() {
  return <RolePage role={ROLES.driver} mock={<DriverJobMock color={ROLES.driver.color} />} />;
}
