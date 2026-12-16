"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const FILTER_TABS = [
  { value: "all", label: "Semua" },
  { value: "available", label: "Tersedia" },
  { value: "low_stock", label: "Menipis" },
  { value: "out_of_stock", label: "Habis" },
] as const;

export function AnimatedFilterTabs() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const activeStatus = searchParams.get("status") ?? "all";

  const handleSelect = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete("status");
    } else {
      params.set("status", value);
    }
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div
      role="tablist"
      aria-label="Filter status stok produk"
      className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1 backdrop-blur-sm"
    >
      {FILTER_TABS.map((tab) => {
        const isActive = activeStatus === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleSelect(tab.value)}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              isActive
                ? "text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="activeFilterPill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-primary shadow-sm"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
