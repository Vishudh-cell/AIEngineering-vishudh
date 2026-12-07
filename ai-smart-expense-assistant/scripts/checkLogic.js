import {
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
} from "../src/services/expenseCalculator.js";

console.log("Total:", calculateTotalExpenses());
console.log("Food:", calculateCategoryExpenses("food"));
console.log("Rent (unknown):", calculateCategoryExpenses("rent"));
console.log("Breakdown:", calculateExpenseBreakdown());
console.log("Budget Status:", calculateBudgetStatus());
console.log(
  "Budget Status with proposed INR 8,000:",
  calculateBudgetStatus({ proposedAmount: 8000 })
);
