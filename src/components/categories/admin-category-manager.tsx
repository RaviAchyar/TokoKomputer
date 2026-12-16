"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { deleteCategoryAction } from "@/actions/categories";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import { AnimatedConfirmModal } from "@/components/products/animated-confirm-modal";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

interface AdminCategoryManagerProps {
  categories: CategoryRow[];
  isAdmin: boolean;
}

export function AdminCategoryManager({
  categories,
  isAdmin,
}: AdminCategoryManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(
    null
  );
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryRow | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q) ||
        (cat.description ?? "").toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const handleConfirmDelete = () => {
    if (!categoryToDelete) return;
    const id = categoryToDelete.id;
    startDeleteTransition(async () => {
      const result = await deleteCategoryAction(id);
      setCategoryToDelete(null);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
    });
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "destructive" : "default"}
          className={
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
              : ""
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription className="text-xs font-medium">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau slug kategori..."
            className="pl-9 h-9 text-xs"
          />
        </div>

        {isAdmin && (
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingCategory(null);
              setIsModalOpen(true);
            }}
            className="h-9 text-xs font-medium gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        )}
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs w-14">Foto</TableHead>
                <TableHead className="text-xs">Nama Kategori</TableHead>
                <TableHead className="text-xs">Slug</TableHead>
                <TableHead className="text-xs">Deskripsi</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-28 text-center text-xs text-muted-foreground"
                  >
                    Belum ada kategori. Klik <strong>Tambah Kategori</strong>{" "}
                    untuk membuat kategori baru.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCategories.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell className="py-2.5">
                      <div className="h-10 w-10 rounded-md border border-border bg-muted/50 flex items-center justify-center overflow-hidden">
                        {cat.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Layers className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {cat.name}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {cat.slug}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                      {cat.description || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          cat.is_active
                            ? "text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                            : "text-[11px] bg-muted text-muted-foreground border-border"
                        }
                      >
                        {cat.is_active ? "Aktif" : "Non-Aktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {isAdmin ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingCategory(cat);
                              setIsModalOpen(true);
                            }}
                            className="h-8 w-8 cursor-pointer"
                            title="Edit kategori"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setCategoryToDelete(cat)}
                            className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                            title="Hapus kategori"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Read-only
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CategoryFormModal
        key={editingCategory?.id ?? "create-cat"}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        category={editingCategory}
      />

      <AnimatedConfirmModal
        isOpen={Boolean(categoryToDelete)}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
        title="Hapus Kategori?"
        description={
          categoryToDelete
            ? `Apakah Anda yakin ingin menghapus kategori "${categoryToDelete.name}"? Kategori yang masih digunakan oleh produk tidak dapat dihapus.`
            : ""
        }
      />
    </div>
  );
}
