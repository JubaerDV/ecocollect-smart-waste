"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, Modal, ConfirmDialog } from "@/components/ui";
import { BD_PHONE } from "@/lib/constants";

function CenterForm({ initial, categories, onDone }) {
  const [f, setF] = useState(
    initial
      ? { ...initial, acceptedCategories: (initial.acceptedCategories || []).map(String) }
      : { name: "", address: "", phone: "", acceptedCategories: [], isActive: true }
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toggleCat = (id) =>
    setF((s) => ({ ...s, acceptedCategories: s.acceptedCategories.includes(id) ? s.acceptedCategories.filter((x) => x !== id) : [...s.acceptedCategories, id] }));

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = "Name is required";
    if (f.address.trim().length < 5) er.address = "Address is required";
    if (f.phone && !BD_PHONE.test(f.phone)) er.phone = "Invalid phone number";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const body = { name: f.name, address: f.address, phone: f.phone || "", acceptedCategories: f.acceptedCategories, isActive: !!f.isActive };
    try {
      const res = initial ? await api(`/api/admin/recycling-centers/${initial._id}`, { method: "PUT", body }) : await api("/api/admin/recycling-centers", { method: "POST", body });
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
      <div>
        <label className="field-label">Center name *</label>
        <input className={`input input-bordered w-full ${errors.name ? "input-error" : ""}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        {errors.name && <p className="field-error">{errors.name}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Address *</label>
          <input className={`input input-bordered w-full ${errors.address ? "input-error" : ""}`} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          {errors.address && <p className="field-error">{errors.address}</p>}
        </div>
        <div>
          <label className="field-label">Phone</label>
          <input className={`input input-bordered w-full ${errors.phone ? "input-error" : ""}`} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </div>
      </div>
      <div>
        <p className="field-label">Accepted categories</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button type="button" key={c._id} onClick={() => toggleCat(c._id)} className={`badge cursor-pointer ${f.acceptedCategories.includes(c._id) ? "badge-primary" : "badge-ghost"}`}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="toggle toggle-primary" checked={!!f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
        <span className="text-sm">{f.isActive ? "Active" : "Inactive"}</span>
      </label>
      <div className="modal-action">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />} Save
        </button>
      </div>
    </form>
  );
}

export default function RecyclingCenters() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/recycling-centers", { query: { search: q, page } }), [q, page]);
  const cats = useApi(() => api("/api/admin/categories", { query: { limit: 100 } }), []);
  const catName = (id) => cats.data?.items.find((c) => c._id === String(id))?.name;

  async function toggle(c) {
    try {
      const res = await api(`/api/admin/recycling-centers/${c._id}/status`, { method: "PATCH", body: { isActive: !c.isActive } });
      toast.success(res.message);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }
  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/recycling-centers/${del._id}`, { method: "DELETE" });
      toast.success("Recycling center deleted");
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
      <PageHeader title="Recycling centers" subtitle="Operators can select active centers while recording recycling.">
        <button className="btn btn-primary gap-2" onClick={() => setForm("new")}>
          <Plus className="h-4 w-4" /> New center
        </button>
      </PageHeader>
      <div className="mb-4">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search centers..." />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No recycling centers" />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Center</th>
                  <th>Phone</th>
                  <th>Accepts</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id} className="hover">
                    <td>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-base-content/55">{c.address}</p>
                    </td>
                    <td className="text-sm">{c.phone || "—"}</td>
                    <td className="max-w-64">
                      <div className="flex flex-wrap gap-1">
                        {(c.acceptedCategories || []).map((id) => (
                          <span key={id} className="badge badge-ghost badge-sm">
                            {catName(id) || "…"}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={c.isActive} onChange={() => toggle(c)} aria-label="Toggle active" />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-xs btn-square" onClick={() => setForm(c)} title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button className="btn btn-ghost btn-xs btn-square text-error" onClick={() => setDel(c)} title="Delete">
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
      <Modal open={!!form} onClose={() => setForm(null)} title={form === "new" ? "Create recycling center" : "Edit recycling center"}>
        <CenterForm
          initial={form === "new" ? null : form}
          categories={cats.data?.items || []}
          onDone={() => {
            setForm(null);
            reload();
          }}
        />
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={busy} title={`Delete ${del?.name}?`} confirmText="Delete" text="Centers with recycling records cannot be deleted — deactivate them instead." />
    </div>
  );
}
