export type AppRole = "clerk" | "admin" | "super-admin-dev";

export function normalizeRole(value?: string | null): AppRole {
  const role = (value ?? "clerk").toLowerCase();
  if (role === "admin") return "admin";
  if (role === "super-admin-dev" || role === "super_admin_dev") return "super-admin-dev";
  return "clerk";
}

export function getPermissions(role?: string | null) {
  const normalized = normalizeRole(role);

  return {
    canAdd: normalized === "clerk" || normalized === "admin" || normalized === "super-admin-dev",
    canEdit: normalized === "clerk" || normalized === "admin" || normalized === "super-admin-dev",
    canDelete: normalized === "admin" || normalized === "super-admin-dev",
    isAdmin: normalized === "admin" || normalized === "super-admin-dev",
    isSuperAdmin: normalized === "super-admin-dev",
    role: normalized,
  };
}

export async function getCurrentRole(): Promise<AppRole> {
  const { supabase } = await import("../lib/supabase");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return "clerk";

  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();

  return normalizeRole((data?.role as string | undefined) ?? user.user_metadata?.role ?? "clerk");
}
