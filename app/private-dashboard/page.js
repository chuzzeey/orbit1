"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ChevronDown, CreditCard, Eye, EyeOff, LogOut, Pencil, Plus, RefreshCw, Search, Trash2, Users, Wallet } from "lucide-react";
import { getSupabaseClient } from "../../lib/supabase-client";
import { formatMinorUnits, parseAmountToMinorUnits } from "../dashboard/dashboard-data";

const transactionCategories = ["Card", "Bills", "Travel", "Transfer", "Income", "Adjustment"];
const cardNetworks = ["ORBIT", "VISA", "MASTERCARD", "DISCOVER"];

function amountInputValue(amountCents) {
  return (Math.abs(Number(amountCents) || 0) / 100).toFixed(2);
}

function transactionFormValue(transaction, accountId) {
  return {
    id: transaction?.id || "",
    accountId: transaction?.account_id || accountId || "",
    merchant: transaction?.merchant || "",
    detail: transaction?.detail || "",
    category: transaction?.category || "Card",
    date: transaction?.transaction_date || new Date().toISOString().slice(0, 10),
    time: transaction?.transaction_time || new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date()),
    direction: Number(transaction?.amount_cents) > 0 ? "incoming" : "outgoing",
    amount: transaction ? amountInputValue(transaction.amount_cents) : "",
  };
}

function cardFormValue(card = {}) {
  return {
    id: card.id || "",
    accountId: card.account_id || "",
    name: card.card_name || "",
    cardholder: card.cardholder_name || "",
    suffix: card.card_suffix || "",
    network: card.network || "ORBIT",
    status: card.status || "active",
  };
}

function accountFormValue(account) {
  return {
    name: account.display_name,
    accountNumber: account.account_number,
    routingNumber: account.routing_number,
  };
}

export default function PrivateDashboardPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [credentialsEditable, setCredentialsEditable] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [session, setSession] = useState(null);
  const [adminStatus, setAdminStatus] = useState("checking");
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [userData, setUserData] = useState(null);
  const [search, setSearch] = useState("");
  const [expandedAdminSection, setExpandedAdminSection] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [accountForms, setAccountForms] = useState({});
  const [adjustments, setAdjustments] = useState({});
  const [transactionForm, setTransactionForm] = useState(transactionFormValue());
  const [cardForm, setCardForm] = useState(cardFormValue());
  const detailRequestRef = useRef(0);
  const selectedUserIdRef = useRef(selectedUserId);
  selectedUserIdRef.current = selectedUserId;

  const loadUsers = useCallback(async (preferredUserId = selectedUserId) => {
    const supabase = getSupabaseClient();
    const { data, error: requestError } = await supabase.rpc("get_orbit_admin_users");
    if (requestError) throw new Error(requestError.message);

    const rows = Array.isArray(data) ? data : [];
    setUsers(rows);
    const currentSelection = preferredUserId || selectedUserIdRef.current;
    const nextSelectedUserId = rows.some((row) => row.user_id === currentSelection)
      ? currentSelection
      : rows[0]?.user_id || "";
    setSelectedUserId(nextSelectedUserId);
    return nextSelectedUserId;
  }, [selectedUserId]);

  const loadUserData = useCallback(async (userId) => {
    if (!userId) {
      setUserData(null);
      return;
    }

    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    const supabase = getSupabaseClient();
    const { data, error: requestError } = await supabase.rpc("get_orbit_admin_user_data", { p_user_id: userId });
    if (requestId !== detailRequestRef.current) return;
    if (requestError) throw new Error(requestError.message);

    const nextData = {
      accounts: Array.isArray(data?.accounts) ? data.accounts : [],
      transactions: Array.isArray(data?.transactions) ? data.transactions : [],
      cards: Array.isArray(data?.cards) ? data.cards : [],
    };
    setUserData(nextData);
    setAccountForms(Object.fromEntries(nextData.accounts.map((account) => [account.id, accountFormValue(account)])));
    setAdjustments(Object.fromEntries(nextData.accounts.map((account) => [account.id, { operation: "add", amount: "", note: "" }])));
    setTransactionForm(transactionFormValue(null, nextData.accounts[0]?.id));
    setCardForm(cardFormValue({ account_id: nextData.accounts[0]?.id }));
  }, []);

  const refresh = useCallback(async (preferredUserId = selectedUserId) => {
    setError("");
    const nextUserId = await loadUsers(preferredUserId);
    await loadUserData(nextUserId);
  }, [loadUserData, loadUsers, selectedUserId]);

  useEffect(() => {
    let active = true;
    let checkId = 0;
    let supabase;

    async function verifyAdmin(nextSession) {
      const requestId = checkId + 1;
      checkId = requestId;
      if (!nextSession) {
        setSession(null);
        setAdminStatus("signed-out");
        setUsers([]);
        setSelectedUserId("");
        setUserData(null);
        return;
      }

      setSession(nextSession);
      setAdminStatus("checking");
      try {
        const { data, error: requestError } = await supabase.rpc("get_orbit_admin_users");
        if (requestError) {
          if (requestError.code === "42501") {
            setAdminStatus("denied");
            setError(
              requestError.message?.toLowerCase().includes("permission denied for function")
                ? "Administrator access isn't configured correctly. Reapply the private dashboard setup to this project's database."
                : "This account isn't authorized for administrator access. Check the authorized email and try again."
            );
            return;
          }
          console.error("Private dashboard access check failed.", requestError);
          setAdminStatus("denied");
          if (["PGRST202", "42883", "42P01", "42703"].includes(requestError.code)) {
            setError("Administrator access isn't fully configured. Apply the private dashboard setup to the same project this app uses, then refresh.");
          } else if (requestError.code === "PGRST301" || requestError.status === 401) {
            setError("Your sign-in needs refreshing. Sign in again to continue.");
          } else {
            const diagnostic = requestError.code || (requestError.status ? `HTTP ${requestError.status}` : "network");
            setError(`Admin access verification failed (${diagnostic}). Retry; if it continues, share this code.`);
          }
          return;
        }
        if (!active || requestId !== checkId) return;
        const rows = Array.isArray(data) ? data : [];
        setUsers(rows);
        const nextUserId = rows.some((row) => row.user_id === selectedUserIdRef.current)
          ? selectedUserIdRef.current
          : rows[0]?.user_id || "";
        setSelectedUserId(nextUserId);
        setAdminStatus("authorized");
      } catch (caughtError) {
        if (!active || requestId !== checkId) return;
        console.error("Private dashboard access check failed.", caughtError);
        setAdminStatus("denied");
        setError("Admin access verification failed (network). Check your connection and retry.");
      }
    }

    try {
      supabase = getSupabaseClient();
    } catch {
      setError("Admin sign-in is unavailable right now. Please try again later.");
      setAdminStatus("signed-out");
      return undefined;
    }

    supabase.auth.getSession().then(({ data, error: authError }) => {
      if (!active) return;
      if (authError) {
        setError("We couldn't verify your sign-in. Please try again.");
        setAdminStatus("signed-out");
        return;
      }
      void verifyAdmin(data.session);
    }).catch(() => {
      if (active) {
        setError("We couldn't verify your sign-in. Please try again.");
        setAdminStatus("signed-out");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      window.setTimeout(() => {
        if (active) void verifyAdmin(nextSession);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (adminStatus !== "authorized" || !selectedUserId) return;
    loadUserData(selectedUserId).catch((caughtError) => {
      setError(caughtError instanceof Error ? caughtError.message : "Could not load this Service ID.");
    });
  }, [adminStatus, loadUserData, selectedUserId]);

  async function signIn(event) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your admin email and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const supabase = getSupabaseClient();
      if (session && adminStatus === "denied") {
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
        if (signOutError) throw new Error(`Could not switch accounts: ${signOutError.message}`);
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) setError("We couldn't verify those sign-in details. Check your email and password, then try again.");
    } catch (caughtError) {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut({ scope: "local" });
      if (signOutError) setError("We couldn't switch accounts. Please try again.");
    } catch {
      setError("We couldn't switch accounts. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action, successMessage, refreshUserId = selectedUserId) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      await refresh(refreshUserId);
      setMessage(successMessage);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "The change could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function updateAccountForm(accountId, field, value) {
    setAccountForms((current) => ({ ...current, [accountId]: { ...current[accountId], [field]: value } }));
  }

  function updateAdjustment(accountId, field, value) {
    setAdjustments((current) => ({ ...current, [accountId]: { ...current[accountId], [field]: value } }));
  }

  function submitAccount(event, accountId) {
    event.preventDefault();
    const form = accountForms[accountId];
    if (!form) return;
    void runAction(async () => {
      const { error: requestError } = await getSupabaseClient().rpc("update_orbit_admin_account", {
        p_account_id: accountId,
        p_display_name: form.name,
        p_account_number: form.accountNumber,
        p_routing_number: form.routingNumber,
      });
      if (requestError) throw new Error(requestError.message);
    }, "Account details updated.");
  }

  function submitAdjustment(event, accountId) {
    event.preventDefault();
    const adjustment = adjustments[accountId];
    const amountCents = parseAmountToMinorUnits(adjustment?.amount || "");
    if (amountCents === null || amountCents <= 0) {
      setError("Enter a positive adjustment amount.");
      return;
    }
    const reason = adjustment?.note?.trim() || "";
    if (!reason) {
      setError("Enter a reason for this balance adjustment.");
      return;
    }
    void runAction(async () => {
      const { error: requestError } = await getSupabaseClient().rpc("adjust_orbit_admin_balance", {
        p_account_id: accountId,
        p_operation: adjustment.operation,
        p_amount_cents: amountCents,
        p_note: reason,
      });
      if (requestError) throw new Error(requestError.message);
    }, "Balance updated and adjustment added to transaction history.");
  }

  function startTransactionEdit(transaction) {
    setTransactionForm(transactionFormValue(transaction, userData?.accounts[0]?.id));
    setError("");
    setMessage("");
    document.getElementById("admin-transaction-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function submitTransaction(event) {
    event.preventDefault();
    const amountCents = parseAmountToMinorUnits(transactionForm.amount);
    if (amountCents === null || amountCents <= 0) {
      setError("Enter a transaction amount greater than zero.");
      return;
    }
    const signedAmountCents = transactionForm.direction === "incoming" ? amountCents : -amountCents;
    const values = {
      p_account_id: transactionForm.accountId,
      p_merchant: transactionForm.merchant,
      p_detail: transactionForm.detail,
      p_category: transactionForm.category,
      p_transaction_date: transactionForm.date,
      p_transaction_time: transactionForm.time,
      p_amount_cents: signedAmountCents,
    };
    void runAction(async () => {
      const supabase = getSupabaseClient();
      const { error: requestError } = transactionForm.id
        ? await supabase.rpc("update_orbit_admin_transaction", {
          p_transaction_id: transactionForm.id,
          ...values,
        })
        : await supabase.rpc("create_orbit_admin_transaction", values);
      if (requestError) throw new Error(requestError.message);
      setTransactionForm(transactionFormValue(null, userData?.accounts[0]?.id));
    }, transactionForm.id ? "Transaction updated and balance recalculated." : "Transaction added and balance updated.");
  }

  function deleteTransaction(transaction) {
    const transactionTitle = transaction.category === "Adjustment"
      ? Number(transaction.amount_cents) > 0 ? "Balance added" : "Balance withdrawn"
      : transaction.merchant;
    if (!window.confirm(`Delete “${transactionTitle}”? The account balance will be recalculated.`)) return;
    void runAction(async () => {
      const { error: requestError } = await getSupabaseClient().rpc("delete_orbit_admin_transaction", {
        p_transaction_id: transaction.id,
      });
      if (requestError) throw new Error(requestError.message);
      if (transactionForm.id === transaction.id) setTransactionForm(transactionFormValue(null, userData?.accounts[0]?.id));
    }, "Transaction deleted and balance recalculated.");
  }

  function submitCard(event) {
    event.preventDefault();
    void runAction(async () => {
      const { error: requestError } = await getSupabaseClient().rpc("save_orbit_admin_card", {
        p_card_id: cardForm.id || null,
        p_account_id: cardForm.accountId,
        p_card_name: cardForm.name,
        p_cardholder_name: cardForm.cardholder,
        p_card_suffix: cardForm.suffix,
        p_network: cardForm.network,
        p_status: cardForm.status,
      });
      if (requestError) throw new Error(requestError.message);
      setCardForm(cardFormValue(userData?.cards[0]));
    }, cardForm.id ? "Card details updated." : "Card added.");
  }

  function deleteCard(card) {
    if (!window.confirm(`Delete ${card.card_name} ending ${card.card_suffix}?`)) return;
    void runAction(async () => {
      const { error: requestError } = await getSupabaseClient().rpc("delete_orbit_admin_card", { p_card_id: card.id });
      if (requestError) throw new Error(requestError.message);
      if (cardForm.id === card.id) setCardForm(cardFormValue());
    }, "Card deleted.");
  }

  const filteredUsers = users.filter((row) => (
    `${row.service_id} ${row.display_name} ${row.email || ""}`.toLowerCase().includes(search.trim().toLowerCase())
  ));
  const selectedUser = users.find((row) => row.user_id === selectedUserId);

  if (adminStatus === "checking") {
    return <main className="private-admin-gate"><p>Verifying administrator access…</p></main>;
  }

  if (adminStatus === "signed-out" || adminStatus === "denied") {
    return (
      <main className="private-admin-gate private-admin-access">
        <section className="private-admin-intro">
          <div className="private-admin-intro-brand"><span className="private-admin-mark"><Wallet size={19} /></span><span>ORBIT <i>OPERATIONS</i></span></div>
          <div className="private-admin-intro-copy">
            <p className="private-admin-eyebrow">PRIVATE ACCOUNT MANAGEMENT</p>
            <h1>Every account.<br />In clear view.</h1>
            <p>One considered workspace for member records, account balances, activity, and card controls.</p>
          </div>
          <div className="private-admin-intro-features">
            <div><span>01</span><p><b>Member directory</b><small>Find accounts by Service ID</small></p></div>
            <div><span>02</span><p><b>Account operations</b><small>Review details and balance history</small></p></div>
            <div><span>03</span><p><b>Records &amp; cards</b><small>Keep activity and linked cards in order</small></p></div>
          </div>
          <span className="private-admin-intro-note">AUTHORIZED ACCESS ONLY <i /> PRIVATE WORKSPACE</span>
        </section>
        <form autoComplete="off" className="private-admin-login" onSubmit={signIn}>
          <p className="private-admin-eyebrow">WELCOME BACK</p>
          <h2>Administrator sign in</h2>
          <p className="private-admin-muted">Sign in with your authorized administrator email and password.</p>
          {adminStatus === "denied" && error && <p className="private-admin-error" role="status">{error}</p>}
          <label>Admin email<input autoComplete="off" name="admin-access-email" onChange={(event) => setEmail(event.target.value)} onFocus={() => setCredentialsEditable(true)} onPointerDown={(event) => { event.currentTarget.readOnly = false; setCredentialsEditable(true); }} placeholder="Enter admin email" readOnly={!credentialsEditable} required type="email" value={email} /></label>
          <label>Password
            <span className="private-admin-password-field">
              <input autoComplete="off" name="admin-access-password" onChange={(event) => setPassword(event.target.value)} onFocus={() => setCredentialsEditable(true)} onPointerDown={(event) => { event.currentTarget.readOnly = false; setCredentialsEditable(true); }} placeholder="Enter your password" readOnly={!credentialsEditable} required type={showPassword ? "text" : "password"} value={password} />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
              </button>
            </span>
          </label>
          {error && adminStatus !== "denied" && <p className="private-admin-error" role="alert">{error}</p>}
          <button className="private-admin-primary" disabled={busy} type="submit">{busy ? "Signing in…" : adminStatus === "denied" ? "Switch to admin account" : "Sign in securely"}</button>
          <p className="private-admin-login-footnote">Access is provisioned for one authorized account. Registration is closed.</p>
        </form>
      </main>
    );
  }

  return (
    <main className="private-admin">
      <header className="private-admin-header">
        <div className="private-admin-brand"><span className="private-admin-mark"><Wallet size={19} /></span><span><b>ORBIT</b><small>PRIVATE ADMIN</small></span></div>
        <div className="private-admin-header-actions">
          <span>{session?.user?.email}</span>
          <button aria-label="Refresh records" className="private-admin-icon-button" disabled={busy} onClick={() => refresh().catch((caughtError) => setError(caughtError instanceof Error ? caughtError.message : "Could not refresh records."))} type="button"><RefreshCw size={16} /></button>
          <button className="private-admin-secondary" disabled={busy} onClick={signOut} type="button"><LogOut size={15} />Sign out</button>
        </div>
      </header>

      <div className="private-admin-main">
        <section className="private-admin-title">
          <div><p className="private-admin-eyebrow">ACCOUNT OPERATIONS</p><h1>Service member accounts</h1><p>Manage individual account details, balances, activity, and cards.</p></div>
          <span className="private-admin-count"><Users size={15} />{users.length} SERVICE IDs</span>
        </section>

        {error && <p className="private-admin-banner is-error" role="alert">{error}</p>}
        {message && <p className="private-admin-banner is-success" role="status">{message}</p>}

        <div className="private-admin-layout">
          <aside className="private-admin-users">
            <div className="private-admin-section-heading"><div><p className="private-admin-eyebrow">DIRECTORY</p><h2>Service IDs</h2></div><b>{filteredUsers.length}</b></div>
            <label className="private-admin-search"><Search size={16} /><input aria-label="Search Service IDs" onChange={(event) => setSearch(event.target.value)} placeholder="Search members" value={search} /></label>
            <div className="private-admin-user-list">
              {filteredUsers.map((row) => (
                <button aria-current={selectedUserId === row.user_id ? "true" : undefined} className={selectedUserId === row.user_id ? "is-selected" : ""} key={row.user_id} onClick={() => { setSelectedUserId(row.user_id); setExpandedAdminSection(null); setMessage(""); setError(""); }} type="button">
                  <span className="private-admin-avatar">{(row.display_name || row.service_id || "S").slice(0, 1).toUpperCase()}</span>
                  <span className="private-admin-user-copy"><b>{row.service_id}</b><small>{row.display_name}</small></span>
                  <span className="private-admin-user-chevron">›</span>
                </button>
              ))}
              {!filteredUsers.length && <p className="private-admin-empty">No matching Service IDs.</p>}
            </div>
          </aside>

          <section className="private-admin-details">
            {!selectedUser || !userData ? (
              <div className="private-admin-panel private-admin-empty-detail"><Users size={22} /><p>Select a Service ID to view its records.</p></div>
            ) : (
              <>
                <section className="private-admin-member-heading">
                  <div><p className="private-admin-eyebrow">SELECTED SERVICE ID</p><h2>{selectedUser.service_id}</h2><p>{selectedUser.display_name}{selectedUser.email ? ` · ${selectedUser.email}` : ""}</p></div>
                  <div className="private-admin-balance-pills">
                    <span><small>CHECKING</small><b>{formatMinorUnits(Number(selectedUser.checking_balance_cents) || 0)}</b></span>
                    <span><small>SAVINGS</small><b>{formatMinorUnits(Number(selectedUser.savings_balance_cents) || 0)}</b></span>
                  </div>
                </section>

                <section className="private-admin-section">
                  <div className="private-admin-section-heading"><div><p className="private-admin-eyebrow">ACCOUNTS</p><h2>Balances &amp; details</h2></div></div>
                  <div className="private-admin-account-grid">
                    {userData.accounts.map((account) => {
                      const form = accountForms[account.id] || accountFormValue(account);
                      const adjustment = adjustments[account.id] || { operation: "add", amount: "", note: "" };
                      const accountSectionId = `account:${account.id}`;
                      const accountDetailsId = `private-admin-account-details-${account.id}`;
                      const accountExpanded = expandedAdminSection === accountSectionId;
                      return (
                        <article className="private-admin-panel private-admin-account" key={account.id}>
                          <button
                            aria-controls={accountDetailsId}
                            aria-expanded={accountExpanded}
                            className="private-admin-account-heading private-admin-account-toggle"
                            onClick={() => setExpandedAdminSection(accountExpanded ? null : accountSectionId)}
                            type="button"
                          >
                            <span><Wallet size={17} /></span>
                            <div><b>{account.display_name}</b><small>{account.account_type.toUpperCase()} · •••• {account.account_suffix}</small></div>
                            <ChevronDown aria-hidden="true" className="private-admin-disclosure-icon" size={14} />
                            <strong>{formatMinorUnits(Number(account.balance_cents))}</strong>
                          </button>
                          <div className="private-admin-account-body" hidden={!accountExpanded} id={accountDetailsId}>
                            <form className="private-admin-form-grid" onSubmit={(event) => submitAccount(event, account.id)}>
                              <label>Account name<input maxLength={60} onChange={(event) => updateAccountForm(account.id, "name", event.target.value)} required value={form.name} /></label>
                              <label className="private-admin-full-width">Account number<input autoComplete="off" inputMode="numeric" maxLength={17} minLength={8} onChange={(event) => updateAccountForm(account.id, "accountNumber", event.target.value.replace(/\D/g, "").slice(0, 17))} pattern="[0-9]{8,17}" required value={form.accountNumber} /></label>
                              <label className="private-admin-full-width">Routing number<input inputMode="numeric" maxLength={9} onChange={(event) => updateAccountForm(account.id, "routingNumber", event.target.value.replace(/\D/g, "").slice(0, 9))} pattern="[0-9]{9}" required value={form.routingNumber} /></label>
                              <button className="private-admin-secondary private-admin-full-width" disabled={busy} type="submit"><Pencil size={14} />Save account details</button>
                            </form>
                            <form className="private-admin-adjust-form" onSubmit={(event) => submitAdjustment(event, account.id)}>
                              <div className="private-admin-adjust-heading"><b>Adjust balance</b><span>Creates a history entry</span></div>
                              <div className="private-admin-adjust-row">
                                <select aria-label="Balance adjustment" onChange={(event) => updateAdjustment(account.id, "operation", event.target.value)} value={adjustment.operation}><option value="add">Add</option><option value="subtract">Subtract</option></select>
                                <input aria-label="Adjustment amount" inputMode="decimal" onChange={(event) => updateAdjustment(account.id, "amount", event.target.value)} placeholder="0.00" value={adjustment.amount} />
                                <button aria-label={adjustment.operation === "add" ? "Add balance" : "Subtract balance"} className="private-admin-primary" disabled={busy} type="submit">{adjustment.operation === "add" ? <ArrowDownToLine size={15} /> : <ArrowUpFromLine size={15} />}</button>
                              </div>
                              <label className="private-admin-adjust-reason">
                                Reason for balance change
                                <input aria-label="Reason for balance change" maxLength={120} onChange={(event) => updateAdjustment(account.id, "note", event.target.value)} placeholder={adjustment.operation === "add" ? "Added from (required)" : "Withdrawn for (required)"} required value={adjustment.note} />
                              </label>
                            </form>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                <section className="private-admin-section">
                  <button
                    aria-controls="private-admin-transactions-content"
                    aria-expanded={expandedAdminSection === "transactions"}
                    className="private-admin-section-heading private-admin-section-toggle"
                    onClick={() => setExpandedAdminSection(expandedAdminSection === "transactions" ? null : "transactions")}
                    type="button"
                  >
                    <div><p className="private-admin-eyebrow">ACTIVITY</p><h2>Transaction history</h2></div>
                    <ChevronDown aria-hidden="true" className="private-admin-disclosure-icon" size={14} />
                    <span>{userData.transactions.length} records</span>
                  </button>
                  <div className="private-admin-accordion-content" hidden={expandedAdminSection !== "transactions"} id="private-admin-transactions-content">
                  <form className="private-admin-panel private-admin-transaction-form" id="admin-transaction-form" onSubmit={submitTransaction}>
                    <div className="private-admin-form-title"><b>{transactionForm.id ? "Edit transaction" : "Add transaction"}</b>{transactionForm.id && <button className="private-admin-text-button" onClick={() => setTransactionForm(transactionFormValue(null, userData.accounts[0]?.id))} type="button">Cancel edit</button>}</div>
                    <div className="private-admin-form-grid">
                      <label>Account<select onChange={(event) => setTransactionForm((current) => ({ ...current, accountId: event.target.value }))} required value={transactionForm.accountId}>{userData.accounts.map((account) => <option key={account.id} value={account.id}>{account.display_name}</option>)}</select></label>
                      <label>Merchant / description<input maxLength={100} onChange={(event) => setTransactionForm((current) => ({ ...current, merchant: event.target.value }))} required value={transactionForm.merchant} /></label>
                      <label>Category<select onChange={(event) => setTransactionForm((current) => ({ ...current, category: event.target.value }))} value={transactionForm.category}>{transactionCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
                      <label>Direction<select onChange={(event) => setTransactionForm((current) => ({ ...current, direction: event.target.value }))} value={transactionForm.direction}><option value="outgoing">Outgoing</option><option value="incoming">Incoming</option></select></label>
                      <label>Amount<input inputMode="decimal" onChange={(event) => setTransactionForm((current) => ({ ...current, amount: event.target.value }))} placeholder="0.00" required value={transactionForm.amount} /></label>
                      <label>Date<input onChange={(event) => setTransactionForm((current) => ({ ...current, date: event.target.value }))} required type="date" value={transactionForm.date} /></label>
                      <label>Time<input maxLength={30} onChange={(event) => setTransactionForm((current) => ({ ...current, time: event.target.value }))} required value={transactionForm.time} /></label>
                      <label className="private-admin-full-width">Additional details<input maxLength={240} onChange={(event) => setTransactionForm((current) => ({ ...current, detail: event.target.value }))} value={transactionForm.detail} /></label>
                    </div>
                    <button className="private-admin-primary" disabled={busy} type="submit">{transactionForm.id ? "Save transaction" : <><Plus size={15} />Add transaction</>}</button>
                  </form>
                  <div className="private-admin-transaction-list">
                    {userData.transactions.map((transaction) => {
                      const account = userData.accounts.find((row) => row.id === transaction.account_id);
                      const amountCents = Number(transaction.amount_cents);
                      const transactionTitle = transaction.category === "Adjustment"
                        ? amountCents > 0 ? "Balance added" : "Balance withdrawn"
                        : transaction.merchant;
                      return (
                        <article className="private-admin-transaction" key={transaction.id}>
                          <span className={`private-admin-transaction-mark ${amountCents > 0 ? "is-incoming" : ""}`}>{amountCents > 0 ? "+" : "−"}</span>
                          <div className="private-admin-transaction-copy">
                            <b>{transactionTitle}</b>
                            <small>{transaction.category} · {account?.display_name || "Account"} · {transaction.transaction_date} · {transaction.transaction_time}</small>
                            {transaction.detail && <small className="private-admin-transaction-reason">{transaction.detail}</small>}
                          </div>
                          <strong className={amountCents > 0 ? "is-incoming" : ""}>{amountCents > 0 ? "+" : "−"}{formatMinorUnits(Math.abs(amountCents))}</strong>
                          <button aria-label={`Edit ${transactionTitle}`} className="private-admin-icon-button" disabled={busy} onClick={() => startTransactionEdit(transaction)} type="button"><Pencil size={14} /></button>
                          <button aria-label={`Delete ${transactionTitle}`} className="private-admin-icon-button is-danger" disabled={busy} onClick={() => deleteTransaction(transaction)} type="button"><Trash2 size={14} /></button>
                        </article>
                      );
                    })}
                    {!userData.transactions.length && <p className="private-admin-empty">No transactions for this Service ID yet.</p>}
                  </div>
                  </div>
                </section>

                <section className="private-admin-section">
                  <button
                    aria-controls="private-admin-cards-content"
                    aria-expanded={expandedAdminSection === "cards"}
                    className="private-admin-section-heading private-admin-section-toggle"
                    onClick={() => setExpandedAdminSection(expandedAdminSection === "cards" ? null : "cards")}
                    type="button"
                  >
                    <div><p className="private-admin-eyebrow">CARDS</p><h2>Linked cards</h2></div>
                    <ChevronDown aria-hidden="true" className="private-admin-disclosure-icon" size={14} />
                    <span>{userData.cards.length} cards</span>
                  </button>
                  <div className="private-admin-accordion-content" hidden={expandedAdminSection !== "cards"} id="private-admin-cards-content">
                  <form className="private-admin-panel private-admin-card-form" onSubmit={submitCard}>
                    <div className="private-admin-form-title"><b>{cardForm.id ? "Edit card" : "Add card"}</b>{cardForm.id && <button className="private-admin-text-button" onClick={() => setCardForm(cardFormValue())} type="button">Cancel edit</button>}</div>
                    <div className="private-admin-form-grid">
                      <label>Card name<input maxLength={60} onChange={(event) => setCardForm((current) => ({ ...current, name: event.target.value }))} required value={cardForm.name} /></label>
                      <label>Cardholder<input maxLength={80} onChange={(event) => setCardForm((current) => ({ ...current, cardholder: event.target.value }))} required value={cardForm.cardholder} /></label>
                      <label>Linked account<select onChange={(event) => setCardForm((current) => ({ ...current, accountId: event.target.value }))} required value={cardForm.accountId}>{userData.accounts.map((account) => <option key={account.id} value={account.id}>{account.display_name}</option>)}</select></label>
                      <label>Card ending<input inputMode="numeric" maxLength={4} onChange={(event) => setCardForm((current) => ({ ...current, suffix: event.target.value.replace(/\D/g, "").slice(0, 4) }))} pattern="[0-9]{4}" required value={cardForm.suffix} /></label>
                      <label>Network<select onChange={(event) => setCardForm((current) => ({ ...current, network: event.target.value }))} value={cardForm.network}>{cardNetworks.map((network) => <option key={network}>{network}</option>)}</select></label>
                      <label>Status<select onChange={(event) => setCardForm((current) => ({ ...current, status: event.target.value }))} value={cardForm.status}><option value="active">Active</option><option value="locked">Locked</option></select></label>
                    </div>
                    <button className="private-admin-primary" disabled={busy} type="submit">{cardForm.id ? "Save card" : <><Plus size={15} />Add card</>}</button>
                  </form>
                  <div className="private-admin-card-list">
                    {userData.cards.map((card) => {
                      const account = userData.accounts.find((row) => row.id === card.account_id);
                      return (
                        <article className="private-admin-card-row" key={card.id}>
                          <span className="private-admin-card-icon"><CreditCard size={17} /></span>
                          <div><b>{card.card_name}</b><small>{card.network} · •••• {card.card_suffix} · {account?.display_name || "Account"} · {card.status}</small></div>
                          <button aria-label={`Edit ${card.card_name}`} className="private-admin-icon-button" disabled={busy} onClick={() => setCardForm(cardFormValue(card))} type="button"><Pencil size={14} /></button>
                          <button aria-label={`Delete ${card.card_name}`} className="private-admin-icon-button is-danger" disabled={busy} onClick={() => deleteCard(card)} type="button"><Trash2 size={14} /></button>
                        </article>
                      );
                    })}
                    {!userData.cards.length && <p className="private-admin-empty">No cards are linked to this Service ID.</p>}
                  </div>
                  </div>
                </section>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
