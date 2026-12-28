import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { api } from "../../services/apiClient";
import Modal from "./Modal";

const shared = [
  ["name", "Full name", "text", true, 100],
  ["department", "Department", "text", true, 120],
  ["session", "Academic session", "text", true, 12],
  ["email", "Email address", "email", true, 160],
  ["phone", "Phone number (optional)", "tel", false, 30],
];
const memberFields = [["college", "College", "text", true, 160], ["upazila", "Upazila", "text", true, 100]];
const alumniFields = [["profession", "Profession", "text", true, 120], ["organization", "Organization (optional)", "text", false, 160], ["country", "Country", "text", true, 100], ["city", "City (optional)", "text", false, 100]];

export default function ApplicationForm({ kind = "member", onClose }) {
  const alumni = kind === "alumni";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const errorRef = useRef(null);
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const photo = data.get("image");
    if (photo?.size && (!new Set(["image/jpeg", "image/png", "image/webp"]).has(photo.type) || photo.size > 5 * 1024 * 1024)) {
      setError("Choose a JPEG, PNG or WebP image no larger than 5 MB.");
      return;
    }
    if (!photo?.size) data.delete("image");
    data.set("consent", "true");
    data.set("showEmail", data.has("showEmail") ? "true" : "false");
    data.set("showPhone", data.has("showPhone") ? "true" : "false");
    setBusy(true); setError("");
    try {
      const result = await api(alumni ? "/alumni/submissions" : "/members/applications", { method: "POST", body: data });
      setReceipt(result.data);
    } catch (failure) {
      const details = failure.details && typeof failure.details === "object" ? Object.entries(failure.details).map(([field, message]) => `${field}: ${message}`).join(" ") : "";
      setError([failure.message || "Your application could not be sent. Please try again.", details].filter(Boolean).join(" "));
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally { setBusy(false); }
  };
  return <Modal title={alumni ? "Submit your alumni profile" : "Apply for Membership"} onClose={onClose} busy={busy}>
    {receipt ? <div className="public-state" role="status"><span className="public-success-mark" aria-hidden="true">✓</span><h3>Application received</h3><p>Thank you. Your {alumni ? "alumni profile" : "membership application"} is pending admin review. It will appear in the public directory only after approval.</p>{receipt.id && <p className="public-reference">Reference: {receipt.id}</p>}<button className="public-button" type="button" onClick={onClose}>Close</button></div> : <form onSubmit={submit} className="public-form">
      <p className="public-description">Join the Chattogram Forum, SUST community. No account is required. Fields marked * are required.</p>
      <fieldset disabled={busy} className="public-fieldset"><div className="public-form-grid">
        {shared.map(([name, label, type, required, maxLength]) => <label className="public-field" key={name}>{label}{required && " *"}<input name={name} type={type} required={required} maxLength={maxLength} pattern={name === "session" ? "[0-9]{4}(–|—|-)([0-9]{2}|[0-9]{4})" : undefined} title={name === "session" ? "Academic session, for example 2023-24" : undefined} autoComplete={name === "name" ? "name" : name === "email" ? "email" : name === "phone" ? "tel" : "off"} placeholder={name === "session" ? "e.g. 2023–24" : undefined} /></label>)}
        <label className="public-field">Gender *<select name="gender" required defaultValue=""><option value="" disabled>Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer-not-to-say">Prefer not to say</option></select></label>
        {(alumni ? alumniFields : memberFields).map(([name, label, type, required, maxLength]) => <label className="public-field" key={name}>{label}{required && " *"}<input name={name} type={type} required={required} maxLength={maxLength} /></label>)}
        <label className="public-field">Facebook profile (optional)<input type="url" name="facebook" maxLength={500} placeholder="https://facebook.com/…" /></label>
        {alumni && <label className="public-field">LinkedIn profile (optional)<input type="url" name="linkedin" maxLength={500} placeholder="https://linkedin.com/in/…" /></label>}
      </div>
      {alumni && <label className="public-field">Short bio (optional)<textarea name="bio" maxLength={1000} rows={3} /></label>}
      <label className="public-field">Profile photo (optional)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /><span className="public-hint">JPEG, PNG or WebP, up to 5 MB. The photo is kept private until your application is approved.</span></label>
      <div className="public-honeypot" aria-hidden="true"><label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
      <section className="public-privacy"><h3>Your privacy</h3><p>Your name, academic details, {alumni ? "professional details, bio," : "college, upazila,"} photo and any social links you provide will be public after approval. Email and phone stay private unless you choose otherwise below.</p><label className="public-check"><input type="checkbox" name="showEmail" />Show my email address in the public directory</label><label className="public-check"><input type="checkbox" name="showPhone" />Show my phone number in the public directory</label><label className="public-check"><input type="checkbox" name="consent" required />I confirm these details are accurate and agree to their use for reviewing this application and publishing the approved profile as described above. *</label><p className="public-hint">You can request a correction or removal through the Contact page. <Link to="/privacy" className="underline" onClick={onClose}>Read the privacy notice</Link>.</p></section>
      </fieldset>
      {error && <p ref={errorRef} tabIndex={-1} role="alert" className="public-form-error">{error}</p>}
      <footer className="public-form-actions"><button type="button" className="public-button public-button-secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="public-button" type="submit" disabled={busy}>{busy ? "Sending application…" : "Submit for Review"}</button></footer>
    </form>}
  </Modal>;
}
