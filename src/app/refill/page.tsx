import type { Metadata } from "next";
import { getRefillItems } from "@/lib/refill-services";
import RefillClient from "@/components/refill/RefillClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Monthly Refill — Household Cashflow",
  description: "Kelola stok bulanan rumah tangga yang sinkron dengan Google Sheet.",
};

export default async function RefillPage() {
  const { items, tableMissing } = await getRefillItems();

  return <RefillClient initialItems={items} tableMissing={tableMissing} />;
}
