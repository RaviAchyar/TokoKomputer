"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ProductFilterValue = "semua" | "tersedia" | "habis";

interface ProductStatusFilterProps {
  counts: {
    semua: number;
    tersedia: number;
    habis: number;
  };
}

const FILTER_TABS: { value: ProductFilterValue; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "tersedia", label: "Tersedia" },
  { value: "habis", label: "Habis" },
];

export function ProductStatusFilter({ counts }: ProductStatusFilterProps) {
  const [activeFilter, setActiveFilter] = useState<ProductFilterValue>("semua");

  return (
    <div
      role="tablist"
      aria-label="Filter status stok produk"
      className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1 backdrop-blur-sm"
    >
      {FILTER_TABS.map((tab) => {
        const isActive = activeFilter === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => setActiveFilter(tab.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/60"
            )}
          >
            <span>{tab.label}</span>
            <Badge
              variant={isActive ? "secondary" : "outline"}
              className={cn(
                "h-5 min-w-5 px-1.5 text-[10px] font-semibold rounded-full",
                isActive && "bg-primary-foreground/20 text-primary-foreground border-transparent"
              )}
            >
              {counts[tab.value]}
            </Badge>
          </button>
        );
      })}
    </div>
  );
}
