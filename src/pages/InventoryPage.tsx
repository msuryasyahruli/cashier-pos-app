import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Card,
  Badge,
  Button,
  Input,
  Table,
  ConfirmationModal,
  type Column,
} from "../components";
import {
  Search,
  Plus,
  AlertTriangle,
  Package,
  Trash2,
  Pencil,
  Store,
} from "lucide-react";
import {
  type InventoryItem,
  type InventoryFormState,
  EMPTY_FORM,
  InventoryFormModal,
} from "../components/inventory";
import {
  isValidInventoryPrice,
  isValidInventoryQuantity,
} from "../components/inventory/inventoryTypes";
import { useStore } from "../context/StoreContext";
import { useCurrency } from "../hooks/useCurrency";
import {
  fetchProductsByStore,
  fetchStoreMetrics,
  addProductToStore,
  updateProductInStore,
  deleteProductFromStore,
} from "../services/productService";
import {
  fetchCategoriesByStore,
  getCategoryNames,
  type StoreCategory,
} from "../services/categoryService";
import { CreateStoreModal } from "../components/store/CreateStoreModal";

export const InventoryPage: React.FC = () => {
  const { currentStore } = useStore();
  const storeId = currentStore?.id ?? null;
  const { format, fromDisplay, formatInput } = useCurrency();
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "out">("all");
  const [sortBy, setSortBy] = useState<"name" | "stockAsc" | "stockDesc">(
    "name",
  );
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [isCreateStoreOpen, setIsCreateStoreOpen] = useState<boolean>(false);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [newProduct, setNewProduct] = useState<InventoryFormState>(EMPTY_FORM);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Stock metrics for the currently accessed store
  const [metricTotalSkus, setMetricTotalSkus] = useState<number>(0);
  const [metricLowStockCount, setMetricLowStockCount] = useState<number>(0);
  const [metricTotalUnits, setMetricTotalUnits] = useState<number>(0);

  const fetchMetrics = useCallback(async () => {
    if (!storeId) {
      setMetricTotalSkus(0);
      setMetricLowStockCount(0);
      setMetricTotalUnits(0);
      return;
    }
    const metrics = await fetchStoreMetrics(storeId);
    setMetricTotalSkus(metrics.totalSkus);
    setMetricLowStockCount(metrics.lowStockCount);
    setMetricTotalUnits(metrics.totalUnits);
  }, [storeId]);

  const fetchCategories = useCallback(async () => {
    if (!storeId) {
      setCategories([]);
      return;
    }
    const { data } = await fetchCategoriesByStore(storeId);
    setCategories(data);
  }, [storeId]);

  const columns: Column<InventoryItem>[] = [
    {
      header: "SKU",
      key: "sku",
      className: "font-mono font-medium text-ink-secondary",
      accessor: "sku",
    },
    {
      header: "Product Name",
      key: "name",
      className: "font-semibold text-ink-primary",
      accessor: "name",
    },
    {
      header: "Category",
      key: "category",
      accessor: (item) => (
        <Badge variant="neutral" size="sm">
          {item.category}
        </Badge>
      ),
    },
    {
      header: "Price",
      key: "price",
      className: "font-semibold text-ink-primary",
      accessor: (item) => format(item.price),
    },
    {
      header: "Stock Level",
      key: "stock",
      className: "font-bold text-ink-primary",
      accessor: (item) => `${item.stock} units`,
    },
    {
      header: "Status",
      key: "status",
      accessor: (item) => {
        const isOos = item.stock === 0;
        const isLow = item.stock <= item.low_stock_threshold;
        return isOos ? (
          <Badge variant="danger" size="sm" className="gap-1">
            <AlertTriangle size={12} /> Out of Stock
          </Badge>
        ) : isLow ? (
          <Badge variant="warning" size="sm" className="gap-1">
            <AlertTriangle size={12} /> Low Stock
          </Badge>
        ) : (
          <Badge variant="success" size="sm">
            Available
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      key: "actions",
      className: "flex gap-2",
      accessor: (item) => (
        <>
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil size={15} />}
            onClick={() => openEditModal(item)}
          />
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 size={15} />}
            onClick={() => setDeleteProductId(item.id)}
          />
        </>
      ),
    },
  ];

  const [submitting, setSubmitting] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [editId, setEditId] = useState<string>("");
  const [editProduct, setEditProduct] =
    useState<InventoryFormState>(EMPTY_FORM);

  const inventoryRequest = useRef(0);
  const fetchInventory = useCallback(async () => {
    const requestId = ++inventoryRequest.current;
    if (!storeId) {
      setInventory([]);
      setTotalCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, count, error } = await fetchProductsByStore(storeId, {
      page: currentPage,
      pageSize,
      search: searchTerm,
      stockFilter,
      sortBy,
    });
    if (requestId !== inventoryRequest.current) return;

    if (error) {
      console.error("Error fetching store products:", error);
    } else {
      setInventory(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [storeId, currentPage, pageSize, searchTerm, stockFilter, sortBy]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Reset to page 1 whenever searchTerm or pageSize changes
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
  };

  const handleAddProduct = async () => {
    if (
      !currentStore?.id ||
      !newProduct.sku ||
      !newProduct.name ||
      !newProduct.category ||
      !isValidInventoryPrice(newProduct.price) ||
      !isValidInventoryQuantity(newProduct.stock) ||
      !isValidInventoryQuantity(newProduct.low_stock_threshold)
    ) {
      return;
    }

    setSubmitting(true);
    const enteredPrice = parseFloat(newProduct.price) || 0;
    const basePriceIdr = Math.round(fromDisplay(enteredPrice) * 100) / 100;
    const parsedStock = parseInt(newProduct.stock, 10);
    const parsedThreshold = parseInt(newProduct.low_stock_threshold, 10);
    const payload = {
      sku: newProduct.sku.trim(),
      name: newProduct.name.trim(),
      category: newProduct.category,
      price: basePriceIdr,
      stock: Number.isNaN(parsedStock) ? 0 : Math.max(0, parsedStock),
      low_stock_threshold: Number.isNaN(parsedThreshold)
        ? 5
        : Math.max(0, parsedThreshold),
      barcode: newProduct.barcode.trim() || null,
    };

    const { error } = await addProductToStore(currentStore.id, payload);

    setSubmitting(false);

    if (error) {
      console.error("Error adding product to store:", error);
      alert(`Failed to add product: ${error.message}`);
    } else {
      setIsAddOpen(false);
      setNewProduct(EMPTY_FORM);
      fetchInventory();
      fetchMetrics();
    }
  };

  const openEditModal = (item: InventoryItem) => {
    setEditId(item.id);
    setEditProduct({
      sku: item.sku || "",
      name: item.name || "",
      category: item.category || "",
      price: item.price != null ? formatInput(item.price) : "",
      stock: item.stock != null ? String(item.stock) : "",
      low_stock_threshold:
        item.low_stock_threshold != null
          ? String(item.low_stock_threshold)
          : "",
      barcode: item.barcode != null ? String(item.barcode) : "",
    });
    setIsEditOpen(true);
  };

  const handleUpdateProduct = async () => {
    if (
      !editId ||
      !editProduct.sku ||
      !editProduct.name ||
      !editProduct.category ||
      !isValidInventoryPrice(editProduct.price) ||
      !isValidInventoryQuantity(editProduct.stock) ||
      !isValidInventoryQuantity(editProduct.low_stock_threshold)
    ) {
      return;
    }

    setSubmitting(true);
    const enteredPrice = parseFloat(editProduct.price) || 0;
    const basePriceIdr = Math.round(fromDisplay(enteredPrice) * 100) / 100;
    const parsedStock = parseInt(editProduct.stock, 10);
    const parsedThreshold = parseInt(editProduct.low_stock_threshold, 10);
    const payload = {
      sku: editProduct.sku.trim(),
      name: editProduct.name.trim(),
      category: editProduct.category,
      price: basePriceIdr,
      stock: Number.isNaN(parsedStock) ? 0 : Math.max(0, parsedStock),
      low_stock_threshold: Number.isNaN(parsedThreshold)
        ? 5
        : Math.max(0, parsedThreshold),
      barcode: editProduct.barcode.trim() || null,
    };

    const { error } = await updateProductInStore(
      editId,
      payload,
      storeId ?? undefined,
    );

    setSubmitting(false);

    if (error) {
      console.error("Error updating product:", error);
      alert(`Failed to update product: ${error.message}`);
    } else {
      setIsEditOpen(false);
      setEditProduct(EMPTY_FORM);
      setEditId("");
      fetchInventory();
      fetchMetrics();
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setDeleteSubmitting(true);
    const { error } = await deleteProductFromStore(id, storeId ?? undefined);
    setDeleteSubmitting(false);

    if (error) {
      console.error("Error deleting product:", error);
      alert(`Failed to delete product: ${error.message}`);
    } else {
      setDeleteProductId(null);
      fetchInventory();
      fetchMetrics();
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // If no store is selected or set up yet
  if (!currentStore) {
    return (
      <div className="flex-1 p-6 bg-canvas overflow-y-auto flex items-center justify-center">
        <Card className="max-w-md w-full text-center space-y-4 py-8">
          <div className="w-14 h-14 bg-brand-tint text-brand-tintText rounded-sm flex items-center justify-center mx-auto shadow-inner">
            <Store size={28} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink-primary">
              No Store Selected
            </h2>
            <p className="text-xs text-ink-secondary mt-1 max-w-sm mx-auto">
              Please set up or select a store to start managing products,
              prices, and stock inventory.
            </p>
          </div>
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => setIsCreateStoreOpen(true)}
            className="mx-auto"
          >
            Set Up Your Store
          </Button>

          <CreateStoreModal
            isOpen={isCreateStoreOpen}
            onClose={() => setIsCreateStoreOpen(false)}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 sm:p-6 bg-canvas overflow-y-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary tracking-tight">
              Inventory & Stock
            </h1>
            <Badge
              variant="primary"
              size="sm"
              className="hidden sm:inline-flex"
            >
              {currentStore.name}
            </Badge>
          </div>
          <p className="text-xs text-ink-secondary mt-1">
            Displaying products for store:{" "}
            <span className="font-semibold text-ink-primary">
              {currentStore.name}
            </span>{" "}
            ({currentStore.branch_code || "MAIN-01"})
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus size={16} />}
          onClick={() => setIsAddOpen(true)}
        >
          Add Product
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-sm bg-brand-tint text-brand-tintText flex items-center justify-center shrink-0">
            <Package size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-ink-secondary">
              Total SKUs ({currentStore.name})
            </span>
            <p className="text-2xl font-extrabold text-ink-primary font-mono">
              {metricTotalSkus}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-sm bg-status-warningBg text-status-warningText flex items-center justify-center shrink-0">
            <AlertTriangle size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-ink-secondary">
              Low Stock Alerts
            </span>
            <p className="text-2xl font-extrabold text-status-warningText font-mono">
              {metricLowStockCount}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-sm bg-status-successBg text-status-successText flex items-center justify-center shrink-0">
            <Package size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-ink-secondary">
              Total Units in Stock
            </span>
            <p className="text-2xl font-extrabold text-ink-primary font-mono">
              {metricTotalUnits}
            </p>
          </div>
        </Card>
      </div>

      {/* Table Card */}
      <Card className="space-y-4">
        <div className="grid grid-cols-1 gap-3 border-b border-divider pb-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,24rem)_minmax(10rem,13rem)_minmax(10rem,13rem)] lg:items-end">
          <div className="w-full sm:col-span-2 lg:col-span-1">
            <Input
              placeholder={`Search in ${currentStore.name}...`}
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              icon={<Search size={15} />}
            />
          </div>
          <label className="block space-y-1">
            <span className="block text-xs font-semibold text-ink-secondary">
              Stock
            </span>
            <select
              aria-label="Filter by stock"
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as typeof stockFilter);
                setCurrentPage(1);
              }}
              className="w-full rounded-sm border border-divider bg-surface px-3.5 py-2.5 text-sm text-ink-primary"
            >
              <option value="all">All stock</option>
              <option value="out">Out of stock</option>
              <option value="in">In stock (including low stock)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="block text-xs font-semibold text-ink-secondary">
              Sort
            </span>
            <select
              aria-label="Sort inventory"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setCurrentPage(1);
              }}
              className="w-full rounded-sm border border-divider bg-surface px-3.5 py-2.5 text-sm text-ink-primary"
            >
              <option value="name">Name A–Z</option>
              <option value="stockAsc">Stock: low to high</option>
              <option value="stockDesc">Stock: high to low</option>
            </select>
          </label>
        </div>

        <div className="space-y-3 md:hidden">
          {loading ? (
            <p className="py-8 text-center text-sm text-ink-secondary">
              Loading...
            </p>
          ) : inventory.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-secondary">
              No products found in {currentStore.name}
            </p>
          ) : (
            inventory.map((item) => (
              <article
                key={item.id}
                className="rounded-sm border border-divider bg-surface p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-primary break-words">
                      {item.name}
                    </p>
                    <p className="text-xs font-mono text-ink-secondary break-all">
                      {item.sku}
                    </p>
                  </div>
                  <Badge
                    variant={
                      item.stock === 0
                        ? "danger"
                        : item.stock <= item.low_stock_threshold
                          ? "warning"
                          : "success"
                    }
                    size="sm"
                  >
                    {item.stock === 0
                      ? "Out of Stock"
                      : item.stock <= item.low_stock_threshold
                        ? "Low Stock"
                        : "Available"}
                  </Badge>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-ink-secondary">Category</dt>
                    <dd className="font-medium text-ink-primary break-words">
                      {item.category}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Price</dt>
                    <dd className="font-medium text-ink-primary">
                      {format(item.price)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Stock Level</dt>
                    <dd className="font-bold text-ink-primary">
                      {item.stock} units
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Pencil size={15} />}
                    onClick={() => openEditModal(item)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    icon={<Trash2 size={15} />}
                    onClick={() => setDeleteProductId(item.id)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            ))
          )}
        </div>
        <Table
          className="hidden md:block"
          data={inventory}
          columns={columns}
          loading={loading}
          emptyMessage={`No products found in ${currentStore.name}`}
          pagination={{
            currentPage,
            totalPages,
            totalItems: totalCount,
            pageSize,
            pageSizeOptions: [10, 20, 50],
            onPageChange: (p) => setCurrentPage(p),
            onPageSizeChange: handlePageSizeChange,
            disabled: loading,
          }}
        />
      </Card>

      {/* Add Product Modal */}
      <InventoryFormModal
        isOpen={isAddOpen}
        title={`Add Product to ${currentStore.name}`}
        submitLabel="Confirm Add"
        submittingText="Adding..."
        formData={newProduct}
        submitting={submitting}
        categories={getCategoryNames(categories)}
        onClose={() => {
          setIsAddOpen(false);
          setNewProduct(EMPTY_FORM);
        }}
        onSubmit={handleAddProduct}
        onChangeField={(field, val) =>
          setNewProduct((prev) => ({ ...prev, [field]: val }))
        }
      />

      <ConfirmationModal
        isOpen={deleteProductId !== null}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmLabel="Delete Product"
        loading={deleteSubmitting}
        onClose={() => {
          if (!deleteSubmitting) setDeleteProductId(null);
        }}
        onConfirm={async () => {
          if (deleteProductId) await handleDeleteProduct(deleteProductId);
        }}
      />

      {/* Edit Product Modal */}
      <InventoryFormModal
        isOpen={isEditOpen}
        title={`Edit ${editProduct.name}`}
        submitLabel="Save Changes"
        submittingText="Saving..."
        formData={editProduct}
        submitting={submitting}
        categories={getCategoryNames(categories)}
        onClose={() => {
          setIsEditOpen(false);
          setEditProduct(EMPTY_FORM);
          setEditId("");
        }}
        onSubmit={handleUpdateProduct}
        onChangeField={(field, val) =>
          setEditProduct((prev) => ({ ...prev, [field]: val }))
        }
      />
    </div>
  );
};
