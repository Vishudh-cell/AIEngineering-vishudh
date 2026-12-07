import { CURRENCY, MONTHLY_BUDGET, getExpensesStore } from "../data/expensesData.js";

/**
 * Calculates total expenditure across all recorded expenses.
 */
export function calculateTotalExpenses(expenseList = getExpensesStore()) {
  const totalExpenses = expenseList.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: CURRENCY,
    totalExpenses,
    transactionCount: expenseList.length,
  };
}

/**
 * Calculates total expenditure for a single category (case-insensitive).
 * Returns a consistent not-found structure when no records match.
 */
export function calculateCategoryExpenses(
  rawCategory,
  expenseList = getExpensesStore()
) {
  const normalizedCategory =
    typeof rawCategory === "string" ? rawCategory.trim().toLowerCase() : "";

  if (!normalizedCategory) {
    return {
      found: false,
      currency: CURRENCY,
      category: "",
      message: "Category must be a non-empty string.",
    };
  }

  const matching = expenseList.filter(
    (item) => item.category.toLowerCase() === normalizedCategory
  );

  if (matching.length === 0) {
    return {
      found: false,
      currency: CURRENCY,
      category: normalizedCategory,
      message: `No recorded expenses found for category '${normalizedCategory}'.`,
    };
  }

  const totalExpenses = matching.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    currency: CURRENCY,
    category: normalizedCategory,
    totalExpenses,
    transactionCount: matching.length,
  };
}

/**
 * Groups expenses by category (accumulating amounts, not counting records)
 * and identifies the highest spending category.
 */
export function calculateExpenseBreakdown(expenseList = getExpensesStore()) {
  const totalExpenses = expenseList.reduce((sum, item) => sum + item.amount, 0);

  const groupedMap = expenseList.reduce((acc, item) => {
    const key = item.category.toLowerCase();
    acc.set(key, (acc.get(key) || 0) + item.amount);
    return acc;
  }, new Map());

  const categories = Array.from(groupedMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentageOfTotal:
        totalExpenses > 0
          ? Number(((amount / totalExpenses) * 100).toFixed(2))
          : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const highestCategory =
    categories.length > 0
      ? { category: categories[0].category, amount: categories[0].amount }
      : null;

  return {
    currency: CURRENCY,
    totalExpenses,
    categories,
    highestCategory,
  };
}

/**
 * Calculates monthly budget, total spent, remaining balance, and optional
 * proposed-purchase impact using deterministic JavaScript arithmetic.
 */
export function calculateBudgetStatus(
  { proposedAmount } = {},
  expenseList = getExpensesStore(),
  budget = MONTHLY_BUDGET
) {
  const totalExpenses = expenseList.reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = budget - totalExpenses;

  const status = {
    currency: CURRENCY,
    monthlyBudget: budget,
    totalExpenses,
    remainingBudget,
    isOverBudget: remainingBudget < 0,
    exceededBy: remainingBudget < 0 ? Math.abs(remainingBudget) : 0,
  };

  if (typeof proposedAmount === "number" && Number.isFinite(proposedAmount)) {
    const projectedRemaining = remainingBudget - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.withinBudgetForProposed = projectedRemaining >= 0;
    status.projectedRemainingAfterProposed = projectedRemaining;
    status.proposedExceedsBudgetBy =
      projectedRemaining < 0 ? Math.abs(projectedRemaining) : 0;
  }

  return status;
}
