export const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function normalizeFinancialRecords(accountRows, transactionRows, cardRows) {
  if (!Array.isArray(accountRows) || !Array.isArray(transactionRows) || !Array.isArray(cardRows)) {
    throw new Error("Supabase returned an invalid account data response.");
  }

  const accounts = accountRows.map((row) => {
    const balanceCents = Number(row.balance_cents);
    if (
      !row.id
      || !["checking", "savings"].includes(row.account_type)
      || typeof row.display_name !== "string"
      || typeof row.account_suffix !== "string"
      || !/^\d{4}$/.test(row.account_suffix)
      || typeof row.routing_number !== "string"
      || !/^\d{9}$/.test(row.routing_number)
      || row.currency !== "USD"
      || !Number.isSafeInteger(balanceCents)
      || balanceCents < 0
    ) {
      throw new Error("Supabase returned an invalid account record.");
    }

    return {
      id: row.account_type,
      recordId: row.id,
      name: row.display_name,
      type: row.account_type === "checking" ? "Checking" : "Savings",
      suffix: row.account_suffix,
      currency: row.currency,
      balanceCents,
      routingNumber: row.routing_number,
    };
  });

  const checking = accounts.find((account) => account.id === "checking");
  const savings = accounts.find((account) => account.id === "savings");
  if (!checking || !savings || accounts.length !== 2) {
    throw new Error("Supabase account data must contain checking and savings accounts.");
  }

  const transactions = transactionRows.map((row) => {
    const amountCents = Number(row.amount_cents);
    if (
      typeof row.id !== "string"
      || typeof row.reference_id !== "string"
      || !/^ORB-[A-F0-9]{32}$/.test(row.reference_id)
      || typeof row.merchant !== "string"
      || typeof row.detail !== "string"
      || !["Card", "Bills", "Travel", "Transfer", "Income", "Adjustment"].includes(row.category)
      || !["completed", "pending", "failed", "reversed"].includes(row.status)
      || typeof row.transaction_date !== "string"
      || !/^\d{4}-\d{2}-\d{2}$/.test(row.transaction_date)
      || typeof row.transaction_time !== "string"
      || typeof row.created_at !== "string"
      || typeof row.account_id !== "string"
      || !Number.isSafeInteger(amountCents)
      || amountCents === 0
    ) {
      throw new Error("Supabase returned an invalid transaction record.");
    }

    return {
      id: row.id,
      referenceId: row.reference_id,
      merchant: row.merchant,
      detail: row.detail,
      category: row.category,
      status: row.status,
      accountId: row.account_id,
      date: row.transaction_date,
      time: row.transaction_time,
      createdAt: row.created_at,
      amount: amountCents / 100,
    };
  });

  const cards = cardRows.map((row) => {
    if (
      typeof row.id !== "string"
      || typeof row.account_id !== "string"
      || typeof row.card_name !== "string"
      || typeof row.cardholder_name !== "string"
      || typeof row.card_suffix !== "string"
      || !/^\d{4}$/.test(row.card_suffix)
      || !["ORBIT", "VISA", "MASTERCARD", "DISCOVER"].includes(row.network)
      || !["active", "locked"].includes(row.status)
    ) {
      throw new Error("Supabase returned an invalid card record.");
    }

    return row;
  });

  return {
    checkingBalanceCents: checking.balanceCents,
    savingsBalanceCents: savings.balanceCents,
    checkingSuffix: checking.suffix,
    savingsSuffix: savings.suffix,
    demoRoutingNumber: checking.routingNumber,
    accounts,
    transactions,
    cards,
  };
}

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
  return transaction.detail.replace(" · Card ending ", " · Debit card · ");
}

export function getTransactionDisplayMerchant(transaction) {
  if (transaction.category === "Adjustment") {
    return transaction.amount > 0 ? "Balance added" : "Balance withdrawn";
  }
  return transaction.merchant;
}

export function getMonthlySummary(transactions, month = new Date().toISOString().slice(0, 7)) {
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
