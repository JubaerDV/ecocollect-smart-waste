"use client";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { UserPlus, Pencil, Trash2, Eye } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, Modal, ConfirmDialog } from "@/components/ui";
import { Avatar } from "@/components/Navbar";
import { BD_PHONE, kg, fmtDate } from "@/lib/constants";

function OperatorForm({ initial, onDone }) {
  const [f, setF] = useState(initial ? { name: initial.name, phone: initial.phone || "" } : { name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if ((f.name || "").trim().length < 3) er.name = "Full name is required";
    if (!BD_PHONE.test((f.phone || "").trim())) er.phone = "Enter a valid Bangladeshi phone number";
    if (!initial) {
      if (!/^\S+@\S+\.\S+$/.test(f.email || "")) er.email = "Enter a valid email";
      if ((f.password || "").length < 8 || !/\d/.test(f.password) || !/[A-Za-z]/.test(f.password)) er.password = "8+ characters with letters and numbers";
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const res = initial
        ? await api(`/api/admin/operators/${initial._id}`, { method: "PUT", body: { name: f.name, phone: f.phone } })
        : await api("/api/admin/operators", { method: "POST", body: f });
      toast.success(res.message);
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const input = (k, label, type = "text", ph = "") => (
    <div>
      <label className="field-label">{label} *</label>
      <input type={type} className={`input input-bordered w-full ${errors[k] ? "input-error" : ""}`} value={f[k]} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      {errors[k] && <p className="field-error">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {input("name", "Full name")}
      {!initial && input("email", "Email", "email", "operator@example.com")}
      {input("phone", "Phone number", "tel", "01XXXXXXXXX")}
      {!initial && (
        <>
          {input("password", "Temporary password", "text")}
          <p className="text-xs text-base-content/55">Share the temporary password with the operator. They can change it from their profile.</p>
        </>
      )}
      <div className="modal-action">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />} {initial ? "Save" : "Create operator"}
        </button>
      </div>
    </form>
  );
}

export default function AdminOperators() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [toggleOp, setToggleOp] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/operators", { query: { search: q, status, page } }), [q, status, page]);

  async function doToggle() {
    setBusy(true);
    try {
      const res = await api(`/api/admin/operators/${toggleOp._id}/status`, { method: "PATCH", body: { isActive: toggleOp.isActive === false } });
      toast.success(res.message);
      setToggleOp(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/operators/${del._id}`, { method: "DELETE" });
      toast.success("Operator deleted");
      setDel(null);
      reload();
    } catch (e) {
      toast.error(e.message);
      setDel(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Operators" subtitle="Only admins can create operator accounts.">
        <button className="btn btn-primary gap-2" onClick={() => setForm("new")}>
          <UserPlus className="h-4 w-4" /> New operator
        </button>
      </PageHeader>
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Name, email or phone..." />
        <select className="select select-bordered md:w-44" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Status">
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No operators" text="Create your first operator account." />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Operator</th>
                  <th>Phone</th>
                  <th className="text-right">Assigned</th>
                  <th className="text-right">Active jobs</th>
                  <th className="text-right">Completed</th>
                  <th className="text-right">Collected</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o._id} className="hover">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar user={o} />
                        <div>
                          <Link href={`/admin/operators/${o._id}`} className="font-semibold hover:text-primary">
                            {o.name}
                          </Link>
                          <p className="text-xs text-base-content/55">{o.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm">{o.phone || "—"}</td>
                    <td className="text-right">{o.stats.assigned}</td>
                    <td className="text-right">{o.stats.active}</td>
                    <td className="text-right">{o.stats.completed}</td>
                    <td className="text-right">{kg(o.stats.collectedKg)}</td>
                    <td>
                      <button className={`badge badge-sm cursor-pointer ${o.isActive === false ? "badge-error" : "badge-success"}`} onClick={() => setToggleOp(o)}>
                        {o.isActive === false ? "Inactive" : "Active"}
                      </button>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/operators/${o._id}`} className="btn btn-ghost btn-xs btn-square" title="View">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button className="btn btn-ghost btn-xs btn-square" onClick={() => setForm(o)} title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button className="btn btn-ghost btn-xs btn-square text-error" onClick={() => setDel(o)} title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form === "new" ? "Create operator account" : "Edit operator"}>
        <OperatorForm
          initial={form === "new" ? null : form}
          onDone={() => {
            setForm(null);
            reload();
          }}
        />
      </Modal>
      <ConfirmDialog
        open={!!toggleOp}
        onClose={() => setToggleOp(null)}
        onConfirm={doToggle}
        loading={busy}
        danger={toggleOp?.isActive !== false}
        title={toggleOp?.isActive === false ? "Activate operator?" : "Deactivate operator?"}
        confirmText={toggleOp?.isActive === false ? "Activate" : "Deactivate"}
        text={toggleOp?.isActive === false ? "The operator will be able to log in again." : "The operator will be logged out and cannot log in or receive new requests."}
      />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete ${del?.name}?`}
        confirmText="Delete"
        text={`Joined ${fmtDate(del?.createdAt)}. Operators with collection records cannot be deleted — deactivate them instead.`}
      />
    </div>
  );
}
