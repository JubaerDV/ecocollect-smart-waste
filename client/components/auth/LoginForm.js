"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { clearToken } from "@/lib/api";
import { GoogleIcon } from "@/components/SocialIcons";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginForm({ next = "", googleEnabled }) {
  const [show, setShow] = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const target = `/auth/redirect${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    clearToken();
    const { error } = await signIn.email({ email: values.email, password: values.password });
    if (error) {
      toast.error(error.status === 401 ? "Wrong email or password" : error.message || "Login failed");
      return;
    }
    toast.success("Logged in successfully");
    window.location.href = target; // full reload so server layouts see the new cookie
  }

  async function google() {
    setGLoading(true);
    const { error } = await signIn.social({ provider: "google", callbackURL: target, errorCallbackURL: "/login" });
    if (error) {
      toast.error(error.message || "Google login failed");
      setGLoading(false);
    }
  }

  const fillDemo = (email, password) => {
    setValue("email", email);
    setValue("password", password);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="field-label" htmlFor="email">
            Email
          </label>
          <label className={`input input-bordered flex w-full items-center gap-2 ${errors.email ? "input-error" : ""}`}>
            <Mail className="h-4 w-4 opacity-50" />
            <input id="email" type="email" autoComplete="email" className="grow" placeholder="you@example.com" {...register("email")} />
          </label>
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </div>
        <div>
          <label className="field-label" htmlFor="password">
            Password
          </label>
          <label className={`input input-bordered flex w-full items-center gap-2 ${errors.password ? "input-error" : ""}`}>
            <Lock className="h-4 w-4 opacity-50" />
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="grow" placeholder="••••••••" {...register("password")} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label="Show password" className="opacity-60 hover:opacity-100">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} Login
        </button>
      </form>

      <div className="divider text-xs text-base-content/50">OR</div>
      <button className="btn btn-outline w-full gap-2" onClick={google} disabled={!googleEnabled || gLoading} title={googleEnabled ? "" : "Set GOOGLE_CLIENT_ID to enable"}>
        {gLoading ? <span className="loading loading-spinner loading-sm" /> : <GoogleIcon className="h-5 w-5" />} Continue with Google
      </button>

      <p className="text-center text-sm text-base-content/65">
        New here?{" "}
        <Link href="/register" className="font-semibold text-primary">
          Create an account
        </Link>
      </p>

      <div className="rounded-xl border border-dashed border-base-300 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-base-content/50">Demo accounts (after running seed)</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-xs" onClick={() => fillDemo("admin@ecocollect.com", "Admin@12345")}>
            Admin
          </button>
          <button type="button" className="btn btn-xs" onClick={() => fillDemo("operator@ecocollect.com", "Operator@123")}>
            Operator
          </button>
          <button type="button" className="btn btn-xs" onClick={() => fillDemo("customer@ecocollect.com", "Customer@123")}>
            Customer
          </button>
        </div>
      </div>
    </div>
  );
}
