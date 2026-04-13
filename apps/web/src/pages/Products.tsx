import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Boxes, RefreshCw, Search } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listProducts } from "@/lib/products-api";

const Products = () => {
  const [search, setSearch] = useState("");

  const productsQuery = useQuery({
    queryKey: ["products"],
    queryFn: listProducts,
  });

  const products = productsQuery.data ?? [];

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;

    return products.filter((product) => {
      const haystack = [
        product.name,
        product.sku,
        product.category,
        product.description ?? "",
        ...(product.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [products, search]);

  return (
    <AppLayout
      title="Productos"
      description="Consulta el catalogo disponible y encuentra rapido lo que necesitas para entender la demo."
      actions={
        <Button variant="outline" onClick={() => productsQuery.refetch()} disabled={productsQuery.isFetching}>
          <RefreshCw className={`h-4 w-4 ${productsQuery.isFetching ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-center">
          <Badge variant="secondary">{products.length} productos</Badge>
          <Badge
            variant="outline"
            className="inline-flex items-center gap-2 rounded-full border-slate-200 bg-white px-3 py-1 text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Boxes className="h-3.5 w-3.5" />
            Informacion disponible
          </Badge>
          <div className="relative w-full min-w-0 flex-1 sm:min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por producto, codigo, categoria o etiqueta"
              className="h-11 rounded-2xl border-slate-200 bg-white pl-9 shadow-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        <Card className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
          <CardHeader>
            <CardTitle className="dark:text-slate-100">Catalogo disponible</CardTitle>
            <CardDescription className="dark:text-slate-400">
              Aca podes consultar los productos y su informacion principal de una manera simple.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {productsQuery.isLoading ? (
              <div className="py-16 text-center text-sm text-muted-foreground">Cargando productos...</div>
            ) : productsQuery.isError ? (
              <div className="py-16 text-center text-sm text-destructive">
                No pudimos cargar los productos en este momento. Proba de nuevo en unos segundos.
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-16 text-center text-sm text-muted-foreground">
                No encontramos productos con esa busqueda.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-3xl border border-slate-200 dark:border-slate-800">
                <Table className="min-w-[760px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Precio</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Etiquetas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.map((product) => (
                      <TableRow key={product._id}>
                        <TableCell className="max-w-[320px]">
                          <div className="space-y-1">
                            <div className="font-medium">{product.name}</div>
                            <div className="text-xs uppercase tracking-wide text-muted-foreground">{product.sku}</div>
                            {product.description ? (
                              <div className="line-clamp-3 max-w-xl text-xs leading-5 text-muted-foreground">
                                {product.description}
                              </div>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{product.category}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {product.price} {product.currency}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{product.stock ?? "-"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(product.tags ?? []).slice(0, 5).map((tag) => (
                              <Badge key={tag} variant="outline">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Products;
