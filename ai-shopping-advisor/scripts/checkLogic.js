import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  parseRamGB,
  searchProduct,
} from "../src/services/catalogService.js";

console.log("parseRamGB('16GB'):", parseRamGB("16GB"));
console.log("searchProduct('MacBook Air'):", searchProduct("MacBook Air"));
console.log("searchProduct('Unknown'):", searchProduct("Unknown"));
console.log(
  "filterProducts(laptop, <=60000):",
  filterProducts({ category: "laptop", maxPrice: 60000 })
);
console.log(
  "filterProducts(laptop, <=60000, >=16GB):",
  filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 })
);
console.log("checkStock('Dell Inspiron'):", checkStock("Dell Inspiron"));
console.log(
  "calculateBundleCost(ASUS Vivobook + Logitech Mouse + Mechanical Keyboard, budget 60000):",
  calculateBundleCost({
    items: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
    ],
    maxBudget: 60000,
  })
);
