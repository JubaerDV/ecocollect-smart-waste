"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, Inbox, Search, ImagePlus, X, Loader2 } from "lucide-react";
import { STATUS_META } from "@/lib/constants";

/* ----------------------------- data hook ----------------------------- */
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fnRef.current();
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load, setData: (data) => setState((s) => ({ ...s, data })) };
}

export function useDebounce(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/* ------------------------------ elements ------------------------------ */
export function StatusBadge({ status, className = "" }) {
  const meta = STATUS_META[status] || { label: status, cls: "badge-ghost" };
  return <span className={`badge badge-sm whitespace-nowrap font-medium ${meta.cls} ${className}`}>{meta.label}</span>;
}

export function Spinner({ label }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-base-content/60">
      <span className="loading loading-spinner loading-md text-primary" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 px-6 py-14 text-center">
      <div className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
        <Inbox className="h-7 w-7" />
      </div>
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-base-content/60">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <span>{error.message || "Something went wrong"}</span>
      {onRetry && (
        <button className="btn btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold text-neutral md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-base-content/60">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "primary", hint }) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    accent: "bg-accent/40 text-accent-content",
    info: "bg-info/10 text-info",
    warning: "bg-warning/15 text-warning-content",
    success: "bg-success/10 text-success",
    error: "bg-error/10 text-error",
  };
  return (
    <div className="card-soft flex h-full items-center gap-4 p-5">
      {Icon && (
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-base-content/55">{label}</p>
        <p className="font-display text-2xl font-semibold text-neutral">{value}</p>
        {hint && <p className="text-xs text-base-content/50">{hint}</p>}
      </div>
    </div>
  );
}

export function StatSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-soft flex items-center gap-4 p-5">
          <div className="skeleton h-12 w-12 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-6 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="table-wrap p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-base-200 py-3 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-soft overflow-hidden">
          <div className="skeleton h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-5 w-1/2" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <label className="input input-bordered flex w-full items-center gap-2 sm:w-72">
      <Search className="h-4 w-4 opacity-50" />
      <input type="search" className="grow" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Pagination({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) return total ? <p className="mt-3 text-sm text-base-content/50">{total} record(s)</p> : null;
  const nums = [];
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  for (let i = start; i <= Math.min(pages, start + 4); i++) nums.push(i);
  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-base-content/60">
        Page {page} of {pages} · {total} record(s)
      </p>
      <div className="join">
        <button className="join-item btn btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {nums.map((n) => (
          <button key={n} className={`join-item btn btn-sm ${n === page ? "btn-primary" : ""}`} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
        <button className="join-item btn btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* -------------------------------- modals -------------------------------- */
export function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal modal-bottom sm:modal-middle" onClose={onClose}>
      <div className={`modal-box ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="font-display text-xl font-semibold">{title}</h3>
          <button className="btn btn-ghost btn-sm btn-circle" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        {open && children}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button aria-label="close">close</button>
      </form>
    </dialog>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = "Are you sure?", text, confirmText = "Confirm", danger = true, loading, children }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {text && <p className="text-sm text-base-content/70">{text}</p>}
      {children}
      <div className="modal-action">
        <button className="btn btn-ghost" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button className={`btn ${danger ? "btn-error" : "btn-primary"}`} onClick={onConfirm} disabled={loading}>
          {loading && <span className="loading loading-spinner loading-xs" />}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}

/* ----------------------------- image upload ----------------------------- */
export function ImageUpload({ value, onChange, onUpload, label = "Upload image", required = false, error }) {
  const [busy, setBusy] = useState(false);
  const [localErr, setLocalErr] = useState("");
  const inputRef = useRef(null);
  async function handle(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLocalErr("");
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) return setLocalErr("Only JPG, PNG, WEBP or GIF allowed");
    if (file.size > 2 * 1024 * 1024) return setLocalErr("Max file size is 2 MB");
    setBusy(true);
    try {
      onChange(await onUpload(file));
    } catch (err) {
      setLocalErr(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <span className="field-label">
        {label} {required ? <span className="text-error">*</span> : <span className="text-base-content/40">(optional)</span>}
      </span>
      <div className="flex items-center gap-3">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-base-300 bg-base-200">
          {busy ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 opacity-40" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm btn-outline" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? "Uploading..." : value ? "Change" : "Choose image"}
          </button>
          {value && !required && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange("")} disabled={busy}>
              Remove
            </button>
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={handle} />
      </div>
      <p className="mt-1 text-xs text-base-content/50">JPG, PNG, WEBP or GIF · max 2 MB</p>
      {(localErr || error) && <p className="field-error">{localErr || error}</p>}
    </div>
  );
}

export function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
      <dt className="w-44 shrink-0 text-sm text-base-content/55">{label}</dt>
      <dd className="text-sm font-medium">{children ?? "—"}</dd>
    </div>
  );
}
