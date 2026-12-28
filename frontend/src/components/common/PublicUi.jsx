import { Link } from "react-router-dom";

export function LoadingState({ label = "Loading…" }) {
  return <div role="status" className="public-state"><span className="public-spinner" aria-hidden="true" />{label}</div>;
}
export function ErrorState({ message, onRetry }) {
  return <div role="alert" className="public-state public-error"><h2>We couldn’t load this information.</h2><p>{message}</p>{onRetry && <button type="button" onClick={onRetry} className="public-button">Try again</button>}</div>;
}
export function EmptyState({ title = "Nothing to show yet", message = "Please check back soon." }) {
  return <div className="public-state"><h2>{title}</h2><p>{message}</p></div>;
}
export function Pagination({ meta = {}, page = 1, onPage, loading = false }) {
  const pages = Number(meta.totalPages || Math.ceil((meta.total || 0) / (meta.limit || 24)) || 1);
  if (pages <= 1) return null;
  return <nav aria-label="Results pages" className="public-pagination"><button className="public-button public-button-secondary" type="button" disabled={loading || page <= 1} onClick={() => onPage(page - 1)}>Previous</button><span aria-live="polite">Page {page} of {pages} · {meta.total || 0} results</span><button className="public-button public-button-secondary" type="button" disabled={loading || page >= pages} onClick={() => onPage(page + 1)}>Next</button></nav>;
}
export function ImageFallback({ src, alt, gender, className = "", fallback = "/images/sust-campus.jpg", ...props }) {
  const safeFallback = gender ? (gender === "female" ? "/images/female-avatar.png" : "/images/male-avatar.png") : fallback;
  return <img {...props} src={src || safeFallback} alt={alt} className={className} onError={(event) => { if (!event.currentTarget.dataset.fallback) { event.currentTarget.dataset.fallback = "true"; event.currentTarget.src = safeFallback; } }} />;
}
export function PageState({ title, loading, error, onRetry, children }) {
  return <main className="public-page"><div className="public-container"><Link to="/" className="public-eyebrow">Home / {title}</Link><h1 className="public-title">{title}</h1>{loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : children}</div></main>;
}

export function DemoNotice({ show = false }) {
  return show ? <div className="public-live-banner" role="note">Demo data is displayed on this page. These example profiles and activities are for development and should be replaced with verified Forum information.</div> : null;
}
