export const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const spendingCategories = [
  "Family support",
  "Food & feeding",
  "Personal expenses",
  "Communication",
  "Transportation",
  "Healthcare",
  "Savings",
  "Other",
];

export function compareTransactionsChronologically(a, b) {
  const dateComparison = a.date.localeCompare(b.date);
  if (dateComparison) return dateComparison;

  const getMinutes = (time) => {
    const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time);
    if (!match) return null;
    const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
    return hour * 60 + Number(match[2]);
  };
  const aMinutes = getMinutes(a.time);
  const bMinutes = getMinutes(b.time);
  if (aMinutes !== null && bMinutes !== null && aMinutes !== bMinutes) {
    return aMinutes - bMinutes;
  }
  return a.createdAt.localeCompare(b.createdAt);
}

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
      || !spendingCategories.includes(row.spending_category)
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
      spendingCategory: row.spending_category,
      status: row.status,
      accountId: row.account_id,
      date: row.transaction_date,
      time: row.transaction_time,
      createdAt: row.created_at,
      amountCents,
      amount: amountCents / 100,
    };
  });

  const accountBalances = new Map(accounts.map((account) => [account.recordId, account.balanceCents]));
  const laterAmountsByAccount = new Map();
  const chronologicalTransactions = [...transactions].sort(compareTransactionsChronologically);
  for (let index = chronologicalTransactions.length - 1; index >= 0; index -= 1) {
    const transaction = chronologicalTransactions[index];
    const balanceCents = accountBalances.get(transaction.accountId);
    if (balanceCents === undefined) {
      throw new Error("Supabase returned a transaction for an unknown account.");
    }

    const laterAmountCents = laterAmountsByAccount.get(transaction.accountId) || 0;
    transaction.balanceAfterCents = balanceCents - laterAmountCents;
    laterAmountsByAccount.set(transaction.accountId, laterAmountCents + transaction.amountCents);
  }
  transactions.sort((a, b) => compareTransactionsChronologically(b, a));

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

export function formatSentenceCase(value) {
  const text = String(value ?? "").trim();
  if (!text) return text;

  const sentence = text
    .toLocaleLowerCase("en-US")
    .replace(/(^|[.!?]\s+)([\p{L}])/gu, (_, prefix, letter) => `${prefix}${letter.toLocaleUpperCase("en-US")}`)
    .replace(/\b(dfas|dts|atm|usd|id|pin|visa|mastercard|discover|orbit)\b/gi, (term) => ({
      dfas: "DFAS",
      dts: "DTS",
      atm: "ATM",
      usd: "USD",
      id: "ID",
      pin: "PIN",
      visa: "Visa",
      mastercard: "Mastercard",
      discover: "Discover",
      orbit: "Orbit",
    })[term.toLowerCase()]);

  return sentence
    .replace(/\bmarine corps\b/gi, "Marine Corps")
    .replace(/\bsemper fit\b/gi, "Semper Fit");
}

export function getTransactionDisplayDetail(transaction) {
  return formatSentenceCase(
    transaction.detail
      .replace(" · Card ending ", " · Debit card · ")
      .replace(/\s*·\s*simulated\b/gi, " · illustrative"),
  );
}

export function getTransactionDisplayMerchant(transaction) {
  if (transaction.category === "Adjustment") {
    return transaction.amount > 0 ? "Balance added" : "Balance withdrawn";
  }
  return formatSentenceCase(transaction.merchant);
}

export function getMonthlySummary(
  transactions,
  month = new Date().toISOString().slice(0, 7),
  currentBalanceCents = null,
) {
  const summary = {
    incomeCents: 0,
    spendingCents: 0,
    netMovementCents: 0,
    creditsCents: 0,
    debitsCents: 0,
    incomingCount: 0,
    outgoingCount: 0,
    transactionCount: 0,
    openingBalanceCents: null,
    closingBalanceCents: null,
    spendingByCategoryCents: Object.fromEntries(spendingCategories.map((category) => [category, 0])),
  };

  let lastTransaction = null;
  for (const transaction of transactions) {
    if (!transaction.date.startsWith(month)) continue;
    const amountCents = transaction.amountCents ?? toMinorUnits(transaction.amount);
    summary.transactionCount += 1;
    if (
      !lastTransaction
      || compareTransactionsChronologically(transaction, lastTransaction) > 0
    ) {
      lastTransaction = transaction;
    }

    if (amountCents > 0) {
      summary.creditsCents += amountCents;
      summary.incomingCount += 1;
      if (transaction.category === "Income") summary.incomeCents += amountCents;
    } else {
      const debitCents = Math.abs(amountCents);
      summary.debitsCents += debitCents;
      summary.outgoingCount += 1;
      summary.spendingByCategoryCents[transaction.spendingCategory] += debitCents;
    }
  }

  summary.spendingCents = summary.debitsCents;
  summary.netMovementCents = summary.creditsCents - summary.debitsCents;
  summary.closingBalanceCents = lastTransaction?.balanceAfterCents ?? currentBalanceCents;
  if (Number.isSafeInteger(summary.closingBalanceCents)) {
    summary.openingBalanceCents = summary.closingBalanceCents - summary.netMovementCents;
  }

  return summary;
}

export function formatTransactionDate(date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
    .format(new Date(`${date}T12:00:00`));
}
