export const ROLE_HOME = { admin: "/admin/dashboard", operator: "/operator/dashboard", customer: "/dashboard" };
export const ROLE_PROFILE = { admin: "/admin/profile", operator: "/operator/profile", customer: "/dashboard/profile" };

export const REQUEST_STATUSES = ["REQUESTED", "APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED", "REJECTED", "CANCELLED"];
export const NORMAL_FLOW = ["REQUESTED", "APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];
export const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"];

export const STATUS_META = {
  REQUESTED: { label: "Requested", cls: "badge-info", color: "#3b82f6" },
  APPROVED: { label: "Approved", cls: "badge-primary", color: "#16a34a" },
  REJECTED: { label: "Rejected", cls: "badge-error", color: "#dc2626" },
  SCHEDULED: { label: "Scheduled", cls: "badge-secondary", color: "#8b5cf6" },
  COLLECTED: { label: "Collected", cls: "badge-accent", color: "#0891b2" },
  AWAITING_PAYMENT: { label: "Awaiting payment", cls: "badge-warning", color: "#f59e0b" },
  PAID: { label: "Paid", cls: "badge-success", color: "#10b981" },
  COMPLETED: { label: "Completed", cls: "badge-success badge-outline", color: "#047857" },
  CANCELLED: { label: "Cancelled", cls: "badge-ghost", color: "#9ca3af" },
  // payment statuses
  UNPAID: { label: "Unpaid", cls: "badge-ghost", color: "#9ca3af" },
  PENDING: { label: "Pending", cls: "badge-warning badge-outline", color: "#f59e0b" },
  FAILED: { label: "Failed", cls: "badge-error badge-outline", color: "#dc2626" },
  DUPLICATE: { label: "Duplicate", cls: "badge-error", color: "#dc2626" },
  PROCESSED: { label: "Processed", cls: "badge-success", color: "#10b981" },
};

export const TIME_SLOTS = ["08:00 AM - 10:00 AM", "10:00 AM - 12:00 PM", "12:00 PM - 02:00 PM", "02:00 PM - 04:00 PM", "04:00 PM - 06:00 PM"];

export const taka = (n) => (n === null || n === undefined ? "—" : `৳${Number(n).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`);
export const kg = (n) => (n === null || n === undefined ? "—" : `${Number(n).toLocaleString("en-BD", { maximumFractionDigits: 2 })} kg`);
export const fmtDate = (d, withTime = false) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) })
    : "—";
export const monthLabel = (y, m) => new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
