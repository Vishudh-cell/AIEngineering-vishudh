import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { createApp } from "../src/app.js";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  parseRamGB,
  searchProduct,
} from "../src/services/catalogService.js";
import {
  calculateBundleCostTool,
  checkStockTool,
  filterProductsTool,
  searchProductTool,
} from "../src/tools/shoppingTools.js";

describe("Deterministic catalog business logic", () => {
  it("parses RAM strings safely and returns null for accessories", () => {
    assert.equal(parseRamGB("16GB"), 16);
    assert.equal(parseRamGB(" 8 gb "), 8);
    assert.equal(parseRamGB(undefined), null);
  });

  it("looks up existing and unknown products", () => {
    const mac = searchProduct("macbook air");
    assert.equal(mac.found, true);
    assert.equal(mac.product.price, 90000);
    assert.equal(mac.product.inStock, true);

    const unknown = searchProduct("Quantum Laptop");
    assert.equal(unknown.found, false);
  });

  it("filters by category, inclusive maxPrice, and minRamGB with stock metadata", () => {
    const under60k = filterProducts({ category: "laptop", maxPrice: 60000 });
    assert.equal(under60k.count, 3);
    assert.deepEqual(
      under60k.products.map((p) => p.name),
      ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]
    );

    const ram16Under60k = filterProducts({
      category: "laptop",
      maxPrice: 60000,
      minRamGB: 16,
    });
    assert.equal(ram16Under60k.count, 2);
    const dell = ram16Under60k.products.find((p) => p.name === "Dell Inspiron");
    const asus = ram16Under60k.products.find((p) => p.name === "ASUS Vivobook");
    assert.equal(dell.inStock, false);
    assert.equal(asus.inStock, true);

    // Accessories have no RAM field, so minRamGB excludes them cleanly
    const accessoriesWithRam = filterProducts({
      category: "accessories",
      minRamGB: 8,
    });
    assert.equal(accessoriesWithRam.count, 0);

    // Unavailable RAM requirement
    const ram64 = filterProducts({ category: "laptop", minRamGB: 64 });
    assert.equal(ram64.count, 0);
  });

  it("checks stock accurately including zero-stock items", () => {
    const dell = checkStock("Dell Inspiron");
    assert.equal(dell.found, true);
    assert.equal(dell.stock, 0);
    assert.equal(dell.inStock, false);
    assert.equal(dell.availability, "Out of stock");
  });

  it("calculates combined bundle cost, stock sufficiency, and budget comparison", () => {
    const bundle = calculateBundleCost({
      items: [
        { productName: "ASUS Vivobook", quantity: 1 },
        { productName: "Logitech Mouse", quantity: 1 },
        { productName: "Mechanical Keyboard", quantity: 1 },
      ],
      maxBudget: 60000,
    });

    assert.equal(bundle.valid, true);
    assert.equal(bundle.totalCost, 60000);
    assert.equal(bundle.withinBudget, true);
    assert.equal(bundle.remainingBudget, 0);
    assert.equal(bundle.allItemsInStock, true);
  });
});

describe("Custom shopping tools & Zod schemas", () => {
  it("invokes all four custom tools with valid inputs", async () => {
    const mac = JSON.parse(
      await searchProductTool.invoke({ productName: "MacBook Air" })
    );
    assert.equal(mac.product.price, 90000);

    const filtered = JSON.parse(
      await filterProductsTool.invoke({
        category: "laptop",
        maxPrice: 60000,
        minRamGB: 16,
      })
    );
    assert.equal(filtered.count, 2);

    const stock = JSON.parse(
      await checkStockTool.invoke({ productName: "Dell Inspiron" })
    );
    assert.equal(stock.inStock, false);

    const bundle = JSON.parse(
      await calculateBundleCostTool.invoke({
        items: [
          { productName: "ASUS Vivobook", quantity: 1 },
          { productName: "Logitech Mouse", quantity: 1 },
        ],
        maxBudget: 60000,
      })
    );
    assert.equal(bundle.totalCost, 56500);
    assert.equal(bundle.withinBudget, true);
  });

  it("rejects invalid arguments via Zod schemas", async () => {
    await assert.rejects(
      () => filterProductsTool.invoke({ category: "laptop", maxPrice: -500 }),
      /negative|validation/i
    );
    await assert.rejects(
      () => searchProductTool.invoke({ productName: "   " }),
      /empty|validation/i
    );
    await assert.rejects(
      () =>
        calculateBundleCostTool.invoke({
          items: [{ productName: "ASUS Vivobook", quantity: 0 }],
        }),
      /at least 1|validation/i
    );
  });
});

describe("POST /shopping/chat", () => {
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

  it("returns 200 with only final assistant text", async () => {
    invokeCalls = [];
    const expectedText =
      "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock.";

    nextHandler = async () => ({
      messages: [
        new HumanMessage("Laptop within 60000 with 16GB RAM?"),
        new AIMessage({
          content: "",
          tool_calls: [{ id: "1", name: "filter_products", args: { category: "laptop", maxPrice: 60000, minRamGB: 16 } }],
        }),
        new ToolMessage({ content: "{}", tool_call_id: "1" }),
        new AIMessage(expectedText),
      ],
    });

    const res = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt:
          "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?",
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { response: expectedText });
    assert.equal(invokeCalls.length, 1);
  });

  it("returns 400 for missing, empty, or non-string prompt", async () => {
    invokeCalls = [];

    for (const payload of [{}, { prompt: "   " }, { prompt: 99 }]) {
      const res = await fetch(`${baseUrl}/shopping/chat`, {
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

    const res = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    assert.equal(res.status, 400);
    assert.equal(invokeCalls.length, 0);
  });

  it("returns 502 on upstream failure or empty response", async () => {
    nextHandler = async () => {
      throw new Error("Upstream API failure");
    };

    const errRes = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Price of MacBook Air?" }),
    });
    assert.equal(errRes.status, 502);

    nextHandler = async () => ({ messages: [new AIMessage("   ")] });
    const emptyRes = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Price of MacBook Air?" }),
    });
    assert.equal(emptyRes.status, 502);
  });
});
