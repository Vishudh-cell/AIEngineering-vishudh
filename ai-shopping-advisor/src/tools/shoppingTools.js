import { tool } from "langchain";
import { z } from "zod";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  searchProduct,
} from "../services/catalogService.js";

export const searchProductTool = tool(
  async ({ productName }) => {
    console.log(
      `[Tool: search_product] Input: ${JSON.stringify({ productName })}`
    );
    return JSON.stringify(searchProduct(productName));
  },
  {
    name: "search_product",
    description:
      "Retrieve details (category, price in INR, stock, RAM) for a specific product in our internal store catalogue by product name.",
    schema: z.object({
      productName: z
        .string()
        .trim()
        .min(1, "Product name cannot be empty.")
        .describe("The name (or partial name) of the store product to look up."),
    }),
  }
);

export const filterProductsTool = tool(
  async ({ category, maxPrice, minRamGB }) => {
    console.log(
      `[Tool: filter_products] Input: ${JSON.stringify({
        category,
        maxPrice,
        minRamGB,
      })}`
    );
    return JSON.stringify(filterProducts({ category, maxPrice, minRamGB }));
  },
  {
    name: "filter_products",
    description:
      "Filter internal store products by category (e.g., 'laptop', 'accessories'), optional inclusive maxPrice in INR, and optional minRamGB. Returns matching products including stock counts.",
    schema: z.object({
      category: z
        .string()
        .trim()
        .min(1, "Category cannot be empty.")
        .describe("Product category such as 'laptop' or 'accessories'."),
      maxPrice: z
        .number()
        .finite("maxPrice must be finite.")
        .nonnegative("maxPrice cannot be negative.")
        .optional()
        .describe("Optional inclusive maximum price in INR."),
      minRamGB: z
        .number()
        .finite("minRamGB must be finite.")
        .positive("minRamGB must be positive.")
        .optional()
        .describe(
          "Optional minimum RAM capacity in GB (e.g., 8 or 16). Products without RAM metadata are excluded when set."
        ),
    }),
  }
);

export const checkStockTool = tool(
  async ({ productName }) => {
    console.log(
      `[Tool: check_stock] Input: ${JSON.stringify({ productName })}`
    );
    return JSON.stringify(checkStock(productName));
  },
  {
    name: "check_stock",
    description:
      "Check current internal store stock availability for a specific product by name.",
    schema: z.object({
      productName: z
        .string()
        .trim()
        .min(1, "Product name cannot be empty.")
        .describe("The store product name to check stock for."),
    }),
  }
);

export const calculateBundleCostTool = tool(
  async ({ items, maxBudget }) => {
    console.log(
      `[Tool: calculate_bundle_cost] Input: ${JSON.stringify({
        items,
        maxBudget,
      })}`
    );
    return JSON.stringify(calculateBundleCost({ items, maxBudget }));
  },
  {
    name: "calculate_bundle_cost",
    description:
      "Calculate the deterministic combined price in INR and stock sufficiency for a bundle of selected store products and quantities, with an optional maxBudget comparison.",
    schema: z.object({
      items: z
        .array(
          z.object({
            productName: z
              .string()
              .trim()
              .min(1, "Product name cannot be empty."),
            quantity: z
              .number()
              .int("Quantity must be an integer.")
              .positive("Quantity must be at least 1.")
              .default(1),
          })
        )
        .min(1, "At least one item is required."),
      maxBudget: z
        .number()
        .finite("maxBudget must be finite.")
        .nonnegative("maxBudget cannot be negative.")
        .optional()
        .describe("Optional total budget in INR to compare against."),
    }),
  }
);

export const customShoppingTools = [
  searchProductTool,
  filterProductsTool,
  checkStockTool,
  calculateBundleCostTool,
];
