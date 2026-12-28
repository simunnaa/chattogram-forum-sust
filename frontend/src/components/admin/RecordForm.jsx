import { useEffect, useId, useRef, useState } from "react";
import { api } from "../../services/apiClient";
import { Alert } from "./AdminUI";

const inputClass = "mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-[#2F6B52] focus:ring-2 focus:ring-[#7FB59C]/20 disabled:bg-gray-50 disabled:opacity-60";

function ImageInput({ field, value, onChange, onBusyChange, disabled, id }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [failedImage, setFailedImage] = useState("");
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(file.type)) { setError("Choose a JPEG, PNG or WebP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("The image must be 5 MB or smaller."); return; }
    setUploading(true);
    onBusyChange(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const result = await api("/admin/uploads", { method: "POST", body });
      onChange(result.data.url);
    } catch (failure) { setError(failure.message); }
    finally { setUploading(false); onBusyChange(false); event.target.value = ""; }
  };
  return <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700">{field.label}{field.required ? " *" : ""}</label>
    <input id={id} type="text" value={value || ""} onChange={(event) => onChange(event.target.value)} required={field.required} maxLength={2000} disabled={disabled || uploading} placeholder="https://… or /images/…" className={inputClass} />
    <div className="mt-2 flex items-center gap-3">
      {value && failedImage !== value && <img src={value} alt="Selected preview" onError={() => setFailedImage(value)} className="h-14 w-14 rounded-lg border border-gray-200 object-cover" />}
      <label className="block flex-1 text-xs text-gray-500"><span className="block mb-1">{uploading ? "Uploading image…" : "Or upload JPEG, PNG or WebP (up to 5 MB)"}</span><input aria-label={`Upload ${field.label.toLowerCase()}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || uploading} onChange={upload} className="block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#DCEDE4] file:px-3 file:py-2 file:font-semibold file:text-[#234F3D]" /></label>
    </div>
    {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
  </div>;
}

export default function RecordForm({ title, fields, record, onSave, onClose, saveLabel = "Save changes" }) {
  const dialogRef = useRef(null);
  const headingId = useId();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => {
    let value = record?.[field.name] ?? field.defaultValue ?? (field.type === "checkbox" ? false : "");
    if (field.type === "date" && value) value = String(value).slice(0, 10);
    if (field.type === "committee" && value && typeof value === "object") value = value._id || value.id || "";
    return [field.name, value];
  })));
  const [committees, setCommittees] = useState([]);
  const [loadingCommittees, setLoadingCommittees] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingFields, setUploadingFields] = useState({});
  const uploading = Object.values(uploadingFields).some(Boolean);
  const [validationErrors, setValidationErrors] = useState({});
  const needsCommittees = fields.some((field) => field.type === "committee");
  useEffect(() => { const dialog = dialogRef.current; if (!dialog.open) dialog.showModal(); }, []);
  useEffect(() => {
    if (!needsCommittees) return;
    const controller = new AbortController();
    Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLoadingCommittees(true);
      try {
        const rows = [];
        let page = 1;
        let totalPages = 1;
        do {
          const response = await api("/admin/committees", { params: { page, limit: 100 }, signal: controller.signal });
          rows.push(...response.data);
          totalPages = response.meta?.totalPages || response.meta?.pages || 1;
          page += 1;
        } while (page <= totalPages && page <= 100);
        if (!controller.signal.aborted) setCommittees(rows);
      } catch (failure) { if (!controller.signal.aborted) setError(failure.message); }
      finally { if (!controller.signal.aborted) setLoadingCommittees(false); }
    });
    return () => controller.abort();
  }, [needsCommittees]);
  const change = (name, value) => setValues((previous) => ({ ...previous, [name]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (saving || uploading) return;
    const body = {};
    for (const field of fields) {
      const value = values[field.name];
      body[field.name] = field.type === "number" ? (value === "" ? (field.defaultValue ?? 0) : Number(value)) : field.type === "checkbox" ? Boolean(value) : String(value ?? "").trim();
    }
    if (body.startDate && body.endDate && body.endDate < body.startDate) { setError("The end date must be on or after the start date."); return; }
    setSaving(true);
    setError("");
    setValidationErrors({});
    try { await onSave(body); onClose(); }
    catch (failure) { setError(failure.message || "The record could not be saved."); setValidationErrors(failure.details && typeof failure.details === "object" && !Array.isArray(failure.details) ? failure.details : {}); }
    finally { setSaving(false); }
  };
  return <dialog ref={dialogRef} aria-labelledby={headingId} onClose={onClose} onCancel={(event) => { if (saving || uploading) event.preventDefault(); }} className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-2xl bg-[#FFFFF3] p-5 shadow-2xl backdrop:bg-black/45 sm:p-8">
    <h2 id={headingId} className="text-xl font-bold text-[#234F3D]">{title}</h2>
    <p className="mt-2 text-xs text-gray-500">Fields marked * are required.</p>
    <form onSubmit={submit} className="mt-5">
      <fieldset disabled={saving} className="grid gap-5 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `${headingId}-${field.name}`;
          if (field.type === "checkbox") return <label key={field.name} className="flex items-start gap-3 rounded-xl border border-[#7FB59C]/20 bg-white p-3 text-sm text-gray-700"><input type="checkbox" checked={Boolean(values[field.name])} onChange={(event) => change(field.name, event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#2F6B52]" />{field.label}</label>;
          if (field.type === "image") return <div key={field.name} className="sm:col-span-2"><ImageInput id={id} field={field} value={values[field.name]} onChange={(value) => change(field.name, value)} onBusyChange={(value) => setUploadingFields((previous) => ({ ...previous, [field.name]: value }))} disabled={saving} /></div>;
          return <div key={field.name} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="block text-sm font-medium text-gray-700">{field.label}{field.required ? " *" : ""}</label>
            {field.type === "textarea" ? <textarea id={id} value={values[field.name]} onChange={(event) => change(field.name, event.target.value)} rows={4} required={field.required} maxLength={field.maxLength} className={inputClass} />
              : field.type === "select" || field.type === "committee" ? <select id={id} value={values[field.name]} onChange={(event) => change(field.name, event.target.value)} required={field.required} disabled={loadingCommittees && field.type === "committee"} className={inputClass}>
                <option value="">{field.type === "committee" ? (loadingCommittees ? "Loading committees…" : field.required ? "Select a committee" : "No committee association") : "Select an option"}</option>
                {(field.type === "committee" ? committees.map((item) => [item._id || item.id, item.name]) : field.options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
                : <input id={id} type={field.type || "text"} value={values[field.name]} onChange={(event) => change(field.name, event.target.value)} required={field.required} min={field.min} max={field.max} maxLength={field.maxLength} pattern={field.pattern} placeholder={field.placeholder} className={inputClass} />}
            {field.help && <p className="mt-1.5 text-xs leading-5 text-gray-500">{field.help}</p>}
          </div>;
        })}
      </fieldset>
      <Alert>{error}</Alert>
      {Object.keys(validationErrors).length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-700">{Object.entries(validationErrors).map(([key, detail]) => <li key={key}><strong>{fields.find((field) => field.name === key)?.label || key}:</strong> {String(detail)}</li>)}</ul>}
      <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#7FB59C]/20 pt-5"><button type="button" onClick={onClose} disabled={saving || uploading} className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium disabled:opacity-50">Cancel</button><button type="submit" disabled={saving || uploading || loadingCommittees} className="rounded-xl bg-[#2F6B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#234F3D] disabled:opacity-50">{saving ? "Saving…" : uploading ? "Uploading image…" : saveLabel}</button></div>
    </form>
  </dialog>;
}
