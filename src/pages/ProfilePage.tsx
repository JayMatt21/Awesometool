import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Lock, ShieldAlert, UserCircle2 } from "lucide-react";
import { supabase } from "../lib/supabase";

type UserProfile = {
  id: string;
  full_name: string;
  email: string;
  workspace_name: string;
  role: string;
  email_verified: boolean;
};

export function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState({ full_name: "", workspace_name: "", role: "clerk", password: "" });

  const loadProfile = async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) throw userError ?? new Error("No active user found.");

      let row: Record<string, unknown> | null = null;
      const { data, error: profileError } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

      if (!profileError && data) row = data;

      if (!row && user.id) {
        const { data: created, error: insertError } = await supabase
          .from("profiles")
          .insert({
            id: user.id,
            full_name: user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "New user",
            email: user.email ?? "",
            workspace_name: "Awesome Accounting",
            role: "clerk",
          })
          .select()
          .single();

        if (!insertError && created) row = created;
      }

      const nextProfile: UserProfile = {
        id: user.id,
        full_name: (row?.full_name as string | undefined) ?? user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "New user",
        email: (row?.email as string | undefined) ?? user.email ?? "",
        workspace_name: (row?.workspace_name as string | undefined) ?? "Awesome Accounting",
        role: (row?.role as string | undefined) ?? "clerk",
        email_verified: Boolean(user.email_confirmed_at),
      };

      setProfile(nextProfile);
      setDraft({
        full_name: nextProfile.full_name,
        workspace_name: nextProfile.workspace_name,
        role: nextProfile.role,
        password: "",
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadProfile);
  }, []);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        id: profile.id,
        full_name: draft.full_name.trim() || profile.full_name,
        workspace_name: draft.workspace_name.trim() || profile.workspace_name,
        role: draft.role || profile.role,
        email: profile.email,
      };

      const { error: updateError } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
      if (updateError) throw updateError;

      if (draft.password.trim()) {
        const { error: passwordError } = await supabase.auth.updateUser({ password: draft.password.trim() });
        if (passwordError) throw passwordError;
      }

      setProfile({
        ...profile,
        full_name: payload.full_name,
        workspace_name: payload.workspace_name,
        role: payload.role,
      });
      setSuccess("Profile updated successfully.");
      setIsEditing(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!profile?.email) return;
    setSaving(true);
    setError("");
    try {
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email: profile.email });
      if (resendError) throw resendError;
      setSuccess("Verification email sent successfully.");
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Unable to resend verification email.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="auth-loading">Loading your profile...</div>;
  if (!profile) return <div className="auth-card profile-empty-card">{error || "No profile data found."}</div>;

  return (
    <div className="profile-page page-stack">
      <div className="profile-hero card">
        <div className="profile-avatar"><UserCircle2 className="h-12 w-12" /></div>
        <div>
          <p className="eyebrow">Workspace profile</p>
          <h2 className="profile-name">{profile.full_name}</h2>
          <p className="profile-role">{profile.role}</p>
        </div>
        <div className={`profile-status ${profile.email_verified ? "verified" : "pending"}`}>
          {profile.email_verified ? <><CheckCircle2 className="h-4 w-4" />Verified</> : <><ShieldAlert className="h-4 w-4" />Verification pending</>}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="card profile-details">
          <div className="flex items-center justify-between gap-3 border-b border-[#e6efe7] p-4">
            <div>
              <p className="eyebrow">Account details</p>
              <h3 className="text-xl font-semibold text-[#163d30]">Personal information</h3>
            </div>
            <button type="button" className="btn-secondary" onClick={() => setIsEditing((state) => !state)}>
              {isEditing ? "Cancel" : "Edit"}
            </button>
          </div>

          {!isEditing ? (
            <>
              <div className="profile-row"><span>Full name</span><strong>{profile.full_name}</strong></div>
              <div className="profile-row"><span>Email</span><strong>{profile.email}</strong></div>
              <div className="profile-row"><span>Workspace</span><strong>{profile.workspace_name}</strong></div>
              <div className="profile-row"><span>Role</span><strong>{profile.role}</strong></div>
            </>
          ) : (
            <div className="space-y-4 p-4">
              <label className="auth-field">
                <span>Full name</span>
                <input className="input" value={draft.full_name} onChange={(event) => setDraft((current) => ({ ...current, full_name: event.target.value }))} />
              </label>
              <label className="auth-field">
                <span>Workspace name</span>
                <input className="input" value={draft.workspace_name} onChange={(event) => setDraft((current) => ({ ...current, workspace_name: event.target.value }))} />
              </label>
              <label className="auth-field">
                <span>Role</span>
                <select className="input" value={draft.role} onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value }))}>
                  <option value="clerk">Clerk</option>
                  <option value="admin">Admin</option>
                  <option value="super-admin-dev">Super Admin Dev</option>
                </select>
              </label>
              <label className="auth-field">
                <span>New password</span>
                <input type="password" className="input" value={draft.password} onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))} placeholder="Leave blank to keep current password" />
              </label>
              <button type="button" className="btn-primary auth-submit" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="card profile-actions">
          <div className="p-4">
            <p className="eyebrow">Security center</p>
            <h3 className="text-xl font-semibold text-[#163d30]">Account status</h3>
          </div>

          <div className="p-4 pt-0 space-y-4">
            {!profile.email_verified ? (
              <>
                <div className="profile-note">Please verify your email to unlock full access and notifications.</div>
                <button type="button" className="btn-primary auth-submit" onClick={handleResendVerification} disabled={saving}>
                  {saving ? "Sending..." : "Resend verification email"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="profile-note success">Your email is verified and your account is ready for secure access.</div>
            )}

            <div className="profile-note">
              <div className="flex items-center gap-2"><Lock className="h-4 w-4" /> Change password from this page anytime.</div>
            </div>

            {success && <div className="auth-success">{success}</div>}
            {error && <div className="auth-error">{error}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
