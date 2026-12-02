export const initialTransactions = [
  { id: 1, merchant: "Base Commissary", detail: "Groceries · Card ending 2048", category: "Card", date: "2026-08-30", time: "9:42 AM", amount: -214.68 },
  { id: 2, merchant: "DTS Travel", detail: "Travel · Card ending 2048", category: "Travel", date: "2026-08-29", time: "6:18 PM", amount: -389.45 },
  { id: 3, merchant: "Base Housing Utilities", detail: "Monthly utility bill", category: "Bills", date: "2026-08-28", time: "10:05 AM", amount: -148.72 },
  { id: 4, merchant: "Marine Corps savings transfer", detail: "Internal transfer · from savings", category: "Transfer", date: "2026-08-27", time: "3:24 PM", amount: 650 },
  { id: 5, merchant: "DFAS MIL PAY", detail: "U.S. Marine Corps · Active-duty pay", category: "Income", date: "2026-08-26", time: "8:16 AM", amount: 5126.4 },
  { id: 6, merchant: "On-base housing", detail: "Monthly housing payment", category: "Bills", date: "2026-08-24", time: "7:30 AM", amount: -1725 },
  { id: 7, merchant: "Base Shuttle Pass", detail: "Transport · Card ending 2048", category: "Card", date: "2026-08-22", time: "8:03 AM", amount: -42 },
  { id: 8, merchant: "Exchange Food Court", detail: "Dining · Card ending 2048", category: "Card", date: "2026-08-20", time: "1:12 PM", amount: -27.5 },
  { id: 9, merchant: "Semper Fit Membership", detail: "Monthly fitness membership", category: "Card", date: "2026-08-18", time: "12:00 AM", amount: -39.95 },
  { id: 10, merchant: "Uniform & Gear Shop", detail: "Marine gear · Card ending 2048", category: "Card", date: "2026-08-16", time: "4:28 PM", amount: -214.8 },
];

export const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const accountHolderName = "Bryon Anthony";
export const demoRoutingNumber = "256074974";
export const checkingBalanceCents = 284065;
export const savingsBalanceCents = 125000000;
export const savingsGoalCents = 245000;
export const savingsGoalTargetCents = 300000;

export const accounts = [
  { id: "checking", name: "Everyday checking", type: "Checking", suffix: "2048", currency: "USD", balanceCents: checkingBalanceCents },
  { id: "savings", name: "Orbit savings", type: "Savings", suffix: "7302", currency: "USD", balanceCents: savingsBalanceCents },
];

export function maskAccountSuffix(suffix) {
  const visibleDigits = String(suffix).slice(-4);
  return `${"*".repeat(9 - visibleDigits.length)}${visibleDigits}`;
}

export function toMinorUnits(amount) {
  return Math.round(amount * 100);
}

export function parseAmountToMinorUnits(value) {
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function formatMinorUnits(amountCents) {
  return currency.format(amountCents / 100);
}

export function getTransactionDisplayDetail(transaction) {
  return transaction.detail.replace(" · Card ending 2048", " · Debit card · 2048");
}

export function getTransactionDisplayMerchant(transaction) {
  return transaction.merchant;
}

export function getMonthlySummary(transactions, month = "2026-08") {
  const summary = {
    incomeCents: 0,
    spendingCents: 0,
    netMovementCents: 0,
    spendingByCategoryCents: { Bills: 0, Card: 0, Travel: 0 },
  };

  for (const transaction of transactions) {
    if (!transaction.date.startsWith(month)) continue;
    const amountCents = toMinorUnits(Math.abs(transaction.amount));
    summary.netMovementCents += transaction.amount > 0 ? amountCents : -amountCents;
    if (transaction.category === "Income" && transaction.amount > 0) {
      summary.incomeCents += amountCents;
    }
    if (transaction.amount < 0 && transaction.category in summary.spendingByCategoryCents) {
      summary.spendingCents += amountCents;
      summary.spendingByCategoryCents[transaction.category] += amountCents;
    }
  }

  return summary;
}

export function formatTransactionDate(date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
    .format(new Date(`${date}T12:00:00`));
}
