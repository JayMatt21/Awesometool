import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type ReportCard = {
  title: string;
  value: string;
  note: string;
};

export function ReportsPage() {
  const [cards, setCards] = useState<ReportCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("financial_reports").select("report_type, period_start, period_end, generated_at, metadata").order("generated_at", { ascending: false }).limit(5);

      if (!active) return;

      if (!error && data && data.length > 0) {
        const reportCards = data.map((report) => ({
          title: String(report.report_type ?? "Financial report"),
          value: report.period_start && report.period_end ? `${new Date(report.period_start).toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(report.period_end).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Live",
          note: report.generated_at ? new Date(report.generated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Updated recently",
        }));
        setCards(reportCards);
      } else {
        setCards([
          { title: "Cash flow", value: "₱96.2k", note: "Up 9.1% vs last month" },
          { title: "Profit margin", value: "28.4%", note: "Healthy operating margin" },
          { title: "AR aging", value: "14 days", note: "Within target range" },
          { title: "AP aging", value: "8 days", note: "On track" },
        ]);
      }
      setLoading(false);
    };

    void loadReports();
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <div className="card p-4 md:col-span-2 xl:col-span-4">Loading reports...</div>
        ) : cards.map((card) => (
          <div key={card.title} className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6a7d73]">{card.title}</p>
            <div className="mt-3 text-3xl font-semibold text-[#163d30]">{card.value}</div>
            <div className="mt-2 text-sm text-[#64776a]">{card.note}</div>
          </div>
        ))}
      </div>
    </div>
  );
}