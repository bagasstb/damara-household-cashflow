import Link from "next/link";
import Header from "@/components/layout/Header";
import StatsOverview from "@/components/dashboard/StatsOverview";
import DailyCashflow from "@/components/dashboard/DailyCashflow";
import QuickEntryForm from "@/components/dashboard/QuickEntryForm";
import MobileQuickEntry from "@/components/dashboard/MobileQuickEntry";
import CategoryAnalytics from "@/components/analytics/CategoryAnalytics";
import BudgetLimits from "@/components/budget/BudgetLimits";
import ReimburseList from "@/components/dashboard/ReimburseList";
import ImportMenuCard from "@/components/dashboard/ImportMenuCard";
import { getDashboardData, getAllCycles } from "@/lib/services";
import { getLatestSavingTotal } from "@/lib/saving-services";
import { Gift, PiggyBank, BarChart3, Heart, Bell, ShoppingBasket } from "lucide-react";

function formatCycleRange(startDate?: string, endDate?: string): string | undefined {
  if (!startDate || !endDate) return undefined;
  const formatShort = (str: string) => {
    const clean = str.includes("T") ? str.split("T")[0] : str;
    const parts = clean.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return clean;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  };
  return `${formatShort(startDate)} – ${formatShort(endDate)}`;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ cycle?: string }>;
}) {
  const params = await searchParams;
  const cycleId = params.cycle;

  const [dashboardData, allCycles, savingTotal] = await Promise.all([
    getDashboardData(cycleId),
    getAllCycles(),
    getLatestSavingTotal(),
  ]);

  const { cycle, summary, transactions, budgets, spending } = dashboardData;

  if (!summary || !cycle) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 flex-col gap-4">
        <Header cycles={allCycles} activeCycle={undefined} />
        <p className="text-sm text-stone-500 dark:text-zinc-400 mt-20">
          No active cycle found. Please setup a cycle first.
        </p>
      </div>
    );
  }

  const cycleRange = formatCycleRange(cycle.start_date, cycle.end_date);
  const savingHref = savingTotal ? `/saving/${savingTotal.year}` : "/saving";

  const navPills = [
    { href: "/refill", label: "Refill", icon: ShoppingBasket, iconClass: "text-teal-600 dark:text-teal-400" },
    { href: "/analisis", label: "Analisis", icon: BarChart3, iconClass: "text-blue-600 dark:text-blue-400" },
    { href: savingHref, label: "Saving", icon: PiggyBank, iconClass: "text-violet-600 dark:text-violet-400" },
    { href: "/thr", label: "THR", icon: Gift, iconClass: "text-emerald-600 dark:text-emerald-400" },
    { href: "/ihya", label: "Ihya", icon: Heart, iconClass: "text-rose-600 dark:text-rose-400" },
    { href: "/reminder", label: "Reminder", icon: Bell, iconClass: "text-amber-600 dark:text-amber-400" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header cycles={allCycles} activeCycle={cycle} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 lg:px-8 pt-4 md:pt-6 space-y-5 md:space-y-6 pb-28 lg:pb-12">
        {/* Verdict Summary Card */}
        <StatsOverview summary={summary} cycleRange={cycleRange} />

        {/* Slim Horizontal Navigation Pill Strip */}
        <nav
          aria-label="Menu cepat"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 pb-0.5"
        >
          {navPills.map((pill) => {
            const Icon = pill.icon;
            return (
              <Link
                key={pill.href}
                href={pill.href}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-dark-surface border border-stone-200/80 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20 text-xs font-semibold text-stone-700 dark:text-zinc-300 whitespace-nowrap shrink-0 transition-colors"
              >
                <Icon className={`w-3.5 h-3.5 ${pill.iconClass}`} />
                <span>{pill.label}</span>
              </Link>
            );
          })}
          <ImportMenuCard />
        </nav>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6 md:space-y-8 min-w-0">
            <BudgetLimits budgets={budgets} />
            <DailyCashflow transactions={transactions} cycleId={cycle.id} />
            <CategoryAnalytics spending={spending} cycleName={cycleRange ?? cycle.name} />
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20 min-w-0">
            <div className="hidden lg:block">
              <QuickEntryForm activeCycleId={cycle.id} />
            </div>
            <ReimburseList transactions={transactions} />
          </div>
        </div>
      </main>

      {/* Mobile Floating Liquid Glass Quick Entry Trigger & Sheet */}
      <MobileQuickEntry activeCycleId={cycle.id} />
    </div>
  );
}
