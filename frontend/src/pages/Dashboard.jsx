import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Euro,
  Users,
} from "lucide-react";
import { getFormations } from "../services/trainingService";

const calendarDays = [
  "27", "28", "29", "30", "31", "1", "2",
  "3", "4", "5", "6", "7", "8", "9",
  "10", "11", "12", "13", "14", "15", "16",
  "17", "18", "19", "20", "21", "22", "23",
  "24", "25", "26", "27", "28", "29", "30",
];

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

function formatFormationDate(formation) {
  if (formation.dateDebut && formation.dateFin) {
    return `${formation.dateDebut} - ${formation.dateFin}`;
  }

  return formation.dateDebut || formation.dateFin || "-";
}

function Dashboard() {
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getFormations();
        setFormations(data);
      } catch {
        setError("Impossible de charger les indicateurs du dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const summary = useMemo(() => {
    const participantsLinked = formations.reduce(
      (total, formation) => total + (formation.participants?.length || 0),
      0
    );

    const budget = formations.reduce(
      (total, formation) => total + Number(formation.budget || 0),
      0
    );

    return {
      total: formations.length,
      planned: formations.filter((formation) => formation.dateDebut).length,
      participantsLinked,
      budget,
    };
  }, [formations]);

  const domainBars = useMemo(() => {
    const grouped = formations.reduce((acc, formation) => {
      const label = formation.domaine?.libelle || "Sans domaine";
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [formations]);

  const trainers = useMemo(() => {
    const map = new Map();

    formations.forEach((formation) => {
      if (formation.formateur?.id) {
        map.set(formation.formateur.id, formation.formateur);
      }
    });

    const list = Array.from(map.values());
    const internes = list.filter((formateur) => formateur.type?.toLowerCase() === "interne").length;
    const externes = list.filter((formateur) => formateur.type?.toLowerCase() === "externe").length;

    return {
      total: list.length,
      internes,
      externes,
      internalPercent: list.length ? Math.round((internes * 100) / list.length) : 0,
    };
  }, [formations]);

  const recentFormations = useMemo(() => {
    return [...formations]
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
      .slice(0, 5);
  }, [formations]);

  const events = useMemo(() => {
    return formations
      .filter((formation) => formation.dateDebut)
      .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))
      .slice(0, 3)
      .map((formation, index) => ({
        day: formation.dateDebut,
        title: formation.titre,
        time: formation.dateFin ? `jusqu'au ${formation.dateFin}` : "date de fin non définie",
        color: ["blue", "green", "orange"][index] || "green",
      }));
  }, [formations]);

  return (
    <div className="dashboard-screen">
      <div className="page-heading">
        <h1>Tableau de bord</h1>
        <p>Bienvenue, voici un aperçu de l'activité de votre centre.</p>
      </div>

      {error && <div className="form-error dashboard-error">{error}</div>}

      <section className="crud-stats-grid dashboard-summary-grid">
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Formations</span>
          <strong>{loading ? "..." : summary.total}</strong>
        </article>
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Planifiées</span>
          <strong>{loading ? "..." : summary.planned}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Participants liés</span>
          <strong>{loading ? "..." : summary.participantsLinked}</strong>
        </article>
        <article className="mini-stat-card">
          <Euro size={28} />
          <span>Budget total</span>
          <strong>{loading ? "..." : `${summary.budget.toLocaleString("fr-FR")} €`}</strong>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <h2>Formations par domaine</h2>
            <button type="button">Toutes les années</button>
          </div>

          {domainBars.length === 0 ? (
            <p className="state-message">Aucune formation disponible.</p>
          ) : (
            <div className="bar-chart">
              <div className="chart-scale">
                <span>{Math.max(...domainBars.map((bar) => bar.value), 5)}</span>
                <span>4</span>
                <span>3</span>
                <span>2</span>
                <span>1</span>
                <span>0</span>
              </div>

              <div className="bars-area">
                {domainBars.map((bar) => (
                  <div className="bar-item" key={bar.label}>
                    <strong>{bar.value}</strong>
                    <div style={{ height: `${Math.max(24, bar.value * 34)}px` }}></div>
                    <span>{bar.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        <article className="panel trainers-panel">
          <h2>Formateurs : internes vs externes</h2>

          <div className="donut-row">
            <div
              className="donut-chart"
              style={{ "--internal-percent": `${trainers.internalPercent}%` }}
            >
              <div>
                <strong>{trainers.total}</strong>
                <span>Total</span>
              </div>
            </div>

            <div className="donut-legend">
              <p>
                <span className="legend-dot green"></span>
                Internes <strong>{trainers.internes}</strong>
              </p>
              <p>
                <span className="legend-dot pale"></span>
                Externes <strong>{trainers.externes}</strong>
              </p>
            </div>
          </div>

          <button className="panel-link" type="button">
            Voir tous les formateurs
            <ChevronRight size={18} />
          </button>
        </article>
      </section>

      <section className="dashboard-bottom-grid">
        <article className="panel recent-panel">
          <h2>Formations récentes</h2>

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
                {recentFormations.map((formation) => {
                  const status = getFormationStatus(formation);

                  return (
                    <tr key={formation.id}>
                      <td>{formation.titre}</td>
                      <td>{formation.domaine?.libelle || "-"}</td>
                      <td>{formatFormationDate(formation)}</td>
                      <td>
                        {formation.formateur
                          ? `${formation.formateur.prenom || ""} ${formation.formateur.nom || ""}`.trim()
                          : "-"}
                      </td>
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

          {recentFormations.length === 0 && (
            <p className="state-message">Aucune formation récente.</p>
          )}

          <button className="panel-link left-link" type="button">
            Voir toutes les formations
            <ChevronRight size={18} />
          </button>
        </article>

        <article className="panel planning-panel">
          <div className="panel-header">
            <h2>Planning à venir</h2>
            <button type="button">Juin 2024</button>
          </div>

          <div className="mini-calendar">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((day) => (
              <span className="calendar-label" key={day}>{day}</span>
            ))}

            {calendarDays.map((day, index) => (
              <span
                className={day === "12" ? "calendar-day active" : "calendar-day"}
                key={`${day}-${index}`}
              >
                {day}
              </span>
            ))}
          </div>

          <div className="event-list">
            {events.map((event) => (
              <div className="event-item" key={`${event.day}-${event.title}`}>
                <span className={`event-dot ${event.color}`}></span>
                <strong>{event.day}</strong>
                <p>
                  {event.title}
                  <small>{event.time}</small>
                </p>
              </div>
            ))}

            {events.length === 0 && (
              <p className="state-message">Aucune formation planifiée.</p>
            )}
          </div>

          <button className="panel-link left-link" type="button">
            Voir tout le planning
            <ChevronRight size={18} />
          </button>
        </article>
      </section>
    </div>
  );
}

export default Dashboard;
