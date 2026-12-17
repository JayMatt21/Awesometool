import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "../lib/supabase";

type AuthMode = "login" | "signup" | "forgot-password" | "reset-password";

export function AuthPage({ mode = "login" }: { mode?: AuthMode }) {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(mode === "login");
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [isForgotPassword, setIsForgotPassword] = useState(mode === "forgot-password");
  const [isResetPassword, setIsResetPassword] = useState(mode === "reset-password");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const headerTitle = useMemo(() => {
    if (isForgotPassword) return "Reset password";
    if (isResetPassword) return "New password";
    if (isSignup) return "Create account";
    return "Sign in";
  }, [isForgotPassword, isResetPassword, isSignup]);

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (isForgotPassword) {
        const redirectTo = `${window.location.origin}/reset-password`;
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

        if (resetError) throw resetError;

        setMessage("Password reset instructions were sent to your email.");
        return;
      }

      if (isResetPassword) {
        const { error: updateError } = await supabase.auth.updateUser({ password });

        if (updateError) throw updateError;

        setMessage("Password updated successfully.");
        navigate("/login", { replace: true });
        return;
      }

      if (isLogin) {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (authError) throw authError;
      } else {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: {
              full_name: fullName,
            },
          },
        });

        if (signUpError) throw signUpError;

        setMessage("Account created successfully. Please check your email to confirm.");
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to continue. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleForm = (nextMode: AuthMode) => {
    setIsLogin(nextMode === "login");
    setIsSignup(nextMode === "signup");
    setIsForgotPassword(nextMode === "forgot-password");
    setIsResetPassword(nextMode === "reset-password");
    setError("");
    setMessage("");
  };

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="brand-row auth-brand">
          <div className="brand-mark">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="brand-kicker">Awesome</div>
            <div className="brand-name">LedgerConsole</div>
          </div>
        </div>

        <div className="auth-badge">
          <ShieldCheck className="h-4 w-4" />
          Enterprise finance intelligence
        </div>

        <h1>Run your accounting stack with AI-powered clarity.</h1>
        <p>
          Securely manage clients, invoices, expenses, and reporting in one modern
          workspace built for finance teams.
        </p>

        <div className="auth-points">
          <div>
            <strong>Live insights</strong>
            <span>Real-time spend, collections, and cash flow visibility.</span>
          </div>
          <div>
            <strong>Smart workflows</strong>
            <span>Automated reminders and operational visibility for your team.</span>
          </div>
          <div>
            <strong>Secure access</strong>
            <span>Protected by your Supabase authentication session.</span>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-card-header">
          <div>
            <p className="eyebrow">Welcome</p>
            <h2>{headerTitle}</h2>
          </div>
          {!isForgotPassword && !isResetPassword && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => toggleForm(isLogin ? "signup" : "login")}
            >
              {isLogin ? "Need an account?" : "Already have one?"}
            </button>
          )}
        </div>

        <form className="auth-form" onSubmit={handleAuthSubmit}>
          {!isLogin && !isForgotPassword && !isResetPassword && (
            <label className="auth-field">
              <span>Full name</span>
              <input
                className="input"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Amelia Torres"
                autoComplete="name"
              />
            </label>
          )}

          {(isLogin || isSignup || isForgotPassword || isResetPassword) && (
            <label className="auth-field">
              <span>{isResetPassword ? "Email to confirm" : "Email"}</span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={isResetPassword ? "your@email.com" : "you@ledgerpro.com"}
                autoComplete="email"
                required
              />
            </label>
          )}

          {!isForgotPassword && !isResetPassword && (
            <label className="auth-field">
              <span>Password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isLogin ? "Enter your password" : "Create a secure password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
              />
            </label>
          )}

          {isResetPassword && (
            <label className="auth-field">
              <span>New password</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Choose a new password"
                autoComplete="new-password"
                required
              />
            </label>
          )}

          {error && <div className="auth-error" role="alert">{error}</div>}
          {message && <div className="auth-success" role="status" aria-live="polite">{message}</div>}

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isForgotPassword ? "Sending reset link..." : isResetPassword ? "Updating password..." : isLogin ? "Signing in..." : "Creating account..."}
              </>
            ) : (
              <>
                {isForgotPassword ? "Send reset link" : isResetPassword ? "Update password" : isLogin ? "Continue to dashboard" : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          {!isForgotPassword && !isResetPassword && (
            <div className="auth-inline-links">
              <button type="button" className="auth-link" onClick={() => toggleForm("forgot-password")}>
                Forgot password?
              </button>
            </div>
          )}

          {(isForgotPassword || isResetPassword) && (
            <div className="auth-inline-links">
              <button type="button" className="auth-link" onClick={() => toggleForm("login")}>
                Back to sign in
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
