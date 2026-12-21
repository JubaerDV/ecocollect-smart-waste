"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, Modal, ConfirmDialog } from "@/components/ui";

function AreaForm({ initial, onDone }) {
  const [f, setF] = useState(initial || { name: "", city: "", description: "", isActive: true });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = "Area name is required";
    if (f.city.trim().length < 2) er.city = "City / district is required";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const body = { name: f.name, city: f.city, description: f.description || "", isActive: !!f.isActive };
    try {
      const res = initial ? await api(`/api/admin/areas/${initial._id}`, { method: "PUT", body }) : await api("/api/admin/areas", { method: "POST", body });
      toast.success(res.message);
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Area name *</label>
          <input className={`input input-bordered w-full ${errors.name ? "input-error" : ""}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div>
          <label className="field-label">City / district *</label>
          <input className={`input input-bordered w-full ${errors.city ? "input-error" : ""}`} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
          {errors.city && <p className="field-error">{errors.city}</p>}
        </div>
      </div>
      <div>
        <label className="field-label">Short description</label>
        <textarea className="textarea textarea-bordered w-full" maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="toggle toggle-primary" checked={!!f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
        <span className="text-sm">{f.isActive ? "Active — customers can request pickup here" : "Inactive"}</span>
      </label>
      <div className="modal-action">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />} Save
        </button>
      </div>
    </form>
  );
}

export default function AdminAreas() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/areas", { query: { search: q, status, page } }), [q, status, page]);

  async function toggle(a) {
    try {
      const res = await api(`/api/admin/areas/${a._id}/status`, { method: "PATCH", body: { isActive: !a.isActive } });
      toast.success(res.message);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }
  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/areas/${del._id}`, { method: "DELETE" });
      toast.success("Area deleted");
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDel(null);
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Service areas" subtitle="Customers can only request pickup from active areas.">
        <button className="btn btn-primary gap-2" onClick={() => setForm("new")}>
          <Plus className="h-4 w-4" /> New area
        </button>
      </PageHeader>
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search area or city..." />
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
        <EmptyState title="No service areas" />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Area</th>
                  <th>City / district</th>
                  <th>Description</th>
                  <th className="text-right">Requests</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a._id} className="hover">
                    <td className="font-semibold">{a.name}</td>
                    <td>{a.city}</td>
                    <td className="max-w-64 truncate text-sm text-base-content/70">{a.description || "—"}</td>
                    <td className="text-right">{a.requests}</td>
                    <td>
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={a.isActive} onChange={() => toggle(a)} aria-label="Toggle active" />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-xs btn-square" onClick={() => setForm(a)} title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button className="btn btn-ghost btn-xs btn-square text-error" onClick={() => setDel(a)} title="Delete">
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
      <Modal open={!!form} onClose={() => setForm(null)} title={form === "new" ? "Create service area" : "Edit service area"}>
        <AreaForm
          initial={form === "new" ? null : form}
          onDone={() => {
            setForm(null);
            reload();
          }}
        />
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={busy} title={`Delete ${del?.name}?`} confirmText="Delete" text="Areas that already have requests cannot be deleted — deactivate them instead." />
    </div>
  );
}
