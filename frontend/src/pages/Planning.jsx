import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { getDashboardData, getFormations } from "../services/trainingService";
import { getPrimaryRole } from "../utils/tokenUtils";

const currentDate = new Date();
const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const eventColors = ["blue", "green", "orange"];

function parseLocalDate(value) {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getWeekRange(date) {
  const start = new Date(date);
  const day = start.getDay() || 7;
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - day + 1);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

function buildCalendarDays(monthDate, eventDates) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((leadingDays + lastDay.getDate()) / 7) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const dayDate = new Date(year, month, index - leadingDays + 1);
    const key = formatDateKey(dayDate);

    return {
      key,
      label: dayDate.getDate(),
      isCurrentMonth: dayDate.getMonth() === month,
      isToday: key === formatDateKey(new Date()),
      hasEvent: eventDates.has(key),
    };
  });
}

function getDomaineLabel(formation) {
  return formation.domaine?.libelle || "Sans domaine";
}

function getFormateurLabel(formateur) {
  if (!formateur) {
    return "Sans formateur";
  }

  return `${formateur.prenom || ""} ${formateur.nom || ""}`.trim() || "Sans nom";
}

function formatFormationDate(formation) {
  if (formation.dateDebut && formation.dateFin) {
    return `${formation.dateDebut} - ${formation.dateFin}`;
  }

  return formation.dateDebut || formation.dateFin || "-";
}

function getFormationStatus(formation) {
  const today = new Date().toISOString().slice(0, 10);

  if (formation.dateFin && formation.dateFin < today) {
    return "Terminée";
  }

  if (formation.dateDebut && formation.dateDebut > today) {
    return "À venir";
  }

  if (formation.dateDebut) {
    return "Confirmée";
  }

  return "Planifiée";
}

function Planning() {
  const [formations, setFormations] = useState([]);
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPlanning = async () => {
      setLoading(true);
      setError("");

      try {
        if (getPrimaryRole() === "ROLE_RESPONSABLE") {
          const data = await getDashboardData();
          setFormations(data.formations || []);
        } else {
          setFormations(await getFormations());
        }
      } catch {
        setError("Impossible de charger le planning depuis le backend.");
      } finally {
        setLoading(false);
      }
    };

    loadPlanning();
  }, []);

  const weeklyFormations = useMemo(() => {
    const { start, end } = getWeekRange(new Date());

    return formations
      .filter((formation) => {
        const date = parseLocalDate(formation.dateDebut);
        return date && date >= start && date <= end;
      })
      .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
  }, [formations]);

  const monthFormations = useMemo(() => {
    return formations
      .filter((formation) => {
        const date = parseLocalDate(formation.dateDebut);
        return date
          && date.getFullYear() === visibleMonth.getFullYear()
          && date.getMonth() === visibleMonth.getMonth();
      })
      .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
  }, [formations, visibleMonth]);

  const calendarDates = useMemo(() => {
    const eventDates = new Set(monthFormations.map((formation) => formation.dateDebut));
    return buildCalendarDays(visibleMonth, eventDates);
  }, [monthFormations, visibleMonth]);

  const visibleMonthLabel = visibleMonth.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const changeMonth = (offset) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  return (
    <div className="dashboard-screen">
      <div className="page-heading">
        <h1>Planning</h1>
        <p>Suivez les formations de la semaine et naviguez dans le calendrier mensuel.</p>
      </div>

      {error && <div className="form-error dashboard-error">{error}</div>}

      <section className="crud-stats-grid dashboard-summary-grid">
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Cette semaine</span>
          <strong>{loading ? "..." : weeklyFormations.length}</strong>
        </article>
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Ce mois</span>
          <strong>{loading ? "..." : monthFormations.length}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Participants semaine</span>
          <strong>
            {loading
              ? "..."
              : weeklyFormations.reduce((total, formation) => total + (formation.participants?.length || 0), 0)}
          </strong>
        </article>
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Total formations</span>
          <strong>{loading ? "..." : formations.length}</strong>
        </article>
      </section>

      <section className="dashboard-bottom-grid planning-page-grid">
        <article className="panel recent-panel">
          <h2>Formations de cette semaine</h2>

          <div className="recent-table">
            <table>
              <thead>
                <tr>
                  <th>Titre de la formation</th>
                  <th>Domaine</th>
                  <th>Date</th>
                  <th>Formateur</th>
                  <th>Participants</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {weeklyFormations.map((formation) => {
                  const status = getFormationStatus(formation);

                  return (
                    <tr key={formation.id}>
                      <td>{formation.titre}</td>
                      <td>{getDomaineLabel(formation)}</td>
                      <td>{formatFormationDate(formation)}</td>
                      <td>{getFormateurLabel(formation.formateur)}</td>
                      <td>
                        <Users size={15} />
                        {formation.participants?.length || 0}
                      </td>
                      <td>
                        <span className={status === "Confirmée" ? "badge success" : "badge info"}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {weeklyFormations.length === 0 && (
            <p className="state-message">Aucune formation planifiée cette semaine.</p>
          )}
        </article>

        <article className="panel planning-panel">
          <div className="panel-header">
            <h2>Planning mensuel</h2>
            <div className="planning-month-controls">
              <button type="button" onClick={() => changeMonth(-1)} aria-label="Mois précédent">
                <ChevronLeft size={17} />
              </button>
              <span>{visibleMonthLabel}</span>
              <button type="button" onClick={() => changeMonth(1)} aria-label="Mois suivant">
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div className="mini-calendar">
            {dayNames.map((day) => (
              <span className="calendar-label" key={day}>{day}</span>
            ))}

            {calendarDates.map((day) => (
              <span
                className={[
                  "calendar-day",
                  day.isCurrentMonth ? "" : "muted",
                  day.hasEvent ? "has-event" : "",
                  day.isToday ? "active" : "",
                ].filter(Boolean).join(" ")}
                key={day.key}
              >
                {day.label}
              </span>
            ))}
          </div>

          <div className="event-list">
            {monthFormations.map((formation, index) => (
              <div className="event-item" key={`${formation.dateDebut}-${formation.id}`}>
                <span className={`event-dot ${eventColors[index % eventColors.length]}`}></span>
                <strong>{formation.dateDebut}</strong>
                <p>
                  {formation.titre}
                  <small>{formation.dateFin ? `jusqu'au ${formation.dateFin}` : "date de fin non définie"}</small>
                </p>
              </div>
            ))}

            {monthFormations.length === 0 && (
              <p className="state-message">Aucune formation pour ce mois.</p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

export default Planning;
