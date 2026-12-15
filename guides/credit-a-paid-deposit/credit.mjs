function parseCents(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim().replace(/^\./, "0."));
  if (!match) return null;
  return BigInt(match[1]) * 100n + BigInt((match[2] || "").padEnd(2, "0"));
}

export function applyPayment(fee, paid) {
  const amounts = [parseCents(fee), parseCents(paid)];
  const invalid = amounts.map(amount => amount === null);
  if (invalid.some(Boolean)) return { invalid };
  return { balance: amounts[0] - amounts[1] };
}

function formatCents(amount) {
  return "$" + new Intl.NumberFormat("en-US").format(amount / 100n) + "." + String(amount % 100n).padStart(2, "0");
}

const form = typeof document === "undefined" ? null : document.querySelector("#credit-form");
if (form) {
  const fields = [form.elements.fee, form.elements.paid];
  const error = document.querySelector("#error");
  const outcome = document.querySelector("#outcome");
  const label = document.querySelector("#amount-label");
  const amount = document.querySelector("#amount");
  form.addEventListener("submit", event => {
    event.preventDefault();
    const result = applyPayment(...fields.map(field => field.value));
    fields.forEach((field, index) => field.setAttribute("aria-invalid", String(Boolean(result.invalid?.[index]))));
    if (result.invalid) {
      outcome.hidden = true;
      error.textContent = "Enter nonnegative amounts with up to two decimal places and without commas.";
      fields[result.invalid.indexOf(true)].focus();
      return;
    }
    error.textContent = "";
    outcome.hidden = false;
    const aboveFee = result.balance < 0n;
    label.textContent = aboveFee ? "Amount paid above revised fee" : "Remaining balance";
    amount.textContent = formatCents(aboveFee ? -result.balance : result.balance);
  });
}
