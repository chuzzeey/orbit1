"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppIcon, TransactionRow } from "./dashboard-components";
import { DashboardContext } from "./dashboard-context";
import { checkingBalanceCents, initialTransactions } from "./dashboard-data";
import { getSupabaseClient } from "../../lib/supabase-client";

const navigationGroups = [
  {
    label: "",
    items: [{ href: "/dashboard", label: "Overview", icon: "home" }],
  },
  {
    label: "BANKING",
    items: [
      { href: "/dashboard/accounts", label: "Accounts", icon: "accounts" },
      { href: "/dashboard/cards", label: "Cards", icon: "card" },
      { href: "/dashboard/transactions", label: "Transactions", icon: "activity" },
    ],
  },
  {
    label: "PAYMENTS",
    items: [
      { href: "/dashboard/transfer", label: "Send money", icon: "transfer" },
      { href: "/dashboard/receive", label: "Receive money", icon: "receive" },
    ],
  },
];

const mobileNavigation = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/dashboard/accounts", label: "Accounts", icon: "accounts" },
  { href: "/dashboard/cards", label: "Cards", icon: "card" },
  { href: "/dashboard/profile", label: "Profile", icon: "profile" },
];

function isStoredTransaction(transaction) {
  return transaction
    && (typeof transaction.id === "number" || typeof transaction.id === "string")
    && typeof transaction.merchant === "string"
    && typeof transaction.detail === "string"
    && typeof transaction.category === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(transaction.date)
    && typeof transaction.time === "string"
    && Number.isFinite(transaction.amount);
}

function isStoredProfileImage(value) {
  return value === undefined
    || value === ""
    || (typeof value === "string"
      && value.length <= 1_000_000
      && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value));
}

function isStoredPreviewState(value) {
  return value
    && value.version === 1
    && Number.isSafeInteger(value.balanceCents)
    && value.balanceCents >= 0
    && Array.isArray(value.transactions)
    && value.transactions.every(isStoredTransaction)
    && typeof value.cardLocked === "boolean"
    && isStoredProfileImage(value.profileImage);
}

function getAuthDisplayName(authUser) {
  const metadata = authUser.user_metadata || {};
  const candidates = [metadata.display_name, metadata.full_name, metadata.name, metadata.service_id];
  return candidates.find((candidate) => typeof candidate === "string" && candidate.trim())?.trim() || "Service member";
}

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState("");
  const [authUserId, setAuthUserId] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [stateLoaded, setStateLoaded] = useState(false);
  const [balanceCents, setBalanceCents] = useState(checkingBalanceCents);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [cardLocked, setCardLocked] = useState(false);
  const [profileImage, setProfileImage] = useState("");
  const [balancesVisible, setBalancesVisible] = useState(true);
  const [notice, setNotice] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const notificationMenuRef = useRef(null);
  const notificationButtonRef = useRef(null);
  const signOutModalRef = useRef(null);
  const signOutTriggerRef = useRef(null);
  const signOutCancelRef = useRef(null);
  const signOutInProgressRef = useRef(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("orbit-theme");
    if (savedTheme === "dark") setTheme("dark");
  }, []);

  useEffect(() => {
    const themeColor = theme === "dark" ? "#080d09" : "#f6f7f0";
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute("content", themeColor);
    });
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem("orbit-theme", nextTheme);
  }

  useEffect(() => {
    let active = true;
    let activeUserId = "";
    let supabase;

    function handleAuthSession(session) {
      if (!active) return;
      if (!session) {
        if (signOutInProgressRef.current) return;
        activeUserId = "";
        setAuthUserId("");
        setUser("");
        setStateLoaded(false);
        setAuthorized(false);
        setBalanceCents(checkingBalanceCents);
        setTransactions(initialTransactions);
        setCardLocked(false);
        setProfileImage("");
        router.replace("/login");
        return;
      }

      if (activeUserId === session.user.id) return;
      activeUserId = session.user.id;
      setAuthorized(false);
      setStateLoaded(false);
      setBalanceCents(checkingBalanceCents);
      setTransactions(initialTransactions);
      setCardLocked(false);
      setProfileImage("");

      const metadataName = getAuthDisplayName(session.user);
      let displayName = metadataName;
      let savedState;
      try {
        const savedDisplayName = window.sessionStorage.getItem(`orbit-demo-display-name:${session.user.id}`);
        if (savedDisplayName?.trim()) displayName = savedDisplayName.trim();
        const storageKey = `orbit-demo-state:${session.user.id}`;
        savedState = window.sessionStorage.getItem(storageKey);
        if (!savedState) {
          savedState = window.sessionStorage.getItem(`orbit-demo-state:${metadataName.toLowerCase()}`);
          if (!savedState && metadataName.toLowerCase() === "anthony") {
            savedState = window.sessionStorage.getItem("orbit-demo-state:brandon");
          }
          if (savedState) window.sessionStorage.setItem(storageKey, savedState);
        }
        if (savedState) {
          const parsedState = JSON.parse(savedState);
          if (!isStoredPreviewState(parsedState)) {
            throw new Error("The saved account state has an unexpected format.");
          }
          const seededTransactionsById = new Map(initialTransactions.map((transaction) => [String(transaction.id), transaction]));
          setBalanceCents(parsedState.balanceCents);
          setTransactions(parsedState.transactions.map((transaction) => {
            const seededTransaction = seededTransactionsById.get(String(transaction.id));
            return seededTransaction ? { ...transaction, ...seededTransaction } : transaction;
          }));
          setCardLocked(parsedState.cardLocked);
          setProfileImage(parsedState.profileImage || "");
        }
      } catch (error) {
        activeUserId = "";
        setSessionError(error instanceof SyntaxError
          ? "The saved account state could not be read. Sign out and sign in again to continue."
          : error instanceof Error && error.message === "The saved account state has an unexpected format."
            ? error.message
            : "This browser blocked the saved account state. Enable session storage, then sign in again.");
        return;
      }

      setSessionError("");
      setAuthUserId(session.user.id);
      setUser(displayName);
      setStateLoaded(true);
      setAuthorized(true);
    }

    try {
      supabase = getSupabaseClient();
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : "Supabase authentication is not configured.");
      return undefined;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleAuthSession(session);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setSessionError("Could not verify your Supabase session. Sign in again to continue.");
        return;
      }
      handleAuthSession(data.session);
    }).catch(() => {
      if (active) setSessionError("Could not verify your Supabase session. Check your connection and try again.");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    if (!stateLoaded || !authUserId) return;
    try {
      window.sessionStorage.setItem(
        `orbit-demo-state:${authUserId}`,
        JSON.stringify({ version: 1, balanceCents, transactions, cardLocked, profileImage }),
      );
    } catch {
      setSessionError("The browser could not save this account state. Check session storage before continuing.");
    }
  }, [stateLoaded, authUserId, balanceCents, transactions, cardLocked, profileImage]);

  useEffect(() => {
    if (!notificationsOpen) return undefined;

    function closeOnOutsideClick(event) {
      if (!notificationMenuRef.current?.contains(event.target)) setNotificationsOpen(false);
    }

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        notificationButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    setNotificationsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!signOutOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (isSigningOut) {
      signOutModalRef.current?.focus();
    } else {
      signOutCancelRef.current?.focus();
    }

    function handleSignOutKeyDown(event) {
      if (event.key === "Escape") {
        closeSignOutModal();
      }
      if (event.key === "Tab") {
        const focusable = signOutModalRef.current?.querySelectorAll("button:not(:disabled)");
        const first = focusable?.[0];
        const last = focusable?.[focusable.length - 1];
        if (!focusable?.length) {
          event.preventDefault();
          signOutModalRef.current?.focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener("keydown", handleSignOutKeyDown);
    return () => {
      document.removeEventListener("keydown", handleSignOutKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [signOutOpen, isSigningOut]);

  function updateDisplayName(nextName) {
    const displayName = nextName.trim();
    if (!displayName) return "Enter a display name.";
    if (!authUserId) return "Your sign-in session has expired. Sign in again before changing your profile.";

    try {
      window.sessionStorage.setItem(`orbit-demo-display-name:${authUserId}`, displayName);
      setUser(displayName);
      setNotice("Profile name updated for this browser session.");
      return "";
    } catch {
      return "The browser could not save this profile change. Check session storage and try again.";
    }
  }

  function closeSignOutModal() {
    if (isSigningOut) return;
    setSignOutOpen(false);
    setSignOutError("");
    signOutTriggerRef.current?.focus();
  }

  async function confirmSignOut() {
    if (signOutInProgressRef.current) return;
    signOutInProgressRef.current = true;
    setIsSigningOut(true);
    setSignOutError("");
    const signOutStartedAt = Date.now();
    let errorMessage = "";

    try {
      const supabase = getSupabaseClient();
      try {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) {
          errorMessage = "Sign out could not be completed. Check your connection and try again.";
        }
      } catch {
        errorMessage = "Sign out could not be completed. Check your connection and try again.";
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : "Supabase sign out is unavailable.";
    }

    const remainingLoaderTime = Math.max(0, 5000 - (Date.now() - signOutStartedAt));
    await new Promise((resolve) => setTimeout(resolve, remainingLoaderTime));
    if (errorMessage) {
      signOutInProgressRef.current = false;
      setIsSigningOut(false);
      setSignOutError(errorMessage);
      return;
    }

    setSignOutOpen(false);
    setSignOutError("");
    router.replace("/login");
  }

  function recordDemoPayment({ payee, amountCents, category, memo = "" }) {
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > balanceCents) {
      throw new RangeError("Enter an amount within the available balance.");
    }
    if (!payee.trim() || !["Transfer", "Bills", "Travel"].includes(category) || typeof memo !== "string" || memo.length > 90) {
      throw new TypeError("Enter a recipient and choose a supported payment type.");
    }

    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    const paymentDetail = category === "Bills"
      ? "Bill payment"
      : category === "Travel"
        ? "Travel booking"
        : "Transfer";
    const detail = memo.trim() ? `${paymentDetail} · Note: ${memo.trim()}` : paymentDetail;
    const transaction = {
      id: Date.now(),
      merchant: category === "Travel" ? `Trip booking · ${payee.trim()}` : category === "Transfer" ? `Transfer to ${payee.trim()}` : payee.trim(),
      detail,
      category,
      date,
      time: now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      amount: -amountCents / 100,
    };

    setTransactions((current) => [transaction, ...current]);
    setBalanceCents((current) => current - amountCents);
    setNotice("The account activity was updated in this browser.");
  }

  if (sessionError) {
    return <main className="dashboard-guard"><p>{sessionError}</p><Link href="/login">Return to sign in</Link></main>;
  }
  if (!authorized) {
    return <main className="dashboard-guard" aria-live="polite">Fetching details…</main>;
  }

  const isOverview = pathname === "/dashboard";
  const pageTitles = {
    "/dashboard/accounts": "Accounts",
    "/dashboard/cards": "Your card",
    "/dashboard/convert": "Convert currency",
    "/dashboard/help": "Help & support",
    "/dashboard/profile": "Profile & preferences",
    "/dashboard/receive": "Receive money",
    "/dashboard/transactions": "Transactions",
    "/dashboard/transfer": "Send money",
  };
  const pageTitle = pathname.startsWith("/dashboard/accounts/")
    ? pathname.endsWith("/checking")
      ? "Everyday checking"
      : pathname.endsWith("/savings")
        ? "Orbit savings"
        : "Account details"
    : pathname.startsWith("/dashboard/transactions/")
      ? "Transaction details"
      : pageTitles[pathname] || "Overview";
  const backHref = pathname.startsWith("/dashboard/accounts/")
    ? "/dashboard/accounts"
    : pathname.startsWith("/dashboard/transactions/")
      ? "/dashboard/transactions"
      : "/dashboard";
  const notificationsVisible = isOverview && notificationsOpen;
  const isActive = (href) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
  const latestNotifications = transactions.slice(0, 5);
  const contextValue = {
    user,
    setUser,
    updateDisplayName,
    balanceCents,
    transactions,
    setTransactions,
    cardLocked,
    setCardLocked,
    profileImage,
    setProfileImage,
    balancesVisible,
    setBalancesVisible,
    notice,
    setNotice,
    recordDemoPayment,
  };

  return (
    <DashboardContext.Provider value={contextValue}>
      <div className="banking-app" data-theme={theme}>
        <div className={`banking-shell${notificationsVisible ? " notifications-open" : ""}`}>
          <aside className="banking-sidebar">
            <Link className="banking-brand" href="/" aria-label="Orbit home">
              <span className="brand-mini-mark" aria-hidden="true" />
              <span>orbit</span>
            </Link>
            <nav className="banking-navigation" aria-label="Personal banking">
              {navigationGroups.map((group) => (
                <div className="banking-navigation-group" key={group.label || "overview"}>
                  {group.label && <span className="banking-nav-label">{group.label}</span>}
                  {group.items.map((item) => (
                    <Link className={isActive(item.href) ? "active" : ""} href={item.href} key={item.href}>
                      <AppIcon name={item.icon} size={18} />
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div className="banking-sidebar-bottom">
              <Link className={`banking-profile-link${isActive("/dashboard/profile") ? " active" : ""}`} href="/dashboard/profile">
                <span className="banking-avatar" aria-hidden="true">
                  {profileImage ? <img alt="" src={profileImage} /> : user.slice(0, 1).toUpperCase()}
                </span>
                <span><b>{user}</b><small>Profile & preferences</small></span>
                <AppIcon name="chevron" size={15} />
              </Link>
              <Link className={`banking-support-link${isActive("/dashboard/help") ? " active" : ""}`} href="/dashboard/help"><AppIcon name="help" size={16} />Help & support</Link>
              <button
                aria-controls="sign-out-dialog"
                aria-expanded={signOutOpen}
                aria-haspopup="dialog"
                className="banking-signout-button"
                onClick={() => {
                  setSignOutError("");
                  setSignOutOpen(true);
                }}
                ref={signOutTriggerRef}
                type="button"
              >
                <AppIcon name="logout" size={16} />
                Sign out
              </button>
            </div>
          </aside>

          <div className={`banking-main${notificationsVisible ? " notifications-open" : ""}`}>
            <div aria-hidden="true" className={`banking-notification-backdrop${notificationsVisible ? " is-open" : ""}`} />
            <header className={`banking-topbar${notificationsVisible ? " is-notifications-open" : ""}${isOverview ? "" : " banking-topbar-page"}`}>
              {isOverview ? (
                <>
                  <Link className="banking-welcome-context" href="/dashboard/profile" aria-label={`Profile and preferences for ${user}`}>
                    <span className="banking-avatar banking-welcome-avatar" aria-hidden="true">
                      {profileImage ? <img alt="" src={profileImage} /> : user.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="banking-welcome-text">Welcome back, <b>{user}</b></span>
                  </Link>
                  <button
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    className="banking-theme-toggle"
                    onClick={toggleTheme}
                    title={theme === "dark" ? "Light mode" : "Dark mode"}
                    type="button"
                  >
                    {theme === "dark" ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
                  </button>
                  <div className="banking-notification-menu" ref={notificationMenuRef}>
                    <button
                      aria-controls="banking-notification-panel"
                      aria-expanded={notificationsVisible}
                      aria-label="Notifications"
                      className={`banking-notification-button${notificationsVisible ? " active" : ""}`}
                      onClick={() => setNotificationsOpen((open) => !open)}
                      ref={notificationButtonRef}
                      type="button"
                    >
                      <Bell aria-hidden="true" size={18} strokeWidth={1.8} />
                    </button>
                    <section
                      aria-hidden={!notificationsVisible}
                      aria-label="Recent notifications"
                      className={`banking-notification-panel${notificationsVisible ? " is-open" : ""}`}
                      id="banking-notification-panel"
                      inert={!notificationsVisible}
                    >
                      <div className="banking-notification-heading">
                        <div><p className="banking-eyebrow">LATEST ACTIVITY</p><h2>Notifications</h2></div>
                        <span className="banking-notification-count">LAST 5</span>
                      </div>
                      <div className="banking-notification-list" onClick={() => setNotificationsOpen(false)}>
                        {latestNotifications.length
                          ? latestNotifications.map((transaction) => <TransactionRow compact key={transaction.id} transaction={transaction} />)
                          : <p className="banking-notification-empty">No recent notifications.</p>}
                      </div>
                      <button
                        aria-label="Close notifications"
                        className="banking-notification-close"
                        onClick={() => {
                          setNotificationsOpen(false);
                          notificationButtonRef.current?.focus();
                        }}
                        type="button"
                      >
                        <X aria-hidden="true" size={15} />
                        <span>Close</span>
                      </button>
                    </section>
                  </div>
                </>
              ) : (
                <>
                  <Link aria-label={`Back to ${backHref === "/dashboard" ? "overview" : backHref.endsWith("accounts") ? "accounts" : "transactions"}`} className="banking-topbar-back" href={backHref}>
                    <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.8} />
                  </Link>
                  <span className="banking-topbar-page-title">{pageTitle}</span>
                  <button
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    className="banking-theme-toggle"
                    onClick={toggleTheme}
                    title={theme === "dark" ? "Light mode" : "Dark mode"}
                    type="button"
                  >
                    {theme === "dark" ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
                  </button>
                </>
              )}
            </header>

            <main className="banking-content">
              {notice && <div className="banking-notice" role="status"><span>{notice}</span><button aria-label="Dismiss notice" onClick={() => setNotice("")} type="button">×</button></div>}
              {children}
            </main>

            <footer className="banking-footer">
              <span>Need help?</span>
              <a href="mailto:identity@orbitbank.com">identity@orbitbank.com</a>
            </footer>

            <nav className="banking-mobile-nav" aria-label="Personal banking">
              {mobileNavigation.map((item) => (
                <Link className={isActive(item.href) ? "active" : ""} href={item.href} key={item.href}>
                  <AppIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {signOutOpen && (
          <div
            className="signout-modal-backdrop"
            onClick={(event) => {
              if (!isSigningOut && event.target === event.currentTarget) closeSignOutModal();
            }}
          >
            <section
              aria-describedby="sign-out-description"
              aria-labelledby="sign-out-title"
              aria-modal="true"
              aria-busy={isSigningOut}
              className="signout-modal"
              id="sign-out-dialog"
              ref={signOutModalRef}
              role="dialog"
              tabIndex={-1}
            >
              <span className="signout-modal-icon"><AppIcon name="logout" size={20} /></span>
              <p className="banking-eyebrow">END SESSION</p>
              <h2 id="sign-out-title">Sign out of Orbit?</h2>
              <p className="signout-modal-copy" id="sign-out-description">
                Your session will end. You’ll need your Service ID and access code to sign in again.
              </p>
              {signOutError && <p className="signout-modal-error" role="alert">{signOutError}</p>}
              <div className="signout-modal-actions">
                <button className="signout-cancel-button" disabled={isSigningOut} onClick={closeSignOutModal} ref={signOutCancelRef} type="button">
                  Stay signed in
                </button>
                <button className="signout-confirm-button" disabled={isSigningOut} onClick={confirmSignOut} type="button">
                  {isSigningOut && <span aria-hidden="true" className="signout-loading-spinner" />}
                  {isSigningOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            </section>
          </div>
        )}
        {isSigningOut && (
          <div aria-atomic="true" aria-live="polite" className="auth-loading-backdrop" role="status">
            <div className="auth-loading-panel">
              <div className="auth-loading-brand">
                <span aria-hidden="true" className="brand-mini-mark" />
                <span>orbit</span>
              </div>
              <div className="auth-loading-content">
                <span aria-hidden="true" className="auth-loading-orbit"><span /></span>
                <div>
                  <p className="auth-loading-label">SECURE SESSION</p>
                  <strong>Securing your session</strong>
                  <p className="auth-loading-copy">Your session is ending. You’ll be returned to sign in shortly.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardContext.Provider>
  );
}
