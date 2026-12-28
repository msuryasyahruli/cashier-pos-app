export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
  barcode: string | number | null;
}

export interface InventoryFormState {
  sku: string;
  name: string;
  category: string;
  price: string;
  stock: string;
  low_stock_threshold: string;
  barcode: string;
}

export const EMPTY_FORM: InventoryFormState = {
  sku: "",
  name: "",
  category: "",
  price: "",
  stock: "",
  low_stock_threshold: "",
  barcode: "",
};

export const isValidInventoryPrice = (value: string) =>
  value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
export const isValidInventoryQuantity = (value: string) =>
  value === "" || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
