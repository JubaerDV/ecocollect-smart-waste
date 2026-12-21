"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import { signUp, signIn } from "@/lib/auth-client";
import { clearToken } from "@/lib/api";
import { BD_PHONE } from "@/lib/constants";
import { GoogleIcon } from "@/components/SocialIcons";

const schema = z
  .object({
    name: z.string().trim().min(3, "Full name must be at least 3 characters").max(80),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
    phone: z.string().trim().regex(BD_PHONE, "Enter a valid Bangladeshi phone number (e.g. 01712345678)"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(64)
      .regex(/[A-Za-z]/, "Password needs at least one letter")
      .regex(/\d/, "Password needs at least one number"),
    confirm: z.string(),
    agree: z.literal(true, { message: "You must accept the terms" }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

function Field({ label, error, children, id }) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label} <span className="text-error">*</span>
      </label>
      {children}
      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}

export default function RegisterForm({ googleEnabled }) {
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(v) {
    clearToken();
    // role is NOT sent — the server always creates a customer
    const { error } = await signUp.email({ name: v.name, email: v.email, password: v.password, phone: v.phone });
    if (error) {
      const msg = /exist/i.test(error.message || "") ? "An account with this email already exists" : error.message;
      toast.error(msg || "Registration failed");
      return;
    }
    toast.success("Account created! Welcome to EcoCollect 🌱");
    window.location.href = "/auth/redirect";
  }

  const cls = (e) => `input input-bordered w-full ${e ? "input-error" : ""}`;

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Full name" id="name" error={errors.name}>
          <input id="name" className={cls(errors.name)} placeholder="e.g. Md Rahim Uddin" autoComplete="name" {...register("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" id="email" error={errors.email}>
            <input id="email" type="email" className={cls(errors.email)} placeholder="you@example.com" autoComplete="email" {...register("email")} />
          </Field>
          <Field label="Phone number" id="phone" error={errors.phone}>
            <input id="phone" type="tel" className={cls(errors.phone)} placeholder="01XXXXXXXXX" autoComplete="tel" {...register("phone")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" id="password" error={errors.password}>
            <label className={`input input-bordered flex w-full items-center gap-2 ${errors.password ? "input-error" : ""}`}>
              <input id="password" type={show ? "text" : "password"} className="grow" autoComplete="new-password" {...register("password")} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label="Show password" className="opacity-60">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>
          </Field>
          <Field label="Confirm password" id="confirm" error={errors.confirm}>
            <input id="confirm" type={show ? "text" : "password"} className={cls(errors.confirm)} autoComplete="new-password" {...register("confirm")} />
          </Field>
        </div>
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" className="checkbox checkbox-primary checkbox-sm mt-0.5" {...register("agree")} />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="text-primary underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-primary underline">
                Privacy Policy
              </Link>
            </span>
          </label>
          {errors.agree && <p className="field-error">{errors.agree.message}</p>}
        </div>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} Create account
        </button>
      </form>
      <div className="divider text-xs text-base-content/50">OR</div>
      <button
        className="btn btn-outline w-full gap-2"
        disabled={!googleEnabled}
        onClick={() => signIn.social({ provider: "google", callbackURL: "/auth/redirect", errorCallbackURL: "/register" })}
      >
        <GoogleIcon className="h-5 w-5" /> Sign up with Google
      </button>
      <p className="text-center text-sm text-base-content/65">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary">
          Login
        </Link>
      </p>
    </div>
  );
}
