import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { ArrowUpRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { getPermissions } from "../lib/rbac";

type Client = {
  id: string;
  name: string;
  tin: string | null;
  vat_registered: boolean;
  email: string | null;
  phone: string | null;
  address: string | null;
};

const emptyClient = { name: "", tin: "", vat_registered: false, email: "", phone: "", address: "" };

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyClient);
  const [canManage, setCanManage] = useState(false);

  const summary = [
    { label: "Total clients", value: String(clients.length || 0), change: "+12.8%" },
    { label: "Revenue this month", value: "₱84.2k", change: "+8.4%" },
    { label: "Outstanding", value: "₱18.9k", change: "-3.2%" },
    { label: "On-time rate", value: "96.4%", change: "+2.1%" },
  ];

  const loadClients = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("clients").select("id, name, tin, vat_registered, email, phone, address").order("name");
    if (!error && data) setClients(data as Client[]);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;

    const resolveDashboard = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      const permissions = getPermissions((data as { role?: string } | null)?.role ?? user.user_metadata?.role ?? "clerk");
      if (active) setCanManage(permissions.canDelete || permissions.canEdit);

      await loadClients();
    };

    void Promise.resolve().then(resolveDashboard);

    return () => {
      active = false;
    };
  }, []);

  const filtered = clients.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));

  const saveClient = async () => {
    const payload = {
      name: draft.name.trim(),
      tin: draft.tin || null,
      vat_registered: draft.vat_registered,
      email: draft.email || null,
      phone: draft.phone || null,
      address: draft.address || null,
    };

    if (!payload.name) return;

    if (editingId) {
      await supabase.from("clients").update(payload).eq("id", editingId);
    } else {
      await supabase.from("clients").insert(payload);
    }

    setIsFormOpen(false);
    setDraft(emptyClient);
    setEditingId(null);
    await loadClients();
  };

  const deleteClient = async (id: string) => {
    if (!canManage) return;
    await supabase.from("clients").delete().eq("id", id);
    await loadClients();
  };

  return (
    <div className="page-stack">
      <div className="summary-grid">
        {summary.map((item) => (
          <div key={item.label} className="card metric-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">{item.label}</p>
                <div className="metric-value mt-3 text-3xl font-semibold text-[#163d30]">{item.value}</div>
              </div>
              <span className="metric-trend"><ArrowUpRight className="h-3.5 w-3.5" />{item.change}</span>
            </div>
          </div>
        ))}
      </div>

      {isFormOpen && (
        <div className="card p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-[#163d30]">{editingId ? "Edit client" : "Add client"}</h3>
            <button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyClient); }}>Close</button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="auth-field"><span>Name</span><input className="input" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} /></label>
            <label className="auth-field"><span>TIN</span><input className="input" value={draft.tin ?? ""} onChange={(event) => setDraft((current) => ({ ...current, tin: event.target.value }))} /></label>
            <label className="auth-field"><span>Email</span><input className="input" value={draft.email ?? ""} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} /></label>
            <label className="auth-field"><span>Phone</span><input className="input" value={draft.phone ?? ""} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} /></label>
            <label className="auth-field md:col-span-2"><span>Address</span><input className="input" value={draft.address ?? ""} onChange={(event) => setDraft((current) => ({ ...current, address: event.target.value }))} /></label>
            <label className="auth-field md:col-span-2">
              <span>VAT registered?</span>
              <input type="checkbox" checked={draft.vat_registered} onChange={(event) => setDraft((current) => ({ ...current, vat_registered: event.target.checked }))} />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" className="btn-ghost" onClick={() => { setIsFormOpen(false); setEditingId(null); setDraft(emptyClient); }}>Cancel</button>
            <button type="button" className="btn-primary" onClick={saveClient}>{editingId ? "Update client" : "Create client"}</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e6efe7] p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[#163d30]">Client roster</h2>
            <p className="text-sm text-[#64776a]">Database-backed customer information</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative min-w-55">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6a7d73]" />
              <input className="input w-full pl-9" placeholder="Search clients..." value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <button type="button" className="btn-primary flex items-center gap-2" onClick={() => { setDraft(emptyClient); setEditingId(null); setIsFormOpen(true); }}>
              <Plus className="h-4 w-4" /> New client
            </button>
          </div>
        </div>

        <div className="data-table-scroll" role="region" aria-label="Client list" tabIndex={0}>
          <table className="min-w-full text-sm">
            <thead className="bg-[#f4f8f4] text-left text-[#5d7269]">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">TIN</th>
                <th className="px-4 py-3 font-medium">VAT</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="px-4 py-8 text-center text-[#64776a]" colSpan={6}>Loading clients...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-[#64776a]" colSpan={6}>No clients found.</td></tr>
              ) : filtered.map((client) => (
                <tr key={client.id} className="border-t border-[#edf2ee] hover:bg-[#f7faf7]">
                  <td className="px-4 py-3 font-medium text-[#1b4332]">{client.name}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{client.tin ?? "—"}</td>
                  <td className="px-4 py-3">{client.vat_registered ? <span className="rounded-full bg-[#e5f7eb] px-2.5 py-1 text-[11px] font-medium text-[#1c6b49]">VAT</span> : <span className="rounded-full bg-[#f0f3f0] px-2.5 py-1 text-[11px] font-medium text-[#667a6d]">Non-VAT</span>}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{client.email ?? "—"}</td>
                  <td className="px-4 py-3 text-[#425a4f]">{client.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn-secondary" onClick={() => { setDraft({ ...client, tin: client.tin ?? "", email: client.email ?? "", phone: client.phone ?? "", address: client.address ?? "" }); setEditingId(client.id); setIsFormOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      {canManage && (
                        <button type="button" className="btn-secondary danger" onClick={() => deleteClient(client.id)}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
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