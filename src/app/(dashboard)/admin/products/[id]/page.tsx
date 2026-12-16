import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, ShieldCheck, PackageCheck } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface ProductDetail {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: "Tersedia" | "Habis";
  warranty: string;
  description: string;
  specs: string;
}

const PRODUCTS: Record<string, ProductDetail> = {
  "1": {
    sku: "CPU-AMD-5600X",
    name: "AMD Ryzen 5 5600X 6-Core Processor",
    category: "Processor",
    price: 2150000,
    stock: 12,
    status: "Tersedia",
    warranty: "Garansi Resmi 3 Tahun",
    description:
      "Processor desktop 6-core performa tinggi yang ideal untuk gaming kompetitif, editing video, dan multitasking berat dengan efisiensi daya optimal.",
    specs:
      "6 Core / 12 Thread, Base Clock 3.7GHz, Boost Clock hingga 4.6GHz, Socket AM4, L3 Cache 32MB, TDP 65W, termasuk Wraith Stealth Cooler.",
  },
  "2": {
    sku: "VGA-NV-4060-8G",
    name: "NVIDIA GeForce RTX 4060 8GB GDDR6",
    category: "VGA Card",
    price: 4850000,
    stock: 5,
    status: "Tersedia",
    warranty: "Garansi Resmi 3 Tahun",
    description:
      "Kartu grafis generasi Ada Lovelace dengan dukungan DLSS 3 dan Ray Tracing untuk pengalaman gaming 1080p/1440p ultra mulus.",
    specs:
      "8GB GDDR6, 128-bit Memory Bus, PCIe 4.0 x8, 3072 CUDA Cores, dukungan DLSS 3 & AV1 Encode, rekomendasi PSU minimal 550W.",
  },
  "3": {
    sku: "RAM-KNG-16G32",
    name: "Kingston Fury Beast 16GB (2x8GB) DDR4 3200MHz",
    category: "RAM",
    price: 680000,
    stock: 0,
    status: "Habis",
    warranty: "Lifetime Warranty Resmi",
    description:
      "Kit memori DDR4 dual-channel berkecepatan tinggi dengan desain heat spreader low-profile yang kompatibel dengan berbagai CPU cooler.",
    specs:
      "Dual Channel 2x8GB DDR4, 3200MHz CL16, Intel XMP Ready & AMD Ryzen Ready, Tegangan 1.35V.",
  },
  "4": {
    sku: "SSD-SAM-980P1T",
    name: "Samsung 980 PRO 1TB NVMe M.2 SSD",
    category: "Storage",
    price: 1450000,
    stock: 9,
    status: "Tersedia",
    warranty: "Garansi Resmi 5 Tahun",
    description:
      "SSD NVMe PCIe Gen 4.0 kelas flagship untuk booting sistem operasi instan, transfer file besar, dan loading game tanpa hambatan.",
    specs:
      "Form Factor M.2 2280, PCIe Gen 4.0 x4 NVMe 1.3c, kecepatan baca hingga 7.000 MB/s dan tulis hingga 5.000 MB/s, 600 TBW.",
  },
};

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next.js 16: params bersifat Promise asinkron
  const { id } = await params;
  const product = PRODUCTS[id];

  if (!product) {
    notFound();
  }

  const formattedPrice = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(product.price);

  const isAvailable = product.status === "Tersedia";

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Breadcrumb Navigasi */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Katalog Produk
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium truncate">
          {product.name}
        </span>
      </nav>

      <Card className="bg-card/90 backdrop-blur-sm border-border/80 shadow-sm">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline">ID Produk: #{id}</Badge>
              <Badge variant="secondary">{product.category}</Badge>
              <span className="text-xs font-mono text-muted-foreground">
                {product.sku}
              </span>
            </div>
            <Badge
              variant="outline"
              className={
                isAvailable
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
              }
            >
              {product.status}
            </Badge>
          </div>
          <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight">
            {product.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-muted/40 border border-border/60 p-4">
            <div>
              <p className="text-xs text-muted-foreground">Harga Jual</p>
              <p className="text-lg font-black tracking-tight mt-0.5">
                {formattedPrice}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Stok Tersedia</p>
              <p className="font-semibold mt-1 inline-flex items-center gap-1.5">
                <PackageCheck className="h-4 w-4 text-indigo-500" />
                {product.stock} unit
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Garansi</p>
              <p className="font-semibold mt-1 inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                {product.warranty}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Deskripsi Produk
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Spesifikasi Teknis
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              {product.specs}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
