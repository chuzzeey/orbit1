"use client";

import Link from "next/link";
import { useState } from "react";
import { AppIcon } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";

export default function ProfilePage() {
  const { user, balancesVisible, setBalancesVisible, updateDisplayName } = useDashboard();
  const [name, setName] = useState(user);
  const [profileFields, setProfileFields] = useState({
    legalName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    address: "",
    addressExtra: "",
    city: "",
    region: "",
    postalCode: "",
    country: "",
  });
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  function saveProfile(event) {
    event.preventDefault();
    const message = updateDisplayName(name);
    setError(message);
    setSavedMessage(message ? "" : "Display name saved for this browser session. Other details remain only in this page preview.");
  }

  function updateProfileField(field, value) {
    setProfileFields((current) => ({ ...current, [field]: value }));
    setSavedMessage("");
  }

  return (
    <div className="banking-page profile-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">PREFERENCES</p>
          <h1>Profile & preferences</h1>
          <p>Manage the personal details available in this experience.</p>
        </div>
      </header>

      <div className="profile-page-grid">
        <section className="banking-panel profile-details-panel">
          <div className="banking-panel-heading">
            <div><p className="banking-eyebrow">PERSONAL INFORMATION</p><h2>Your profile</h2></div>
            <span className="profile-avatar-large" aria-hidden="true">{user.slice(0, 1).toUpperCase()}</span>
          </div>
          <form onSubmit={saveProfile}>
            <div className="profile-field-section">
              <h3>Identity & contact</h3>
              <div className="profile-field-grid">
                <label htmlFor="profile-display-name">Display name<input id="profile-display-name" autoComplete="nickname" maxLength={32} onChange={(event) => { setName(event.target.value); setError(""); setSavedMessage(""); }} required value={name} /></label>
                <label htmlFor="profile-legal-name">Full legal name<input autoComplete="name" id="profile-legal-name" onChange={(event) => updateProfileField("legalName", event.target.value)} placeholder="Not provided" value={profileFields.legalName} /></label>
                <label htmlFor="profile-email">Email address<input autoComplete="email" id="profile-email" onChange={(event) => updateProfileField("email", event.target.value)} placeholder="name@example.test" type="email" value={profileFields.email} /></label>
                <label htmlFor="profile-phone">Mobile phone<input autoComplete="tel" id="profile-phone" onChange={(event) => updateProfileField("phone", event.target.value)} placeholder="(555) 010-0000" type="tel" value={profileFields.phone} /></label>
                <label htmlFor="profile-date-of-birth">Date of birth<input autoComplete="bday" id="profile-date-of-birth" onChange={(event) => updateProfileField("dateOfBirth", event.target.value)} type="date" value={profileFields.dateOfBirth} /></label>
              </div>
            </div>
            <div className="profile-field-section">
              <h3>Mailing address</h3>
              <div className="profile-field-grid">
                <label className="profile-field-full" htmlFor="profile-address">Street address<input autoComplete="address-line1" id="profile-address" onChange={(event) => updateProfileField("address", event.target.value)} placeholder="Not provided" value={profileFields.address} /></label>
                <label className="profile-field-full" htmlFor="profile-address-extra"><span>Apartment, suite, or unit <small>OPTIONAL</small></span><input autoComplete="address-line2" id="profile-address-extra" onChange={(event) => updateProfileField("addressExtra", event.target.value)} placeholder="Optional" value={profileFields.addressExtra} /></label>
                <label htmlFor="profile-city">City<input autoComplete="address-level2" id="profile-city" onChange={(event) => updateProfileField("city", event.target.value)} placeholder="Not provided" value={profileFields.city} /></label>
                <label htmlFor="profile-region">State or region<input autoComplete="address-level1" id="profile-region" onChange={(event) => updateProfileField("region", event.target.value)} placeholder="Not provided" value={profileFields.region} /></label>
                <label htmlFor="profile-postal-code">ZIP or postal code<input autoComplete="postal-code" id="profile-postal-code" onChange={(event) => updateProfileField("postalCode", event.target.value)} placeholder="Not provided" value={profileFields.postalCode} /></label>
                <label htmlFor="profile-country">Country<input autoComplete="country-name" id="profile-country" onChange={(event) => updateProfileField("country", event.target.value)} placeholder="Not provided" value={profileFields.country} /></label>
              </div>
            </div>
            <div className="profile-service-summary">
              <p className="banking-eyebrow">SERVICE PROFILE · ILLUSTRATIVE</p>
              <dl>
                <div><dt>Branch</dt><dd>U.S. Marine Corps</dd></div>
                <div><dt>Pay source</dt><dd>DFAS military pay · example only</dd></div>
                <div><dt>Service status</dt><dd>Not provided</dd></div>
              </dl>
            </div>
            {error && <p className="profile-form-error" role="alert">{error}</p>}
            {savedMessage && <p className="profile-form-success" role="status">{savedMessage}</p>}
            <button className="banking-submit-button" type="submit">Save profile preview</button>
          </form>
          <p className="profile-note">The display name is saved to this browser session. Other fields stay in page memory only. Do not enter real sensitive information.</p>
        </section>

        <section className="banking-panel profile-preferences-panel">
          <div className="banking-panel-heading"><div><p className="banking-eyebrow">PREFERENCES</p><h2>Privacy & session</h2></div></div>
          <div className="profile-preference-row">
            <span className="profile-preference-icon"><AppIcon name={balancesVisible ? "eye" : "eyeOff"} size={18} /></span>
            <span><b>Show balances</b><small>Hide account and activity amounts from view</small></span>
            <button aria-pressed={!balancesVisible} className={balancesVisible ? "card-toggle" : "card-toggle active"} onClick={() => setBalancesVisible((visible) => !visible)} type="button">
              <span />
              <span className="visually-hidden">{balancesVisible ? "Hide balances" : "Show balances"}</span>
            </button>
          </div>
          <div className="profile-session-info">
            <AppIcon name="lock" size={17} />
            <p><b>Browser-only session</b><small>This interface does not connect to a bank or store real customer records.</small></p>
          </div>
          <Link className="profile-help-link" href="/#faq"><AppIcon name="help" size={16} />Help & concept information</Link>
        </section>
      </div>
    </div>
  );
}
