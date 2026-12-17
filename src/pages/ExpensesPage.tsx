import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type ExpenseRow = {
  id: string;
  vendor_name: string;
  category: string;
  amount: number;
  expense_date: string;
};

const emptyExpense = { vendor_name: "", category: "office_supplies", amount: 0, expense_date: new Date().toISOString().slice(0, 10) };

export function ExpensesPage() {
  const [rows, setRows] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyExpense);
  const [canManage, setCanManage] = useState(false);

  const fetchExpenses = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("expenses").select("id, vendor_name, category, amount, expense_date").order("expense_date", { ascending: false });
    if (!error && data) setRows((data as ExpenseRow[]).map((expense) => ({ ...expense, amount: Number(expense.amount ?? 0) })));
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

      await fetchExpenses();
    };

    void Promise.resolve().then(resolveAccess);
    return () => { active = false; };
  }, []);

  const saveExpense = async () => {
    const payload = { vendor_name: draft.vendor_name.trim(), category: draft.category, amount: Number(draft.amount ?? 0), expense_date: draft.expense_date };
    if (!payload.vendor_name) return;

    if (editingId) {
      await supabase.from("expenses").update(payload).eq("id", editingId);
    } else {
      await supabase.from("expenses").insert(payload);
    }

    setIsFormOpen(false);
    setDraft(emptyExpense);
    setEditingId(null);
    await fetchExpenses();
  };

  const deleteExpense = async (id: string) => {
    if (!canManage) return;
    await supabase.from("expenses").delete().eq("id", id);
    await fetchExpenses();
  };

  return (
    <div className="page-stack">
      <div className="summary-grid">
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Monthly spend</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">₱16.8k</div></div>
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Approved</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">93%</div></div>
        <div className="card p-4"><p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">Recurring</p><div className="mt-3 text-3xl font-semibold text-[#163d30]">₱5.2k</div></div>
      </div>

      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit expense" : "Add expense"}</h3><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyExpense); }}>Close</button></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="auth-field"><span>Vendor</span><input className="input" value={draft.vendor_name} onChange={(event) => setDraft((current) => ({ ...current, vendor_name: event.target.value }))} /></label>
            <label className="auth-field"><span>Category</span><select className="input" value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}><option value="office_supplies">Office supplies</option><option value="travel">Travel</option><option value="meals">Meals</option><option value="professional_services">Professional services</option><option value="utilities">Utilities</option><option value="other">Other</option></select></label>
            <label className="auth-field"><span>Expense date</span><input type="date" className="input" value={draft.expense_date} onChange={(event) => setDraft((current) => ({ ...current, expense_date: event.target.value }))} /></label>
            <label className="auth-field"><span>Amount</span><input type="number" className="input" value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: Number(event.target.value || 0) }))} /></label>
          </div>
          <div className="mt-4 flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyExpense); }}>Cancel</button><button type="button" className="btn-primary" onClick={saveExpense}>{editingId ? "Update expense" : "Create expense"}</button></div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6efe7] p-4">
          <h2 className="text-xl font-semibold text-[#163d30]">Expense ledger</h2>
          <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyExpense); setEditingId(null); setIsFormOpen(true); }}><Plus className="h-4 w-4" /> Add expense</button>
        </div>

        <div className="data-table-scroll" role="region" aria-label="Expense list" tabIndex={0}>
          <table className="min-w-full text-sm">
            <thead className="bg-[#f4f8f4] text-left text-[#5d7269]">
              <tr>
                <th className="px-4 py-3 font-medium">Vendor</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td className="px-4 py-8 text-center text-[#64776a]" colSpan={5}>Loading expenses...</td></tr> : rows.map((row) => (
                <tr key={row.id} className="border-t border-[#edf2ee] hover:bg-[#f7faf7]">
                  <td className="px-4 py-3 font-medium text-[#1b4332]">{row.vendor_name}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{row.category}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{new Date(row.expense_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                  <td className="px-4 py-3 font-medium text-[#1b4332]">₱{Number(row.amount ?? 0).toLocaleString("en-US")}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn-secondary" onClick={() => { setDraft({ vendor_name: row.vendor_name, category: row.category, amount: Number(row.amount ?? 0), expense_date: row.expense_date }); setEditingId(row.id); setIsFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                      {canManage && <button type="button" className="btn-secondary danger" onClick={() => deleteExpense(row.id)}><Trash2 className="h-4 w-4" /></button>}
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