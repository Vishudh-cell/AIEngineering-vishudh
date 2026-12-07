import { AsyncLocalStorage } from "node:async_hooks";
import { tool } from "langchain";
import { z } from "zod";
import { appendExpenseToStore } from "../data/expensesData.js";
import {
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
} from "../services/expenseCalculator.js";

const mutationAuthStorage = new AsyncLocalStorage();

/**
 * Runs a callback with explicit per-request authorization state for mutating tools.
 */
export function runWithMutationAuthorization(allowMutations, fn) {
  return mutationAuthStorage.run({ allowMutations: Boolean(allowMutations) }, fn);
}

export function isMutationAuthorized() {
  return mutationAuthStorage.getStore()?.allowMutations === true;
}

export const getTotalExpensesTool = tool(
  async (input) => {
    console.log("[Tool: get_total_expenses] Input:", JSON.stringify(input));
    return JSON.stringify(calculateTotalExpenses());
  },
  {
    name: "get_total_expenses",
    description:
      "Calculate the total expenditure in INR across all recorded expenses for the month.",
    schema: z.object({}),
  }
);

export const getCategoryExpensesTool = tool(
  async ({ category }) => {
    console.log(
      `[Tool: get_category_expenses] Input: ${JSON.stringify({ category })}`
    );
    return JSON.stringify(calculateCategoryExpenses(category));
  },
  {
    name: "get_category_expenses",
    description:
      "Calculate total expenditure in INR for a specific expense category (e.g., food, travel, shopping, entertainment, utilities), or report if the category has no recorded expenses.",
    schema: z.object({
      category: z
        .string()
        .trim()
        .min(1, "Category cannot be empty.")
        .describe("The expense category name to look up."),
    }),
  }
);

export const getExpenseBreakdownTool = tool(
  async (input) => {
    console.log("[Tool: get_expense_breakdown] Input:", JSON.stringify(input));
    return JSON.stringify(calculateExpenseBreakdown());
  },
  {
    name: "get_expense_breakdown",
    description:
      "Group all expenses by category in INR, sorted from highest to lowest spend, and identify the highest spending category.",
    schema: z.object({}),
  }
);

export const getBudgetStatusTool = tool(
  async (input) => {
    console.log("[Tool: get_budget_status] Input:", JSON.stringify(input));
    return JSON.stringify(
      calculateBudgetStatus({ proposedAmount: input?.proposedAmount })
    );
  },
  {
    name: "get_budget_status",
    description:
      "Get the monthly budget, total spent, and remaining balance in INR. Optionally pass proposedAmount (a positive number) to check whether a new purchase fits within the remaining budget and by how much it would exceed it.",
    schema: z.object({
      proposedAmount: z
        .number()
        .finite()
        .positive()
        .optional()
        .describe(
          "Optional proposed additional purchase amount in INR to evaluate against the remaining budget."
        ),
    }),
  }
);

export const addExpenseTool = tool(
  async ({ category, amount }) => {
    console.log(
      `[Tool: add_expense] Input: ${JSON.stringify({ category, amount })}`
    );

    if (!isMutationAuthorized()) {
      return JSON.stringify({
        added: false,
        authorized: false,
        message:
          "Cannot modify expenses: explicit user authorization (allowMutations: true) is required in the request.",
      });
    }

    const expense = appendExpenseToStore({ category, amount });
    return JSON.stringify({
      added: true,
      authorized: true,
      currency: "INR",
      expense,
      note: "Recorded in memory only; changes will reset when the server restarts.",
    });
  },
  {
    name: "add_expense",
    description:
      "Bonus tool: Add a new expense record in INR to the in-memory monthly list. Requires explicit user authorization in application logic; changes reset when the server restarts.",
    schema: z.object({
      category: z
        .string()
        .trim()
        .min(1, "Category cannot be empty.")
        .describe("Expense category (e.g., food, travel, shopping)."),
      amount: z
        .number()
        .finite("Amount must be finite.")
        .positive("Amount must be greater than zero.")
        .describe("Positive expense amount in INR."),
    }),
  }
);

export const expenseTools = [
  getTotalExpensesTool,
  getCategoryExpensesTool,
  getExpenseBreakdownTool,
  getBudgetStatusTool,
  addExpenseTool,
];
