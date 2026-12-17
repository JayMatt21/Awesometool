import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
};

const emptyTask = { title: "", description: "", status: "todo", priority: "medium", due_date: new Date().toISOString().slice(0, 10) };

export function TasksPage() {
  const [rows, setRows] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyTask);
  const [canManage, setCanManage] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("tasks").select("id, title, description, status, priority, due_date").order("due_date", { ascending: true, nullsFirst: false });
    if (!error && data) setRows(data as TaskRow[]);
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

      await fetchTasks();
    };

    void Promise.resolve().then(resolveAccess);
    return () => { active = false; };
  }, []);

  const saveTask = async () => {
    const payload = { title: draft.title.trim(), description: draft.description || null, status: draft.status, priority: draft.priority, due_date: draft.due_date || null };
    if (!payload.title) return;
    if (editingId) await supabase.from("tasks").update(payload).eq("id", editingId);
    else await supabase.from("tasks").insert(payload);
    setIsFormOpen(false); setEditingId(null); setDraft(emptyTask); await fetchTasks();
  };

  const deleteTask = async (id: string) => {
    if (!canManage) return;
    await supabase.from("tasks").delete().eq("id", id);
    await fetchTasks();
  };

  return (
    <div className="page-stack">
      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit task" : "Add task"}</h3><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyTask); }}>Close</button></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="auth-field md:col-span-2"><span>Title</span><input className="input" value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} /></label>
            <label className="auth-field md:col-span-2"><span>Description</span><textarea className="input" value={draft.description ?? ""} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} /></label>
            <label className="auth-field"><span>Status</span><select className="input" value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))}><option value="todo">Todo</option><option value="in_progress">In progress</option><option value="review">Review</option><option value="done">Done</option></select></label>
            <label className="auth-field"><span>Priority</span><select className="input" value={draft.priority} onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value }))}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <label className="auth-field"><span>Due date</span><input type="date" className="input" value={draft.due_date ?? ""} onChange={(event) => setDraft((current) => ({ ...current, due_date: event.target.value }))} /></label>
          </div>
          <div className="mt-4 flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyTask); }}>Cancel</button><button type="button" className="btn-primary" onClick={saveTask}>{editingId ? "Update task" : "Create task"}</button></div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6efe7] p-4">
          <h2 className="text-xl font-semibold text-[#163d30]">Task queue</h2>
          <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyTask); setEditingId(null); setIsFormOpen(true); }}><Plus className="h-4 w-4" /> Add task</button>
        </div>

        <div className="data-list-scroll divide-y divide-[#edf2ee]" role="region" aria-label="Task list" tabIndex={0}>
          {loading ? <div className="px-4 py-8 text-center text-[#64776a]">Loading tasks...</div> : rows.map((task) => (
            <div key={task.id} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#f7faf7]">
              <div>
                <div className="font-medium text-[#1b4332]">{task.title}</div>
                <div className="text-sm text-[#64776a]">{task.description || "No description provided"}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#64776a]">{task.due_date ? new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "No due date"}</span>
                <span className="rounded-full bg-[#eaf4ee] px-2.5 py-1 text-[11px] font-medium text-[#1c6b49]">{task.status}</span>
                <button type="button" className="btn-secondary" onClick={() => { setDraft({ title: task.title, description: task.description ?? "", status: task.status, priority: task.priority, due_date: task.due_date ?? new Date().toISOString().slice(0, 10) }); setEditingId(task.id); setIsFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                {canManage && <button type="button" className="btn-secondary danger" onClick={() => deleteTask(task.id)}><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}