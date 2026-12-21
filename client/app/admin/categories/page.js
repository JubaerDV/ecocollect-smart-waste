"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import { api, uploadImage } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, Modal, ConfirmDialog, ImageUpload, InfoRow } from "@/components/ui";
import { taka, fmtDate } from "@/lib/constants";

const EMPTY = { name: "", description: "", image: "", pricePerKg: "", examples: "", isActive: true };

function CategoryForm({ initial, onDone }) {
  const [f, setF] = useState(initial ? { ...initial, examples: (initial.examples || []).join(", ") } : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  function validate() {
    const e = {};
    if (f.name.trim().length < 2) e.name = "Name is required";
    if (f.description.trim().length < 10) e.description = "Description must be at least 10 characters";
    if (!f.image) e.image = "Category image is required";
    if (f.pricePerKg === "" || Number(f.pricePerKg) < 0) e.pricePerKg = "Enter a valid price (0 or more)";
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const body = {
      name: f.name.trim(),
      description: f.description.trim(),
      image: f.image,
      pricePerKg: Number(f.pricePerKg),
      examples: f.examples.split(",").map((s) => s.trim()).filter(Boolean),
      isActive: !!f.isActive,
    };
    try {
      const res = initial ? await api(`/api/admin/categories/${initial._id}`, { method: "PUT", body }) : await api("/api/admin/categories", { method: "POST", body });
      toast.success(res.message);
      onDone();
    } catch (err) {
      toast.error(err.message);
      if (err.data?.errors) setErrors(err.data.errors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <ImageUpload label="Category image" required value={f.image} onChange={(image) => setF({ ...f, image })} onUpload={(file) => uploadImage(file, "categories")} error={errors.image} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Category name *</label>
          <input className={`input input-bordered w-full ${errors.name ? "input-error" : ""}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div>
          <label className="field-label">Price per kg (৳) *</label>
          <input type="number" min="0" step="0.5" className={`input input-bordered w-full ${errors.pricePerKg ? "input-error" : ""}`} value={f.pricePerKg} onChange={(e) => setF({ ...f, pricePerKg: e.target.value })} />
          {errors.pricePerKg && <p className="field-error">{errors.pricePerKg}</p>}
        </div>
      </div>
      <div>
        <label className="field-label">Description *</label>
        <textarea className={`textarea textarea-bordered w-full ${errors.description ? "textarea-error" : ""}`} rows={3} maxLength={600} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>
      <div>
        <label className="field-label">Accepted examples (comma separated)</label>
        <input className="input input-bordered w-full" value={f.examples} onChange={(e) => setF({ ...f, examples: e.target.value })} placeholder="PET bottles, Containers, ..." />
      </div>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="toggle toggle-primary" checked={!!f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
        <span className="text-sm">{f.isActive ? "Active — visible to customers" : "Inactive — hidden from new requests"}</span>
      </label>
      {initial && <p className="text-xs text-base-content/55">Price changes apply only to new requests. Existing requests keep their saved price.</p>}
      <div className="modal-action">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />} {initial ? "Save changes" : "Create category"}
        </button>
      </div>
    </form>
  );
}

export default function AdminCategories() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | "new" | category
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/categories", { query: { search: q, status, sort, page } }), [q, status, sort, page]);

  async function toggle(c) {
    try {
      const res = await api(`/api/admin/categories/${c._id}/status`, { method: "PATCH", body: { isActive: !c.isActive } });
      toast.success(res.message);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/categories/${del._id}`, { method: "DELETE" });
      toast.success("Category deleted");
      setDel(null);
      reload();
    } catch (e) {
      toast.error(e.message);
      if (e.status === 409) setDel(null);
    } finally {
      setBusy(false);
    }
  }

  async function openView(c) {
    try {
      setView(await api(`/api/admin/categories/${c._id}`));
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <PageHeader title="Waste categories" subtitle="Categories are used as collection services and for pricing.">
        <button className="btn btn-primary gap-2" onClick={() => setForm("new")}>
          <Plus className="h-4 w-4" /> New category
        </button>
      </PageHeader>
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search categories..." />
        <select className="select select-bordered md:w-44" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Status filter">
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select className="select select-bordered md:w-44" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="name">Name A–Z</option>
          <option value="price">Highest price</option>
          <option value="newest">Newest</option>
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No categories" action={<button className="btn btn-primary btn-sm" onClick={() => setForm("new")}>Create one</button>} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="text-right">Price / kg</th>
                  <th>Examples</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id} className="hover">
                    <td>
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                        <div>
                          <p className="font-semibold">{c.name}</p>
                          <p className="max-w-64 truncate text-xs text-base-content/55">{c.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-right font-medium">{taka(c.pricePerKg)}</td>
                    <td className="max-w-52 truncate text-sm">{(c.examples || []).join(", ") || "—"}</td>
                    <td>
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={c.isActive} onChange={() => toggle(c)} aria-label="Toggle active" />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-xs btn-square" onClick={() => openView(c)} title="View">
                          <Eye className="h-4 w-4" />
                        </button>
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

      <Modal open={!!form} onClose={() => setForm(null)} title={form === "new" ? "Create category" : "Edit category"} wide>
        <CategoryForm
          initial={form === "new" ? null : form}
          onDone={() => {
            setForm(null);
            reload();
          }}
        />
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view?.name || ""}>
        {view && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.image} alt="" className="mb-4 h-44 w-full rounded-xl object-cover" />
            <dl className="divide-y divide-base-200">
              <InfoRow label="Description">{view.description}</InfoRow>
              <InfoRow label="Price per kg">{taka(view.pricePerKg)}</InfoRow>
              <InfoRow label="Examples">{(view.examples || []).join(", ") || "—"}</InfoRow>
              <InfoRow label="Status">{view.isActive ? "Active" : "Inactive"}</InfoRow>
              <InfoRow label="Used in requests">{view.usage}</InfoRow>
              <InfoRow label="Created">{fmtDate(view.createdAt, true)}</InfoRow>
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={busy} title={`Delete "${del?.name}"?`} confirmText="Delete" text="Categories used in collection records cannot be deleted — deactivate them instead." />
    </div>
  );
}
