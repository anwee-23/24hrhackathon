import { Clock, AlertTriangle } from "lucide-react";
import "./AbcAuditLedger.css";

function AbcAuditLedger({ data = [], wards = [] }) {
  const logs = Array.isArray(data) ? data : [];
  const wardList = Array.isArray(wards) ? wards : [];

  const auditEvents = logs.map((log) => {
    const ward = wardList.find(
      (item) => item.id === log.wardId
    );

    return {
      id: log.id,
      title: log.isViolation
        ? "ABC Compliance Violation"
        : "ABC Release Verified",
      description: `${ward?.name || log.wardId}: Release recorded ${log.distanceMeters}m from capture location. Vaccine batch: ${log.vaccineBatch}.`,
      time: log.createdAt
        ? new Date(log.createdAt).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Time unavailable",
      type: log.isViolation ? "alert" : "success",
      status: log.isViolation ? "Violation flagged" : "Verified",
    };
  });

  return (
    <section className="audit-panel">
      <div className="audit-heading">
        <div>
          <p className="audit-eyebrow">SYSTEM ACTIVITY</p>
          <h2>ABC Audit Ledger</h2>
        </div>

        <span className="audit-live">
          <span className="audit-dot"></span>
          Live records
        </span>
      </div>

      <p className="audit-description">
        ABC release records and compliance events.
      </p>

      <div className="audit-list">
        {auditEvents.map((event) => {
          const Icon =
            event.type === "alert" ? AlertTriangle : Clock;

          return (
            <article className="audit-item" key={event.id}>
              <div className={`audit-icon ${event.type}`}>
                <Icon size={17} />
              </div>

              <div className="audit-content">
                <div className="audit-item-heading">
                  <h3>{event.title}</h3>
                  <span className="audit-time">{event.time}</span>
                </div>

                <p>{event.description}</p>

                <span className={`audit-status ${event.type}`}>
                  {event.status}
                </span>
              </div>
            </article>
          );
        })}

        {auditEvents.length === 0 && (
          <p>No ABC audit records available.</p>
        )}
      </div>

      <p className="audit-note">
        ABC compliance records supplied by the dashboard API.
      </p>
    </section>
  );
}

export default AbcAuditLedger;