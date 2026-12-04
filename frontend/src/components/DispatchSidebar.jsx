import { MapPin, PawPrint, ArrowUpRight } from "lucide-react";
import "./DispatchSidebar.css";

function DispatchSidebar({ data = [] }) {
  const dispatches = Array.isArray(data) ? data : [];

  return (
    <section className="dispatch-panel">
      <div className="dispatch-heading">
        <div>
          <p className="dispatch-eyebrow">FIELD OPERATIONS</p>
          <h2>Smart Van Dispatch</h2>
        </div>

        <span className="dispatch-count">
          {dispatches.length} areas
        </span>
      </div>

      <p className="dispatch-description">
        Priority areas ranked by risk score.
      </p>

      <div className="dispatch-list">
        {dispatches.map((item) => (
          <article className="dispatch-card" key={item.wardId}>
            <div className="dispatch-card-top">
              <div>
                <h3>{item.wardName}</h3>
                <p className="dispatch-location">
                  <MapPin size={13} />
                  {item.tier} priority
                </p>
              </div>

              <span
                className={`priority-badge ${
                  item.tier === "RED"
                    ? "high"
                    : item.tier === "AMBER"
                      ? "medium"
                      : "low"
                }`}
              >
                {item.tier}
              </span>
            </div>

            <div className="dispatch-details">
              <span>
                <PawPrint size={14} />
                {Number(item.dosesNeeded ?? 0).toLocaleString("en-IN")} doses needed
              </span>

              <span>Risk score: {item.riskScore ?? 0}</span>
            </div>

            <div className="dispatch-card-bottom">
              <span>Priority rank #{item.rank}</span>
              <ArrowUpRight size={16} />
            </div>
          </article>
        ))}

        {dispatches.length === 0 && (
          <p>No dispatch priorities available.</p>
        )}
      </div>

      <p className="dispatch-note">
        Priority areas supplied by the dashboard API.
      </p>
    </section>
  );
}

export default DispatchSidebar;