import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Mail, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { CareerAuthLayout } from "@/components/CareerAuthLayout";
export default function AuthPage() {
  const location = useLocation(),
    navigate = useNavigate(),
    { signIn } = useAuth();
  const mode =
    location.pathname === "/register"
      ? "register"
      : location.pathname === "/forgot-password"
        ? "forgot"
        : location.pathname === "/reset-password"
          ? "reset"
          : "login";
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  useEffect(() => {
    setError("");
    setMessage("");
    setShow(false);
  }, [location.pathname]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? ""),
      password = String(form.get("password") ?? "");
    try {
      if (mode === "login") {
        const profile = await signIn(email, password);
        navigate(profile.role === "admin" ? "/admin" : "/");
      }
      if (mode === "register") {
        if (password !== form.get("confirm"))
          throw new Error("Passwords do not match");
        setMessage("Registration is not connected yet (mock mode).");
      }
      if (mode === "forgot")
        setMessage("Password reset is not connected yet (mock mode).");
      if (mode === "reset") {
        if (password !== form.get("confirm"))
          throw new Error("Passwords do not match");
        setMessage("Password reset is not connected yet (mock mode).");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  const title = {
    login: "Welcome back.",
    register: "Join the team.",
    forgot: "Let’s get you back in.",
    reset: "A fresh start.",
  }[mode];
  return (
    <CareerAuthLayout>
      <div className="career-form-content">
        <div className="career-form-eyebrow">YOUR WORKFORCE, CONNECTED</div>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mb-8 mt-3 text-sm leading-6 text-muted-foreground">
          {mode === "login"
            ? "Sign in to manage your career journey."
            : mode === "register"
              ? "Create your account with an email and password. Complete your identity and documents after signing in."
              : mode === "forgot"
                ? "Enter your account email to receive a secure reset link."
                : "Choose a new password for your account."}
        </p>
        <form key={mode} onSubmit={submit}>
          {mode !== "reset" && (
            <label
              className={`field-label ${mode === "login" ? "career-login-field" : ""}`}
            >
              <span className={mode === "login" ? "sr-only" : ""}>
                Email address
              </span>
              <div className="career-input-wrap">
                <Mail
                  className="career-input-icon"
                  aria-hidden="true"
                  size={20}
                />
                <Input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder={
                    mode === "login" ? "Email address" : "you@example.com"
                  }
                  className="career-input"
                />
              </div>
            </label>
          )}
          {mode !== "forgot" && (
            <>
              <label
                className={`field-label ${mode === "login" ? "career-login-field" : ""}`}
              >
                <span className={mode === "login" ? "sr-only" : ""}>
                  Password
                </span>
                <div className="career-input-wrap">
                  <LockKeyhole
                    className="career-input-icon"
                    aria-hidden="true"
                    size={20}
                  />
                  <Input
                    type={show ? "text" : "password"}
                    name="password"
                    minLength={mode === "login" ? 1 : 10}
                    required
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder={
                      mode === "login" ? "Password" : "At least 10 characters"
                    }
                    className="career-input pr-12"
                  />
                  <button
                    type="button"
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => setShow(!show)}
                    className="career-password-toggle"
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
              {(mode === "register" || mode === "reset") && (
                <label className="field-label">
                  Confirm password
                  <Input
                    type="password"
                    name="confirm"
                    autoComplete="new-password"
                    minLength={10}
                    required
                  />
                </label>
              )}
            </>
          )}
          {mode === "login" && (
            <div className="text-right">
              <Link
                className="text-xs font-medium text-primary"
                to="/forgot-password"
              >
                Forgot password?
              </Link>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {message && (
            <p
              role="status"
              className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
            >
              {message}
            </p>
          )}
          <Button
            disabled={busy}
            className="career-submit w-full"
            type="submit"
          >
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : mode === "register"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
          </Button>
        </form>
        <div className="career-auth-alternative">
          {mode === "login" ? (
            <>
              <div className="career-or">
                <span />
                or
                <span />
              </div>
              <Button
                asChild
                variant="outline"
                className="career-create-account w-full"
              >
                <Link to="/register">Create an account</Link>
              </Button>
            </>
          ) : (
            <Link to="/login" className="text-primary">
              Back to sign in
            </Link>
          )}
        </div>
      </div>
    </CareerAuthLayout>
  );
}
