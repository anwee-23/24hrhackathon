import { PawPrint, Syringe, Activity, MapPin } from "lucide-react";
import "./HeaderKpis.css";

function HeaderKpis({ data }) {
  const kpis = data || {
    totalEstimatedDogs: 0,
    totalVaccinated: 0,
    overallCoveragePct: 0,
    abcViolations: 0,
  };

  const metrics = [
    {
      title: "Total Dogs",
      value: Number(kpis.totalEstimatedDogs ?? 0).toLocaleString("en-IN"),
      subtitle: "BMC Sept 2025 census",
      icon: PawPrint,
      color: "blue",
    },
    {
      title: "Vaccinated Dogs",
      value: Number(kpis.totalVaccinated ?? 0).toLocaleString("en-IN"),
      subtitle: "Recorded in dashboard data",
      icon: Syringe,
      color: "green",
    },
    {
      title: "Sterilization Coverage",
      value: `${kpis.overallCoveragePct ?? 0}%`,
      subtitle: "Overall coverage",
      icon: Activity,
      color: "orange",
    },
    {
      title: "ABC Violations",
      value: String(kpis.abcViolations ?? 0),
      subtitle: "Flagged in dashboard data",
      icon: MapPin,
      color: "purple",
    },
  ];

  return (
    <section className="kpi-grid">
      {metrics.map((metric) => {
        const Icon = metric.icon;

        return (
          <article className="kpi-card" key={metric.title}>
            <div className={`kpi-icon ${metric.color}`}>
              <Icon size={22} />
            </div>

            <div className="kpi-content">
              <p className="kpi-title">{metric.title}</p>
              <h2 className="kpi-value">{metric.value}</h2>
              <p className="kpi-subtitle">{metric.subtitle}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default HeaderKpis;