"use client";

import Link from "next/link";
import { Camera, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { AppIcon } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import ScrollReveal from "../../scroll-reveal";

const maxProfilePhotoBytes = 5 * 1024 * 1024;
const maxProfilePhotoDataLength = 1_000_000;

function decodeImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This image could not be opened. Try a different file."));
    };
    image.src = objectUrl;
  });
}

export default function ProfilePage() {
  const { user, profileImage, setProfileImage, balancesVisible, setBalancesVisible, updateDisplayName, requestSignOut } = useDashboard();
  const photoInputRef = useRef(null);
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
  const [photoError, setPhotoError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const [processingPhoto, setProcessingPhoto] = useState(false);

  function saveProfile(event) {
    event.preventDefault();
    const message = updateDisplayName(name);
    setError(message);
    setSavedMessage(message ? "" : "Display name saved for this browser session. Other details remain only in this page.");
  }

  function updateProfileField(field, value) {
    setProfileFields((current) => ({ ...current, [field]: value }));
    setSavedMessage("");
  }

  async function handlePhotoSelection(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setPhotoError("");
    setPhotoMessage("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > maxProfilePhotoBytes) {
      setPhotoError("Choose an image smaller than 5 MB.");
      return;
    }

    setProcessingPhoto(true);
    try {
      const image = await decodeImageFile(file);
      if (image.naturalWidth * image.naturalHeight > 40_000_000) {
        throw new Error("This image is too large to process. Choose a smaller image.");
      }

      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image. Try another file.");

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL("image/jpeg", 0.82);
      if (imageData.length > maxProfilePhotoDataLength) {
        throw new Error("This image could not be compressed enough to save. Choose a simpler photo.");
      }

      setProfileImage(imageData);
      setPhotoMessage("Profile photo updated for this browser session.");
    } catch (caughtError) {
      setPhotoError(caughtError instanceof Error ? caughtError.message : "The photo could not be processed.");
    } finally {
      setProcessingPhoto(false);
    }
  }

  function removeProfilePhoto() {
    setProfileImage("");
    setPhotoError("");
    setPhotoMessage("Profile photo removed.");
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

      <section className="banking-panel profile-identity-panel" aria-label="Profile photo" data-reveal="up">
        <span className="profile-avatar-large">
          <span aria-hidden="true">{profileImage ? <img alt="" src={profileImage} /> : user.slice(0, 1).toUpperCase()}</span>
          <button
            aria-label={profileImage ? "Change profile photo" : "Upload profile photo"}
            aria-describedby="profile-photo-guidance"
            className="profile-avatar-edit"
            disabled={processingPhoto}
            onClick={() => photoInputRef.current?.click()}
            title={profileImage ? "Change profile photo" : "Upload profile photo"}
            type="button"
          >
            <Camera aria-hidden="true" size={14} />
          </button>
        </span>
        <div className="profile-identity-copy">
          <p className="banking-eyebrow">PERSONAL PROFILE</p>
          <h2>{user}</h2>
          <p>Keep your profile recognizable across your Orbit experience.</p>
        </div>
        <div className="profile-photo-actions">
          <input
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose profile photo"
            hidden
            onChange={handlePhotoSelection}
            ref={photoInputRef}
            type="file"
          />
          <button
            aria-describedby="profile-photo-guidance"
            className="profile-upload-button"
            disabled={processingPhoto}
            onClick={() => photoInputRef.current?.click()}
            type="button"
          >
            <Camera aria-hidden="true" size={16} />
            {processingPhoto ? "Preparing photo…" : profileImage ? "Change photo" : "Upload profile photo"}
          </button>
          {profileImage && (
            <button className="profile-remove-button" onClick={removeProfilePhoto} type="button">
              <Trash2 aria-hidden="true" size={15} />
              Remove
            </button>
          )}
          <small className="profile-photo-guidance" id="profile-photo-guidance">JPG, PNG or WebP · Up to 5 MB</small>
        </div>
        {(photoError || photoMessage) && (
          <p className={photoError ? "profile-photo-message is-error" : "profile-photo-message"} role={photoError ? "alert" : "status"}>
            {photoError || photoMessage}
          </p>
        )}
      </section>

      <div className="profile-page-grid">
        <section className="banking-panel profile-details-panel" data-reveal="left">
          <div className="banking-panel-heading">
            <div><p className="banking-eyebrow">PERSONAL INFORMATION</p><h2>Your details</h2></div>
          </div>
          <form onSubmit={saveProfile}>
            <div className="profile-field-section" data-reveal="up">
              <h3>Identity & contact</h3>
              <div className="profile-field-grid">
                <label htmlFor="profile-display-name">Display name<input id="profile-display-name" autoComplete="nickname" maxLength={32} onChange={(event) => { setName(event.target.value); setError(""); setSavedMessage(""); }} required value={name} /></label>
                <label htmlFor="profile-legal-name">Full legal name<input autoComplete="name" id="profile-legal-name" onChange={(event) => updateProfileField("legalName", event.target.value)} placeholder="Not provided" value={profileFields.legalName} /></label>
                <label htmlFor="profile-email">Email address<input autoComplete="email" id="profile-email" onChange={(event) => updateProfileField("email", event.target.value)} placeholder="name@example.test" type="email" value={profileFields.email} /></label>
                <label htmlFor="profile-phone">Mobile phone<input autoComplete="tel" id="profile-phone" onChange={(event) => updateProfileField("phone", event.target.value)} placeholder="(555) 010-0000" type="tel" value={profileFields.phone} /></label>
                <label htmlFor="profile-date-of-birth">Date of birth<input autoComplete="bday" id="profile-date-of-birth" onChange={(event) => updateProfileField("dateOfBirth", event.target.value)} type="date" value={profileFields.dateOfBirth} /></label>
              </div>
            </div>
            <div className="profile-field-section" data-reveal="up" data-reveal-delay="1">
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
            {error && <p className="profile-form-error" role="alert">{error}</p>}
            {savedMessage && <p className="profile-form-success" role="status">{savedMessage}</p>}
            <button className="banking-submit-button" type="submit">Save profile</button>
          </form>
          <p className="profile-note">The display name and photo are saved to this browser session. Other fields stay in page memory only. Do not enter real sensitive information.</p>
        </section>

        <aside className="profile-side-column">
          <section className="banking-panel profile-preferences-panel" data-reveal="right">
            <div className="banking-panel-heading"><div><p className="banking-eyebrow">PREFERENCES</p><h2>Privacy &amp; session</h2></div></div>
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
            <Link className="profile-help-link" href="/dashboard/help"><AppIcon name="help" size={16} />Help &amp; concept information</Link>
          </section>

          <section className="banking-panel profile-service-panel" data-reveal="right" data-reveal-delay="1">
            <div className="banking-panel-heading">
              <div><p className="banking-eyebrow">ILLUSTRATIVE DETAILS</p><h2>Service profile</h2></div>
            </div>
            <div className="profile-service-summary">
              <dl>
                <div><dt>Branch</dt><dd>U.S. Marine Corps</dd></div>
                <div><dt>Pay source</dt><dd>DFAS military pay · example only</dd></div>
                <div><dt>Service status</dt><dd>Not provided</dd></div>
              </dl>
            </div>
          </section>
        </aside>
      </div>
      <button
        aria-haspopup="dialog"
        className="profile-mobile-signout"
        onClick={(event) => requestSignOut(event.currentTarget)}
        type="button"
      >
        <AppIcon name="logout" size={16} />
        Sign out
      </button>
      <ScrollReveal />
    </div>
  );
}
