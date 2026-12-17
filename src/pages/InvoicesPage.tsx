import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type InvoiceRow = {
  id: string;
  invoice_number: string;
  status: string;
  due_date: string;
  total_amount: number;
};

const emptyInvoice = { invoice_number: "", status: "draft", due_date: new Date().toISOString().slice(0, 10), total_amount: 0 };

export function InvoicesPage() {
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyInvoice);
  const [canManage, setCanManage] = useState(false);

  const fetchInvoices = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("invoices").select("id, invoice_number, status, due_date, total_amount").order("due_date", { ascending: true });
    if (!error && data) setRows((data as InvoiceRow[]).map((invoice) => ({ ...invoice, due_date: invoice.due_date ?? "", total_amount: Number(invoice.total_amount ?? 0) })));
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

      await fetchInvoices();
    };

    void Promise.resolve().then(resolveAccess);
    return () => { active = false; };
  }, []);

  const saveInvoice = async () => {
    const payload = { invoice_number: draft.invoice_number.trim(), status: draft.status, due_date: draft.due_date, total_amount: Number(draft.total_amount ?? 0) };
    if (!payload.invoice_number) return;

    if (editingId) {
      await supabase.from("invoices").update(payload).eq("id", editingId);
    } else {
      await supabase.from("invoices").insert(payload);
    }

    setIsFormOpen(false);
    setDraft(emptyInvoice);
    setEditingId(null);
    await fetchInvoices();
  };

  const deleteInvoice = async (id: string) => {
    if (!canManage) return;
    await supabase.from("invoices").delete().eq("id", id);
    await fetchInvoices();
  };

  return (
    <div className="page-stack">
      <div className="summary-grid">
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Outstanding</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">₱28.4k</div></div>
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Paid this month</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">₱41.1k</div></div>
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Average days</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">12.6</div></div>
      </div>

      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit invoice" : "Add invoice"}</h3><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyInvoice); }}>Close</button></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="auth-field"><span>Invoice number</span><input className="input" value={draft.invoice_number} onChange={(event) => setDraft((current) => ({ ...current, invoice_number: event.target.value }))} /></label>
            <label className="auth-field"><span>Status</span><select className="input" value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))}><option value="draft">Draft</option><option value="sent">Sent</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></label>
            <label className="auth-field"><span>Due date</span><input type="date" className="input" value={draft.due_date} onChange={(event) => setDraft((current) => ({ ...current, due_date: event.target.value }))} /></label>
            <label className="auth-field"><span>Total amount</span><input type="number" className="input" value={draft.total_amount} onChange={(event) => setDraft((current) => ({ ...current, total_amount: Number(event.target.value || 0) }))} /></label>
          </div>
          <div className="mt-4 flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyInvoice); }}>Cancel</button><button type="button" className="btn-primary" onClick={saveInvoice}>{editingId ? "Update invoice" : "Create invoice"}</button></div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6efe7] p-4">
          <h2 className="text-xl font-semibold text-[#163d30]">Invoice pipeline</h2>
          <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyInvoice); setEditingId(null); setIsFormOpen(true); }}><Plus className="h-4 w-4" /> Add invoice</button>
        </div>

        <div className="data-table-scroll" role="region" aria-label="Invoice list" tabIndex={0}>
          <table className="min-w-full text-sm">
            <thead className="bg-[#f4f8f4] text-left text-[#5d7269]">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td className="px-4 py-8 text-center text-[#64776a]" colSpan={5}>Loading invoices...</td></tr> : rows.map((row) => (
                <tr key={row.id} className="border-t border-[#edf2ee] hover:bg-[#f7faf7]">
                  <td className="px-4 py-3 font-medium text-[#1b4332]">{row.invoice_number}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{row.due_date ? new Date(row.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}</td>
                  <td className="px-4 py-3 font-medium text-[#1b4332]">₱{Number(row.total_amount ?? 0).toLocaleString("en-US")}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-[#eaf4ee] px-2.5 py-1 text-[11px] font-medium text-[#1c6b49]">{row.status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn-secondary" onClick={() => { setDraft({ invoice_number: row.invoice_number, status: row.status, due_date: row.due_date, total_amount: Number(row.total_amount ?? 0) }); setEditingId(row.id); setIsFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                      {canManage && <button type="button" className="btn-secondary danger" onClick={() => deleteInvoice(row.id)}><Trash2 className="h-4 w-4" /></button>}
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