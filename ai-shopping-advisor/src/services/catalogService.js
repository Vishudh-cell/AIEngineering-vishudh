import { CURRENCY, products } from "../data/productsData.js";

/**
 * Safely extracts numeric RAM capacity in GB from strings such as "16GB".
 * Returns null if the product has no RAM field or an unparseable value.
 */
export function parseRamGB(ramValue) {
  if (typeof ramValue !== "string") {
    return null;
  }
  const match = ramValue.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  if (!match) {
    return null;
  }
  const numeric = Number(match[1]);
  return Number.isFinite(numeric) ? numeric : null;
}

function formatProductWithStock(product) {
  return {
    ...product,
    currency: CURRENCY,
    inStock: product.stock > 0,
    availability: product.stock > 0 ? "In stock" : "Out of stock",
  };
}

/**
 * Searches for a product by name (case-insensitive exact match first, then partial).
 */
export function searchProduct(rawName, catalog = products) {
  const query = typeof rawName === "string" ? rawName.trim().toLowerCase() : "";
  if (!query) {
    return {
      found: false,
      productName: "",
      message: "Product name must be a non-empty string.",
    };
  }

  const exactMatch = catalog.find((p) => p.name.toLowerCase() === query);
  if (exactMatch) {
    return {
      found: true,
      currency: CURRENCY,
      product: formatProductWithStock(exactMatch),
    };
  }

  const partialMatches = catalog.filter((p) =>
    p.name.toLowerCase().includes(query)
  );

  if (partialMatches.length === 1) {
    return {
      found: true,
      currency: CURRENCY,
      product: formatProductWithStock(partialMatches[0]),
    };
  }

  if (partialMatches.length > 1) {
    return {
      found: true,
      multipleMatches: true,
      currency: CURRENCY,
      products: partialMatches.map(formatProductWithStock),
    };
  }

  return {
    found: false,
    productName: rawName.trim(),
    message: `No product found matching '${rawName.trim()}'.`,
  };
}

/**
 * Filters products by category, inclusive maxPrice, and optional minRamGB.
 * Returns matching products including stock metadata.
 */
export function filterProducts(
  { category, maxPrice, minRamGB } = {},
  catalog = products
) {
  const normalizedCategory =
    typeof category === "string" ? category.trim().toLowerCase() : "";

  if (!normalizedCategory) {
    return {
      currency: CURRENCY,
      count: 0,
      products: [],
      message: "Category must be a non-empty string.",
    };
  }

  const matching = catalog.filter((product) => {
    if (product.category.toLowerCase() !== normalizedCategory) {
      return false;
    }

    if (
      typeof maxPrice === "number" &&
      Number.isFinite(maxPrice) &&
      product.price > maxPrice
    ) {
      return false;
    }

    if (typeof minRamGB === "number" && Number.isFinite(minRamGB)) {
      const ramGB = parseRamGB(product.ram);
      if (ramGB === null || ramGB < minRamGB) {
        return false;
      }
    }

    return true;
  });

  return {
    currency: CURRENCY,
    filters: {
      category: normalizedCategory,
      ...(maxPrice !== undefined ? { maxPrice } : {}),
      ...(minRamGB !== undefined ? { minRamGB } : {}),
    },
    count: matching.length,
    products: matching.map(formatProductWithStock),
  };
}

/**
 * Checks stock availability for a product by name.
 */
export function checkStock(rawName, catalog = products) {
  const result = searchProduct(rawName, catalog);

  if (!result.found) {
    return {
      found: false,
      productName: typeof rawName === "string" ? rawName.trim() : "",
      message: result.message,
    };
  }

  if (result.multipleMatches) {
    return {
      found: true,
      multipleMatches: true,
      products: result.products.map((p) => ({
        name: p.name,
        stock: p.stock,
        inStock: p.inStock,
        availability: p.availability,
      })),
    };
  }

  const { product } = result;
  return {
    found: true,
    name: product.name,
    stock: product.stock,
    inStock: product.inStock,
    availability: product.availability,
  };
}

/**
 * Bonus: Calculates combined cost of selected products and quantities,
 * verifies stock for each item, and compares against an optional maxBudget.
 */
export function calculateBundleCost(
  { items, maxBudget } = {},
  catalog = products
) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      valid: false,
      message: "At least one product item is required.",
    };
  }

  const lineItems = [];
  const missingProducts = [];
  const insufficientStockItems = [];
  let totalCost = 0;

  for (const entry of items) {
    const lookup = searchProduct(entry.productName, catalog);
    if (!lookup.found || lookup.multipleMatches) {
      missingProducts.push(entry.productName);
      continue;
    }

    const { product } = lookup;
    const quantity = entry.quantity ?? 1;
    const subtotal = product.price * quantity;
    totalCost += subtotal;

    const hasEnoughStock = product.stock >= quantity;
    if (!hasEnoughStock) {
      insufficientStockItems.push({
        name: product.name,
        requestedQuantity: quantity,
        availableStock: product.stock,
      });
    }

    lineItems.push({
      name: product.name,
      unitPrice: product.price,
      quantity,
      subtotal,
      availableStock: product.stock,
      hasEnoughStock,
    });
  }

  const response = {
    valid: missingProducts.length === 0,
    currency: CURRENCY,
    lineItems,
    totalCost,
    missingProducts,
    insufficientStockItems,
    allItemsInStock:
      missingProducts.length === 0 && insufficientStockItems.length === 0,
  };

  if (typeof maxBudget === "number" && Number.isFinite(maxBudget)) {
    const remainingBudget = maxBudget - totalCost;
    response.maxBudget = maxBudget;
    response.withinBudget = remainingBudget >= 0;
    response.remainingBudget = remainingBudget;
    response.exceedsBudgetBy =
      remainingBudget < 0 ? Math.abs(remainingBudget) : 0;
  }

  return response;
}
