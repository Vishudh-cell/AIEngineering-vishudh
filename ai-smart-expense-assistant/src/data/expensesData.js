export const INITIAL_EXPENSES = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];

export const MONTHLY_BUDGET = 20000;
export const CURRENCY = "INR";

// In-memory store initialized from starter data; resets on server restart.
const expensesStore = INITIAL_EXPENSES.map((item) => ({ ...item }));

export function getExpensesStore() {
  return expensesStore;
}

export function resetExpensesStore() {
  expensesStore.length = 0;
  for (const item of INITIAL_EXPENSES) {
    expensesStore.push({ ...item });
  }
}

export function appendExpenseToStore({ category, amount }) {
  const nextId =
    expensesStore.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
  const newExpense = {
    id: nextId,
    category: category.trim().toLowerCase(),
    amount,
  };
  expensesStore.push(newExpense);
  return newExpense;
}
