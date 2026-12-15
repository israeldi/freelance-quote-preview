"use strict";
const {strict: assert} = require("node:assert");
const {quote, quoteSummary} = require("./quote.js");
const standard = {kickoff: "2", draft: "6", revision: "2", rate: "90", deposit: "30"};
assert.deepEqual(quote(standard), {fee: 90000, deposit: 27000, balance: 63000});
assert.deepEqual(quote({...standard, deposit: "0"}), {fee: 90000, deposit: 0, balance: 90000});
assert.deepEqual(quote({...standard, deposit: "100"}), {fee: 90000, deposit: 90000, balance: 0});
assert.deepEqual(quote({kickoff: "0.01", draft: "0.01", revision: "0", rate: "0.50", deposit: "25"}),
  {fee: 2, deposit: 1, balance: 1});
for (const [key, value] of [["kickoff", ""], ["draft", "-1"], ["rate", "1e3"], ["rate", "10.001"], ["deposit", "100.01"]]) {
  assert.deepEqual(quote({...standard, [key]: value}), {invalid: [key]});
}
assert.equal(quoteSummary(quote({...standard, rate: "120", deposit: "25"})),
  "Project quote (USD, before tax)\nProject fee: $1,200.00\nDeposit: $300.00\nRemaining balance: $900.00");
console.log("Quote arithmetic and plain-text summary checks passed.");
