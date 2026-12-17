import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CircleDollarSign, Clock3, ReceiptText, Users } from "lucide-react";
import { supabase } from "../lib/supabase";

type InvoiceSummary = {
  id: string;
  invoice_number: string;
  status: string;
  due_date: string | null;
  total_amount: number;
};

type ExpenseSummary = {
  amount: number;
  expense_date: string | null;
};

type TaskSummary = {
  id: string;
  title: string;
  status: string;
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

export function DashboardPage() {
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [outstanding, setOutstanding] = useState(0);
  const [activeClients, setActiveClients] = useState(0);
  const [unbilledHours, setUnbilledHours] = useState(0);
  const [recentInvoices, setRecentInvoices] = useState<InvoiceSummary[]>([]);
  const [openTasks, setOpenTasks] = useState<TaskSummary[]>([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      const [{ data: clientData }, { data: invoiceData }, { data: expenseData }, { data: timeData }, { data: taskData }] = await Promise.all([
        supabase.from("clients").select("id"),
        supabase.from("invoices").select("id, invoice_number, status, due_date, total_amount").order("due_date", { ascending: false }),
        supabase.from("expenses").select("amount, expense_date"),
        supabase.from("time_entries").select("duration_hours, is_billable"),
        supabase.from("tasks").select("id, title, status").neq("status", "done").order("due_date", { ascending: true, nullsFirst: false }),
      ]);

      if (!active) return;

      const invoices = (invoiceData ?? []) as InvoiceSummary[];
      const clients = clientData ?? [];
      const expenses = (expenseData ?? []) as ExpenseSummary[];
      const timeEntries = timeData ?? [];
      const tasks = (taskData ?? []) as TaskSummary[];

      const totalRevenueValue = invoices
        .filter((invoice) => invoice.status === "paid")
        .reduce((sum, invoice) => sum + Number(invoice.total_amount ?? 0), 0);

      const totalExpensesValue = expenses.reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0);

      const outstandingValue = invoices
        .filter((invoice) => ["pending", "overdue"].includes(invoice.status))
        .reduce((sum, invoice) => sum + Number(invoice.total_amount ?? 0), 0);

      const billableHours = timeEntries
        .filter((entry) => entry.is_billable)
        .reduce((sum, entry) => sum + Number(entry.duration_hours ?? 0), 0);

      const monthNames = ["Mar", "Apr", "May", "Jun", "Jul", "Aug"];
      const monthSeries = monthNames.map((_, index) => {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - (5 - index));
        const targetMonth = date.getMonth();
        const targetYear = date.getFullYear();

        const monthRevenue = invoices
          .filter((invoice) => {
            if (!invoice.due_date) return false;
            const itemDate = new Date(invoice.due_date);
            return itemDate.getMonth() === targetMonth && itemDate.getFullYear() === targetYear && invoice.status === "paid";
          })
          .reduce((sum, invoice) => sum + Number(invoice.total_amount ?? 0), 0);

        return monthRevenue;
      });

      setTotalRevenue(totalRevenueValue);
      setTotalExpenses(totalExpensesValue);
      setOutstanding(outstandingValue);
      setActiveClients(clients.length);
      setUnbilledHours(billableHours);
      setRecentInvoices(invoices.slice(0, 2));
      setOpenTasks(tasks.slice(0, 3));
      setMonthlyRevenue(monthSeries);
      setLoading(false);
    };

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const summaryCards = useMemo(
    () => [
      {
        label: "Total Revenue",
        value: currencyFormatter.format(totalRevenue),
        icon: CircleDollarSign,
        tone: "neutral",
      },
      {
        label: "Outstanding",
        value: currencyFormatter.format(outstanding),
        icon: ReceiptText,
        tone: "warning",
        meta: "awaiting payment",
      },
      {
        label: "Active Clients",
        value: String(activeClients),
        icon: Users,
        tone: "neutral",
      },
      {
        label: "Unbilled Time",
        value: `${unbilledHours.toFixed(1)} hrs`,
        icon: Clock3,
        tone: "success",
      },
    ],
    [activeClients, outstanding, totalRevenue, unbilledHours]
  );

  const footerCards = useMemo(
    () => [
      { label: "Total invoices", value: recentInvoices.length, icon: ReceiptText },
      { label: "Total expenses", value: currencyFormatter.format(totalExpenses), icon: ArrowUpRight },
      { label: "Open tasks", value: openTasks.length, icon: BriefcaseBusiness },
      { label: "All clients", value: activeClients, icon: Users },
    ],
    [activeClients, openTasks.length, recentInvoices.length, totalExpenses]
  );

  const chartPointString = useMemo(() => {
    const maxValue = Math.max(1, ...monthlyRevenue);
    const points = monthlyRevenue.map((value, index) => {
      const x = 30 + index * 120;
      const y = 170 - (value / maxValue) * 120;
      return { x, y };
    });

    return points.map((point) => `${point.x},${point.y}`).join(" ");
  }, [monthlyRevenue]);

  return (
    <div className="page-stack">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ label, value, icon: Icon, tone, meta }) => (
          <div key={label} className="card dashboard-metric-card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="dashboard-metric-label">{label}</p>
                <div className="dashboard-metric-value mt-3 text-3xl font-semibold">{loading ? "—" : value}</div>
                {meta ? <p className="dashboard-metric-meta">{meta}</p> : null}
              </div>
              <div className={`dashboard-metric-icon ${tone}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card report-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="dashboard-panel-title">6-Month Revenue vs Expenses</h2>
          <button type="button" className="dashboard-link">
            Full report <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="report-chart">
          <div className="chart-grid-lines" aria-hidden="true" />
          <svg viewBox="0 0 760 220" className="chart-svg" role="img" aria-label="Six month revenue chart">
            <polyline
              points={chartPointString}
              fill="none"
              stroke="#397ee7"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="chart-label-row">
            <span>Mar</span>
            <span>Apr</span>
            <span>May</span>
            <span>Jun</span>
            <span>Jul</span>
            <span>Aug</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card dashboard-panel p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="dashboard-panel-title">Recent Invoices</h2>
            <button type="button" className="dashboard-link">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {recentInvoices.length === 0 ? (
              <div className="task-empty">No invoices yet</div>
            ) : (
              recentInvoices.map((invoice) => {
                const statusLabel = invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);

                return (
                  <div key={invoice.id} className="invoice-row">
                    <div>
                      <div className="invoice-id">{invoice.invoice_number}</div>
                      <div className="invoice-due">{invoice.due_date ? `Due ${new Date(invoice.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "No due date"}</div>
                    </div>
                    <div className="invoice-amount">{currencyFormatter.format(Number(invoice.total_amount ?? 0))}</div>
                    <span className="invoice-status">{statusLabel}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card dashboard-panel p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="dashboard-panel-title">Open Tasks</h2>
            <button type="button" className="dashboard-link">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {openTasks.length === 0 ? (
            <div className="task-empty">No open tasks</div>
          ) : (
            <div className="space-y-3">
              {openTasks.map((task) => (
                <div key={task.id} className="task-item">
                  <span>{task.title}</span>
                  <small>{task.status.replace("_", " ")}</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {footerCards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card dashboard-summary-card p-4">
            <div className="flex items-center gap-3">
              <div className="dashboard-mini-icon">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="dashboard-summary-value">{value}</div>
                <div className="dashboard-summary-label">{label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
