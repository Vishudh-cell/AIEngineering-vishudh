import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { createApp } from "../src/app.js";
import { resetExpensesStore } from "../src/data/expensesData.js";
import {
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
} from "../src/services/expenseCalculator.js";
import {
  addExpenseTool,
  getBudgetStatusTool,
  getCategoryExpensesTool,
  getExpenseBreakdownTool,
  getTotalExpensesTool,
  runWithMutationAuthorization,
} from "../src/tools/expenseTools.js";

describe("Deterministic expense calculations", () => {
  it("matches all reference totals for the starter dataset", () => {
    const total = calculateTotalExpenses();
    assert.equal(total.totalExpenses, 13500);
    assert.equal(total.transactionCount, 10);

    assert.equal(calculateCategoryExpenses("food").totalExpenses, 2200);
    assert.equal(calculateCategoryExpenses("TRAVEL").totalExpenses, 1800);
    assert.equal(calculateCategoryExpenses("shopping").totalExpenses, 5500);
    assert.equal(calculateCategoryExpenses("entertainment").totalExpenses, 2200);
    assert.equal(calculateCategoryExpenses("utilities").totalExpenses, 1800);

    const breakdown = calculateExpenseBreakdown();
    assert.deepEqual(breakdown.highestCategory, {
      category: "shopping",
      amount: 5500,
    });

    const budget = calculateBudgetStatus();
    assert.equal(budget.monthlyBudget, 20000);
    assert.equal(budget.totalExpenses, 13500);
    assert.equal(budget.remainingBudget, 6500);
    assert.equal(budget.isOverBudget, false);
  });

  it("handles proposed purchases deterministically", () => {
    const over = calculateBudgetStatus({ proposedAmount: 8000 });
    assert.equal(over.withinBudgetForProposed, false);
    assert.equal(over.proposedExceedsBudgetBy, 1500);

    const within = calculateBudgetStatus({ proposedAmount: 5000 });
    assert.equal(within.withinBudgetForProposed, true);
    assert.equal(within.projectedRemainingAfterProposed, 1500);
  });

  it("handles unknown categories, empty data, and over-budget edge cases", () => {
    const rent = calculateCategoryExpenses("rent");
    assert.equal(rent.found, false);
    assert.match(rent.message, /No recorded expenses/);

    assert.equal(calculateTotalExpenses([]).totalExpenses, 0);
    assert.equal(calculateExpenseBreakdown([]).highestCategory, null);

    const exceeded = calculateBudgetStatus({}, [{ id: 1, category: "x", amount: 25000 }], 20000);
    assert.equal(exceeded.isOverBudget, true);
    assert.equal(exceeded.exceededBy, 5000);
  });
});

describe("LangChain expense tools & Zod validation", () => {
  it("invokes all four read-only tools cleanly", async () => {
    const total = JSON.parse(await getTotalExpensesTool.invoke({}));
    assert.equal(total.totalExpenses, 13500);

    const food = JSON.parse(
      await getCategoryExpensesTool.invoke({ category: "food" })
    );
    assert.equal(food.totalExpenses, 2200);

    const breakdown = JSON.parse(await getExpenseBreakdownTool.invoke({}));
    assert.equal(breakdown.highestCategory.category, "shopping");

    const budget = JSON.parse(
      await getBudgetStatusTool.invoke({ proposedAmount: 8000 })
    );
    assert.equal(budget.proposedExceedsBudgetBy, 1500);
  });

  it("blocks add_expense without explicit authorization and allows it when authorized", async () => {
    resetExpensesStore();

    const blocked = JSON.parse(
      await addExpenseTool.invoke({ category: "books", amount: 500 })
    );
    assert.equal(blocked.added, false);
    assert.equal(blocked.authorized, false);
    assert.equal(calculateTotalExpenses().totalExpenses, 13500);

    const allowed = JSON.parse(
      await runWithMutationAuthorization(true, () =>
        addExpenseTool.invoke({ category: "books", amount: 500 })
      )
    );
    assert.equal(allowed.added, true);
    assert.equal(allowed.authorized, true);
    assert.match(allowed.note, /reset when the server restarts/i);
    assert.equal(calculateTotalExpenses().totalExpenses, 14000);

    await assert.rejects(
      () => addExpenseTool.invoke({ category: "books", amount: -100 }),
      /greater than zero|validation/i
    );

    resetExpensesStore();
  });
});

describe("POST /expenses/chat", () => {
  let server;
  let baseUrl;
  let invokeCalls = [];
  let nextHandler;

  const mockAgent = {
    async invoke(input) {
      invokeCalls.push(input);
      return nextHandler(input);
    },
  };

  before(async () => {
    const app = createApp({ agent: mockAgent });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("returns 200 with only final natural-language response", async () => {
    invokeCalls = [];
    const expectedText =
      "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500.";

    nextHandler = async () => ({
      messages: [
        new HumanMessage("Where am I spending the most money?"),
        new AIMessage({
          content: "",
          tool_calls: [{ id: "1", name: "get_expense_breakdown", args: {} }],
        }),
        new ToolMessage({ content: "{}", tool_call_id: "1" }),
        new AIMessage(expectedText),
      ],
    });

    const res = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Where am I spending the most money and how much budget is left?",
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { response: expectedText });
    assert.equal(invokeCalls.length, 1);
  });

  it("returns 400 for missing, empty, or invalid allowMutations", async () => {
    invokeCalls = [];

    for (const payload of [
      {},
      { prompt: "   " },
      { prompt: 123 },
      { prompt: "Add expense", allowMutations: "yes" },
    ]) {
      const res = await fetch(`${baseUrl}/expenses/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
    }

    assert.equal(invokeCalls.length, 0);
  });

  it("returns 400 for malformed JSON", async () => {
    invokeCalls = [];

    const res = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    assert.equal(res.status, 400);
    assert.equal(invokeCalls.length, 0);
  });

  it("returns 502 on upstream agent error or empty response", async () => {
    nextHandler = async () => {
      throw new Error("Upstream failure");
    };

    const errRes = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "How much have I spent?" }),
    });
    assert.equal(errRes.status, 502);

    nextHandler = async () => ({ messages: [new AIMessage("  ")] });
    const emptyRes = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "How much have I spent?" }),
    });
    assert.equal(emptyRes.status, 502);
  });
});
