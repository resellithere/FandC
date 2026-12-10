import React from "react";
import { getSiteSettings } from "@/lib/settings";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const dynamic = "force-dynamic";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = getSiteSettings();

  return (
    <>
      <SiteHeader announcement={settings.announcement} />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
