"use strict";

const fields = [
  ["kickoff", 1000], ["draft", 1000], ["revision", 1000],
  ["rate", 10000], ["deposit", 100],
];

function hundredths(value, max) {
  const raw = String(value).trim().replace(/^\./, "0.");
  const match = /^([0-9]{1,5})(?:\.([0-9]{1,2}))?$/.exec(raw);
  if (!match) return null;
  const quantity = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return quantity <= max * 100 ? quantity : null;
}

function quote(inputs) {
  const numbers = fields.map(([name, max]) => [name, hundredths(inputs[name], max)]);
  const invalid = numbers.filter(([, value]) => value === null).map(([name]) => name);
  if (invalid.length) return {invalid};

  const amounts = Object.fromEntries(numbers);
  const fee = ["kickoff", "draft", "revision"].reduce((sum, name) => {
    const line = Math.floor((amounts[name] * amounts.rate + 50) / 100);
    return sum + line;
  }, 0);
  const deposit = Math.floor((fee * amounts.deposit + 5000) / 10000);
  return {fee, deposit, balance: fee - deposit};
}

const usd = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"});

function quoteSummary({fee, deposit, balance}) {
  return [
    "Project quote (USD, before tax)",
    "Project fee: " + usd.format(fee / 100),
    "Deposit: " + usd.format(deposit / 100),
    "Remaining balance: " + usd.format(balance / 100),
  ].join("\n");
}

if (typeof module !== "undefined") module.exports = {quote, quoteSummary};

if (typeof document !== "undefined") {
  const form = document.getElementById("quote-form");
  const error = document.getElementById("result-error");
  const amounts = document.getElementById("amounts");
  const copyStatus = document.getElementById("copy-status");
  const manualCopy = document.getElementById("manual-copy");
  const summaryField = document.getElementById("quote-summary");
  let copyRequest = 0;

  function clearCopy() {
    copyRequest++;
    copyStatus.textContent = "";
    manualCopy.hidden = true;
    summaryField.value = "";
  }

  function showResult() {
    clearCopy();
    const result = quote(Object.fromEntries(new FormData(form)));
    for (const [name] of fields) {
      const control = form.elements.namedItem(name);
      control.toggleAttribute("aria-invalid", Boolean(result.invalid?.includes(name)));
      if (control.hasAttribute("aria-invalid")) control.setAttribute("aria-invalid", "true");
    }
    amounts.hidden = Boolean(result.invalid);
    error.hidden = !result.invalid;
    if (result.invalid) {
      const names = result.invalid.map(name => form.elements.namedItem(name).labels[0].textContent);
      error.textContent = "Check " + names.join(", ") + ". Hours must be 0–1,000, rate $0–$10,000, and deposit 0–100%. Use at most two decimal places.";
      form.elements.namedItem(result.invalid[0]).focus();
      return;
    }
    for (const key of ["fee", "deposit", "balance"]) {
      document.getElementById(key + "-result").textContent = usd.format(result[key] / 100);
    }
    return result;
  }

  document.getElementById("quote-copy").hidden = false;
  document.getElementById("copy-quote").addEventListener("click", async () => {
    const result = showResult();
    if (!result) return;
    const request = copyRequest;
    const text = quoteSummary(result);
    try {
      await navigator.clipboard.writeText(text);
      if (request === copyRequest) copyStatus.textContent = "Quote summary copied.";
    } catch {
      if (request !== copyRequest) return;
      copyStatus.textContent = "Automatic copy is unavailable in this browser.";
      summaryField.value = text;
      manualCopy.hidden = false;
      summaryField.focus();
      summaryField.select();
    }
  });
  form.addEventListener("input", () => {
    clearCopy();
    amounts.hidden = true;
    error.hidden = true;
    copyStatus.textContent = "Inputs changed. Calculate or copy the updated quote.";
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    showResult();
  });
  form.addEventListener("reset", () => requestAnimationFrame(showResult));
}
