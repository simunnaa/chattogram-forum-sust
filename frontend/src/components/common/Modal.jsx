import { useEffect, useRef } from "react";

export default function Modal({ title, onClose, busy = false, children, className = "", onKeyDown }) {
  const ref = useRef(null);
  const titleId = "public-dialog-title";
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);
  return <dialog onKeyDown={onKeyDown} ref={ref} aria-labelledby={titleId} className={`public-dialog ${className}`} onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }} onClick={(event) => { if (!busy && event.target === event.currentTarget) onClose(); }}><div className="public-dialog-inner"><header className="public-dialog-header"><h2 id={titleId}>{title}</h2><button type="button" aria-label="Close dialog" className="public-close" disabled={busy} onClick={onClose}>×</button></header>{children}</div></dialog>;
}
