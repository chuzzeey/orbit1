"use client";

import { useEffect, useMemo, useState } from "react";
import { AppIcon, TransactionRow } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import { compareTransactionsChronologically, maskAccountSuffix, spendingCategories } from "../dashboard-data";
import ScrollReveal from "../../scroll-reveal";

const transactionTypes = ["All types", "Card", "Bills", "Travel", "Transfer", "Income", "Adjustment"];
const transactionStatuses = ["All statuses", "completed", "pending", "failed", "reversed"];

export default function TransactionsPage() {
  const { transactions, accountData } = useDashboard();
  const checkingAccountId = accountData.accounts.find((account) => account.id === "checking")?.recordId;
  const checkingTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.accountId === checkingAccountId),
    [transactions, checkingAccountId],
  );
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All types");
  const [category, setCategory] = useState("All categories");
  const [status, setStatus] = useState("All statuses");
  const [direction, setDirection] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [page, setPage] = useState(1);

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return checkingTransactions
      .filter((transaction) => {
        const matchesQuery = !normalizedQuery
          || `${transaction.merchant} ${transaction.detail} ${transaction.category} ${transaction.spendingCategory} ${transaction.referenceId}`.toLowerCase().includes(normalizedQuery);
        const matchesType = type === "All types" || transaction.category === type;
        const matchesCategory = category === "All categories" || transaction.spendingCategory === category;
        const matchesStatus = status === "All statuses" || transaction.status === status;
        const matchesDirection = direction === "all" || (direction === "incoming" ? transaction.amount > 0 : transaction.amount < 0);
        const matchesStart = !startDate || transaction.date >= startDate;
        const matchesEnd = !endDate || transaction.date <= endDate;
        return matchesQuery && matchesType && matchesCategory && matchesStatus && matchesDirection && matchesStart && matchesEnd;
      })
      .sort((a, b) => sortOrder === "newest"
        ? compareTransactionsChronologically(b, a)
        : compareTransactionsChronologically(a, b));
  }, [checkingTransactions, query, type, category, status, direction, startDate, endDate, sortOrder]);

  useEffect(() => {
    setPage(1);
  }, [query, type, category, status, direction, startDate, endDate, sortOrder]);

  const pageSize = 30;
  const pageCount = Math.ceil(filteredTransactions.length / pageSize);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const firstItemIndex = (currentPage - 1) * pageSize;
  const pageTransactions = filteredTransactions.slice(firstItemIndex, firstItemIndex + pageSize);
  const visiblePageCount = Math.min(pageCount, 5);
  const firstVisiblePage = Math.max(1, Math.min(currentPage - 2, pageCount - visiblePageCount + 1));

  function clearFilters() {
    setQuery("");
    setType("All types");
    setCategory("All categories");
    setStatus("All statuses");
    setDirection("all");
    setStartDate("");
    setEndDate("");
    setSortOrder("newest");
  }

  return (
    <div className="banking-page activity-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">Account activity</p>
          <h1>Transactions</h1>
          <p>Filter by description, reference, category, status, direction, or date.</p>
        </div>
        <span className="activity-count">{filteredTransactions.length} {filteredTransactions.length === 1 ? "transaction" : "transactions"}</span>
      </header>

      <section className="banking-panel activity-panel" data-reveal="up">
        <div className="activity-panel-heading" data-reveal="left">
          <div><h2>Everyday checking</h2><p>{maskAccountSuffix(accountData.checkingSuffix)} <span>·</span> Illustrative activity</p></div>
          <span className="account-status-pill"><i />Account activity</span>
        </div>

        <div className="activity-filters" data-reveal="up" data-reveal-delay="1">
          <label className="activity-search">
            <span className="visually-hidden">Search transactions</span>
            <AppIcon name="search" size={17} />
            <input onChange={(event) => setQuery(event.target.value)} placeholder="Search activity" type="search" value={query} />
          </label>
          <label className="activity-filter-field activity-type-filter">
            <span>Type</span>
            <div className="activity-select-wrap">
              <select onChange={(event) => setType(event.target.value)} value={type}>
                {transactionTypes.map((option) => <option key={option}>{option}</option>)}
              </select>
              <span className="activity-select-chevron"><AppIcon name="chevron" size={14} /></span>
            </div>
          </label>
          <label className="activity-filter-field activity-category-filter">
            <span>Category</span>
            <div className="activity-select-wrap">
              <select onChange={(event) => setCategory(event.target.value)} value={category}>
                <option>All categories</option>
                {spendingCategories.map((option) => <option key={option}>{option}</option>)}
              </select>
              <span className="activity-select-chevron"><AppIcon name="chevron" size={14} /></span>
            </div>
          </label>
          <label className="activity-filter-field activity-status-filter">
            <span>Status</span>
            <div className="activity-select-wrap">
              <select onChange={(event) => setStatus(event.target.value)} value={status}>
                {transactionStatuses.map((option) => (
                  <option key={option} value={option}>{option === "All statuses" ? option : option[0].toUpperCase() + option.slice(1)}</option>
                ))}
              </select>
              <span className="activity-select-chevron"><AppIcon name="chevron" size={14} /></span>
            </div>
          </label>
          <label className="activity-filter-field activity-direction-filter">
            <span>Direction</span>
            <div className="activity-select-wrap">
              <select onChange={(event) => setDirection(event.target.value)} value={direction}>
                <option value="all">All activity</option>
                <option value="incoming">Incoming</option>
                <option value="outgoing">Outgoing</option>
              </select>
              <span className="activity-select-chevron"><AppIcon name="chevron" size={14} /></span>
            </div>
          </label>
          <fieldset className="activity-date-range">
            <legend>Date range</legend>
            <label><span className="visually-hidden">From date</span><input aria-label="From date" max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} type="date" value={startDate} /></label>
            <span aria-hidden="true">to</span>
            <label><span className="visually-hidden">To date</span><input aria-label="To date" min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} type="date" value={endDate} /></label>
          </fieldset>
          <label className="activity-filter-field activity-sort-filter">
            <span>Sort by</span>
            <div className="activity-select-wrap">
              <select onChange={(event) => setSortOrder(event.target.value)} value={sortOrder}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <span className="activity-select-chevron"><AppIcon name="chevron" size={14} /></span>
            </div>
          </label>
          <button className="activity-clear-button" onClick={clearFilters} type="button">Clear filters</button>
        </div>

        <div className="activity-table-head" aria-hidden="true" data-reveal="right" data-reveal-delay="2">
          <span>Description</span><span>Date</span><span>Amount</span>
        </div>
        {filteredTransactions.length ? (
          <>
            <div className="banking-transaction-list activity-transaction-list">
              {pageTransactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}
            </div>
            {pageCount > 1 && (
              <nav aria-label="Transaction pages" className="activity-pagination">
                <p>Showing <b>{firstItemIndex + 1}–{Math.min(firstItemIndex + pageSize, filteredTransactions.length)}</b> of <b>{filteredTransactions.length}</b></p>
                <div className="activity-pagination-controls">
                  <button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} type="button">
                    <span className="activity-page-chevron is-previous"><AppIcon name="chevron" size={14} /></span>
                  </button>
                  {Array.from({ length: visiblePageCount }, (_, index) => {
                    const pageNumber = firstVisiblePage + index;
                    return (
                      <button
                        aria-current={currentPage === pageNumber ? "page" : undefined}
                        aria-label={`Page ${pageNumber}`}
                        className={currentPage === pageNumber ? "active" : ""}
                        key={pageNumber}
                        onClick={() => setPage(pageNumber)}
                        type="button"
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                  <button aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} type="button">
                    <AppIcon name="chevron" size={14} />
                  </button>
                </div>
              </nav>
            )}
          </>
        ) : (
          <div className="activity-empty">
            <span><AppIcon name="search" size={20} /></span>
            <h3>No matching activity</h3>
            <p>Try a different search or date range.</p>
            <button type="button" onClick={clearFilters}>Clear filters</button>
          </div>
        )}
      </section>
      <ScrollReveal />
    </div>
  );
}
