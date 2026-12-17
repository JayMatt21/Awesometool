import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type TimeRow = {
  id: string;
  description: string;
  duration_hours: number;
  is_billable: boolean;
  created_at: string;
};

const emptyTime = { description: "", duration_hours: 1, is_billable: true, created_at: new Date().toISOString().slice(0, 10) };

export function TimePage() {
  const [rows, setRows] = useState<TimeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyTime);
  const [canManage, setCanManage] = useState(false);

  const fetchEntries = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("time_entries").select("id, description, duration_hours, is_billable, created_at").order("created_at", { ascending: false });
    if (!error && data) setRows((data as TimeRow[]).map((entry) => ({ ...entry, duration_hours: Number(entry.duration_hours ?? 0) })));
    setLoading(false);
  };

  useEffect(() => {
    let active = true;

    const resolveAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      const permissions = getPermissions((data as { role?: string } | null)?.role ?? user.user_metadata?.role ?? "clerk");
      if (active) setCanManage(permissions.canDelete || permissions.canEdit);

      await fetchEntries();
    };

    void Promise.resolve().then(resolveAccess);
    return () => { active = false; };
  }, []);

  const saveEntry = async () => {
    const payload = { description: draft.description.trim(), duration_hours: Number(draft.duration_hours ?? 0), is_billable: draft.is_billable, created_at: draft.created_at };
    if (!payload.description) return;

    if (editingId) await supabase.from("time_entries").update(payload).eq("id", editingId);
    else await supabase.from("time_entries").insert(payload);

    setIsFormOpen(false);
    setDraft(emptyTime);
    setEditingId(null);
    await fetchEntries();
  };

  const deleteEntry = async (id: string) => {
    if (!canManage) return;
    await supabase.from("time_entries").delete().eq("id", id);
    await fetchEntries();
  };

  return (
    <div className="page-stack">
      <div className="summary-grid">
        <div className="card metric-card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Logged hours</p><div className="metric-value mt-3 text-3xl font-semibold text-[#163d30]">{rows.reduce((sum, item) => sum + Number(item.duration_hours || 0), 0).toFixed(1)}h</div></div>
        <div className="card metric-card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Billable</p><div className="metric-value mt-3 text-3xl font-semibold text-[#163d30]">{rows.filter((entry) => entry.is_billable).length}</div></div>
        <div className="card metric-card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Avg. daily</p><div className="metric-value mt-3 text-3xl font-semibold text-[#163d30]">{rows.length ? (rows.reduce((sum, item) => sum + Number(item.duration_hours || 0), 0) / rows.length).toFixed(1) : "0.0"}h</div></div>
      </div>

      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit time entry" : "Add time entry"}</h3><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyTime); }}>Close</button></div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="auth-field md:col-span-2"><span>Task description</span><input className="input" value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} /></label>
            <label className="auth-field"><span>Hours</span><input type="number" step="0.5" className="input" value={draft.duration_hours} onChange={(event) => setDraft((current) => ({ ...current, duration_hours: Number(event.target.value || 0) }))} /></label>
            <label className="auth-field"><span>Date</span><input type="date" className="input" value={draft.created_at} onChange={(event) => setDraft((current) => ({ ...current, created_at: event.target.value }))} /></label>
            <label className="auth-field"><span>Billable</span><input type="checkbox" checked={draft.is_billable} onChange={(event) => setDraft((current) => ({ ...current, is_billable: event.target.checked }))} /></label>
          </div>
          <div className="mt-4 flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyTime); }}>Cancel</button><button type="button" className="btn-primary" onClick={saveEntry}>{editingId ? "Update entry" : "Create entry"}</button></div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6efe7] p-4">
          <h2 className="text-xl font-semibold text-[#163d30]">Team time log</h2>
          <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyTime); setEditingId(null); setIsFormOpen(true); }}><Plus className="h-4 w-4" /> Add time</button>
        </div>

        <div className="data-table-scroll" role="region" aria-label="Time entries" tabIndex={0}>
          <table className="min-w-full text-sm">
            <thead className="bg-[#f4f8f4] text-left text-[#5d7269]">
              <tr>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Hours</th>
                <th className="px-4 py-3 font-medium">Billable</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td className="px-4 py-8 text-center text-[#64776a]" colSpan={5}>Loading time entries...</td></tr> : rows.map((entry) => (
                <tr key={entry.id} className="border-t border-[#edf2ee] hover:bg-[#f7faf7]">
                  <td className="px-4 py-3 font-medium text-[#1b4332]">{entry.description}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{new Date(entry.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{entry.duration_hours}h</td>
                  <td className="px-4 py-3 text-[#425a4f]">{entry.is_billable ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn-secondary" onClick={() => { setDraft({ description: entry.description, duration_hours: Number(entry.duration_hours ?? 0), is_billable: Boolean(entry.is_billable), created_at: entry.created_at ? new Date(entry.created_at).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10) }); setEditingId(entry.id); setIsFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                      {canManage && <button type="button" className="btn-secondary danger" onClick={() => deleteEntry(entry.id)}><Trash2 className="h-4 w-4" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}