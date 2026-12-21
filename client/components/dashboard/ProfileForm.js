"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Mail, Phone, Shield, Calendar } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";
import { uploadImage } from "@/lib/api";
import { BD_PHONE, fmtDate } from "@/lib/constants";
import { ImageUpload, PageHeader, Spinner } from "@/components/ui";
import { Avatar } from "@/components/Navbar";

export default function ProfileForm() {
  const router = useRouter();
  const { data, isPending, refetch } = useSession();
  const user = data?.user;
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwSaving, setPwSaving] = useState(false);

  if (isPending || !user) return <Spinner label="Loading profile..." />;
  const f = form || { name: user.name || "", phone: user.phone || "", image: user.image || "" };

  function validate() {
    const e = {};
    if (f.name.trim().length < 3) e.name = "Name must be at least 3 characters";
    if (f.phone && !BD_PHONE.test(f.phone.trim())) e.phone = "Enter a valid Bangladeshi phone number";
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function save(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    // role / email are not editable — Better Auth ignores them (input:false)
    const { error } = await authClient.updateUser({ name: f.name.trim(), phone: f.phone.trim(), image: f.image || null });
    setSaving(false);
    if (error) return toast.error(error.message || "Could not update profile");
    toast.success("Profile updated");
    setForm(null);
    await refetch?.();
    router.refresh();
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pw.newPassword.length < 8 || !/\d/.test(pw.newPassword) || !/[A-Za-z]/.test(pw.newPassword)) {
      return toast.error("New password needs 8+ characters with letters and numbers");
    }
    setPwSaving(true);
    const { error } = await authClient.changePassword({ ...pw, revokeOtherSessions: true });
    setPwSaving(false);
    if (error) return toast.error(error.message || "Could not change password");
    toast.success("Password changed");
    setPw({ currentPassword: "", newPassword: "" });
  }

  return (
    <div>
      <PageHeader title="My profile" subtitle="View and update your personal information." />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="card-soft h-fit p-6 text-center">
          <div className="mx-auto w-fit">
            <Avatar user={{ ...user, image: f.image }} size="h-24 w-24 text-2xl" />
          </div>
          <p className="mt-4 font-display text-xl font-semibold">{user.name}</p>
          <span className="badge badge-primary mt-2 capitalize">{user.role}</span>
          <ul className="mt-6 space-y-3 text-left text-sm">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" /> {user.email}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" /> {user.phone || "Not added"}
            </li>
            <li className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" /> {user.emailVerified ? "Email verified" : "Email not verified"}
            </li>
            <li className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Joined {fmtDate(user.createdAt)}
            </li>
          </ul>
        </div>

        <div className="space-y-6">
          <form onSubmit={save} className="card-soft space-y-5 p-6" noValidate>
            <h2 className="font-semibold">Personal information</h2>
            <ImageUpload label="Profile photo" value={f.image} onChange={(image) => setForm({ ...f, image })} onUpload={(file) => uploadImage(file, "profiles")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Full name *</label>
                <input className={`input input-bordered w-full ${errors.name ? "input-error" : ""}`} value={f.name} onChange={(e) => setForm({ ...f, name: e.target.value })} />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>
              <div>
                <label className="field-label">Phone number</label>
                <input className={`input input-bordered w-full ${errors.phone ? "input-error" : ""}`} value={f.phone} onChange={(e) => setForm({ ...f, phone: e.target.value })} placeholder="01XXXXXXXXX" />
                {errors.phone && <p className="field-error">{errors.phone}</p>}
              </div>
              <div>
                <label className="field-label">Email (cannot be changed)</label>
                <input className="input input-bordered w-full" value={user.email} disabled />
              </div>
              <div>
                <label className="field-label">Role (cannot be changed)</label>
                <input className="input input-bordered w-full capitalize" value={user.role} disabled />
              </div>
            </div>
            <div className="flex justify-end">
              <button className="btn btn-primary" disabled={saving || !form}>
                {saving && <span className="loading loading-spinner loading-sm" />} Save changes
              </button>
            </div>
          </form>

          <form onSubmit={changePassword} className="card-soft space-y-4 p-6">
            <h2 className="font-semibold">Change password</h2>
            <p className="text-xs text-base-content/55">Only for accounts that log in with email & password.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <input type="password" className="input input-bordered w-full" placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
              <input type="password" className="input input-bordered w-full" placeholder="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
            </div>
            <div className="flex justify-end">
              <button className="btn btn-outline" disabled={pwSaving}>
                {pwSaving && <span className="loading loading-spinner loading-sm" />} Update password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
