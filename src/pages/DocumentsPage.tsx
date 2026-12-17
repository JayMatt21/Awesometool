import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type DocumentRow = {
  id: string;
  name: string;
  document_type: string;
  created_at: string;
};

const emptyDocument = { name: "", document_type: "invoice", created_at: new Date().toISOString().slice(0, 10) };

export function DocumentsPage() {
  const [rows, setRows] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDocument);
  const [canManage, setCanManage] = useState(false);

  const fetchDocuments = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("documents").select("id, name, document_type, created_at").order("created_at", { ascending: false });
    if (!error && data) setRows(data as DocumentRow[]);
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

      await fetchDocuments();
    };

    void Promise.resolve().then(resolveAccess);
    return () => { active = false; };
  }, []);

  const saveDocument = async () => {
    const payload = { name: draft.name.trim(), document_type: draft.document_type, created_at: draft.created_at };
    if (!payload.name) return;
    if (editingId) await supabase.from("documents").update(payload).eq("id", editingId);
    else await supabase.from("documents").insert(payload);
    setIsFormOpen(false); setEditingId(null); setDraft(emptyDocument); await fetchDocuments();
  };

  const deleteDocument = async (id: string) => {
    if (!canManage) return;
    await supabase.from("documents").delete().eq("id", id);
    await fetchDocuments();
  };

  return (
    <div className="page-stack">
      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit document" : "Add document"}</h3><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyDocument); }}>Close</button></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="auth-field md:col-span-2"><span>Name</span><input className="input" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} /></label>
            <label className="auth-field"><span>Type</span><select className="input" value={draft.document_type} onChange={(event) => setDraft((current) => ({ ...current, document_type: event.target.value }))}><option value="invoice">Invoice</option><option value="receipt">Receipt</option><option value="bir_form">BIR Form</option><option value="contract">Contract</option><option value="other">Other</option></select></label>
            <label className="auth-field"><span>Created date</span><input type="date" className="input" value={draft.created_at} onChange={(event) => setDraft((current) => ({ ...current, created_at: event.target.value }))} /></label>
          </div>
          <div className="mt-4 flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyDocument); }}>Cancel</button><button type="button" className="btn-primary" onClick={saveDocument}>{editingId ? "Update document" : "Create document"}</button></div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6efe7] p-4">
          <h2 className="text-xl font-semibold text-[#163d30]">Document center</h2>
          <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyDocument); setEditingId(null); setIsFormOpen(true); }}><Plus className="h-4 w-4" /> Add document</button>
        </div>

        <div className="data-list-scroll divide-y divide-[#edf2ee]" role="region" aria-label="Document list" tabIndex={0}>
          {loading ? <div className="px-4 py-8 text-center text-[#64776a]">Loading documents...</div> : rows.map((document) => (
            <div key={document.id} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#f7faf7]">
              <div>
                <div className="font-medium text-[#1b4332]">{document.name}</div>
                <div className="text-sm text-[#64776a]">{document.document_type}</div>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#64776a]">
                <span>{new Date(document.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                <button type="button" className="btn-secondary" onClick={() => { setDraft({ name: document.name, document_type: document.document_type, created_at: new Date(document.created_at).toISOString().slice(0, 10) }); setEditingId(document.id); setIsFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                {canManage && <button type="button" className="btn-secondary danger" onClick={() => deleteDocument(document.id)}><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}