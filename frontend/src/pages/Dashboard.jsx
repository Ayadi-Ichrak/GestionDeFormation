import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Euro,
  TrendingDown,
  TrendingUp,
  UserRoundCheck,
  Users,
} from "lucide-react";
import {
  getDashboardData,
} from "../services/trainingService";

const currentDate = new Date();
const currentYear = currentDate.getFullYear();
const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const eventColors = ["blue", "green", "orange"];

function toNumber(value) {
  return Number(value || 0);
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("fr-FR");
}

function formatMoney(value) {
  return `${Math.round(value).toLocaleString("fr-FR")} €`;
}

function percent(value, total) {
  return total ? Math.round((value * 100) / total) : 0;
}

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

function getFormationYear(formation) {
  return Number(formation.annee || formation.dateDebut?.slice(0, 4) || currentYear);
}

function getParticipantCount(formation) {
  return formation.participants?.length || 0;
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

function getStructureLabel(participant) {
  return participant?.structure?.libelle || "Sans structure";
}

function buildEmptyYear(year) {
  return {
    year,
    formations: 0,
    participants: 0,
    budget: 0,
    duration: 0,
  };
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

function ComparisonCard({ icon: Icon, label, current, previous, formatter = formatNumber }) {
  const difference = current - previous;
  const isPositive = difference >= 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;

  return (
    <article className="stats-card comparison-card">
      <div className="stats-card-icon">
        <Icon size={25} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{formatter(current)}</strong>
        <p className={isPositive ? "trend positive" : "trend negative"}>
          <TrendIcon size={16} />
          {isPositive ? "+" : ""}
          {formatter(difference)}
        </p>
      </div>
    </article>
  );
}

function HorizontalBarList({ rows, total, valueFormatter = formatNumber, emptyMessage }) {
  if (rows.length === 0) {
    return <p className="state-message">{emptyMessage}</p>;
  }

  const maxValue = Math.max(1, ...rows.map((row) => row.value));

  return (
    <div className="stats-horizontal-list">
      {rows.map((row) => (
        <div className="stats-horizontal-row" key={row.label}>
          <div>
            <strong>{row.label}</strong>
            <span>{row.secondary || `${percent(row.value, total)}%`}</span>
          </div>
          <div className="stats-horizontal-track">
            <span style={{ width: `${Math.max(4, (row.value / maxValue) * 100)}%` }}></span>
          </div>
          <b>{valueFormatter(row.value)}</b>
        </div>
      ))}
    </div>
  );
}

function VerticalBarChart({ rows, valueFormatter = formatNumber }) {
  const maxValue = Math.max(1, ...rows.map((row) => row.value));

  return (
    <div className="stats-vertical-chart">
      {rows.map((row) => (
        <div className="stats-vertical-item" key={row.label}>
          <strong>{valueFormatter(row.value)}</strong>
          <div className="stats-vertical-track">
            <span style={{ height: `${Math.max(8, (row.value / maxValue) * 100)}%` }}></span>
          </div>
          <small>{row.label}</small>
        </div>
      ))}
    </div>
  );
}

function Dashboard() {
  const [formations, setFormations] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [startYear, setStartYear] = useState(currentYear.toString());
  const [endYear, setEndYear] = useState(currentYear.toString());
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getDashboardData();
        const formationsData = data.formations || [];
        const knownYears = [...new Set(formationsData.map(getFormationYear))]
          .filter(Boolean)
          .sort((a, b) => b - a);

        setFormations(formationsData);
        setParticipants(data.participants || []);
        setFormateurs(data.formateurs || []);
        const latestYear = knownYears[0] || currentYear;
        const previousYear = knownYears.find((year) => year < latestYear) || latestYear;
        setStartYear(String(previousYear));
        setEndYear(String(latestYear));
      } catch {
        setError("Impossible de charger les indicateurs du dashboard.");
      }

      setLoading(false);
    };

    loadDashboard();
  }, []);

  const participantById = useMemo(() => {
    return new Map(participants.map((participant) => [participant.id, participant]));
  }, [participants]);

  const years = useMemo(() => {
    const formationYears = formations.map(getFormationYear).filter(Boolean);
    return [...new Set([currentYear, ...formationYears])].sort((a, b) => b - a);
  }, [formations]);

  const formationsByYear = useMemo(() => {
    const map = new Map();

    formations.forEach((formation) => {
      const year = getFormationYear(formation);
      const current = map.get(year) || buildEmptyYear(year);

      current.formations += 1;
      current.participants += getParticipantCount(formation);
      current.budget += toNumber(formation.budget);
      current.duration += toNumber(formation.duree);

      map.set(year, current);
    });

    return map;
  }, [formations]);

  const startYearNumber = Math.min(Number(startYear), Number(endYear));
  const endYearNumber = Math.max(Number(startYear), Number(endYear));
  const intervalLength = endYearNumber - startYearNumber + 1;
  const previousStartYear = startYearNumber - intervalLength;
  const previousEndYear = startYearNumber - 1;
  const intervalLabel = startYearNumber === endYearNumber
    ? String(startYearNumber)
    : `${startYearNumber} - ${endYearNumber}`;
  const previousIntervalLabel = previousStartYear === previousEndYear
    ? String(previousStartYear)
    : `${previousStartYear} - ${previousEndYear}`;

  const formationsOfYear = useMemo(() => {
    return formations.filter((formation) => {
      const year = getFormationYear(formation);
      return year >= startYearNumber && year <= endYearNumber;
    });
  }, [formations, startYearNumber, endYearNumber]);

  const previousFormations = useMemo(() => {
    return formations.filter((formation) => {
      const year = getFormationYear(formation);
      return year >= previousStartYear && year <= previousEndYear;
    });
  }, [formations, previousStartYear, previousEndYear]);

  const selectedStats = useMemo(() => {
    return formationsOfYear.reduce((acc, formation) => {
      acc.formations += 1;
      acc.participants += getParticipantCount(formation);
      acc.budget += toNumber(formation.budget);
      acc.duration += toNumber(formation.duree);
      return acc;
    }, buildEmptyYear(intervalLabel));
  }, [formationsOfYear, intervalLabel]);

  const previousStats = useMemo(() => {
    return previousFormations.reduce((acc, formation) => {
      acc.formations += 1;
      acc.participants += getParticipantCount(formation);
      acc.budget += toNumber(formation.budget);
      acc.duration += toNumber(formation.duree);
      return acc;
    }, buildEmptyYear(previousIntervalLabel));
  }, [previousFormations, previousIntervalLabel]);

  const yearSeries = useMemo(() => {
    const baseYears = [...years]
      .filter((year) => year >= startYearNumber && year <= endYearNumber)
      .sort((a, b) => a - b);
    return baseYears.map((year) => formationsByYear.get(year) || buildEmptyYear(year));
  }, [formationsByYear, years, startYearNumber, endYearNumber]);

  const budgetByDomaine = useMemo(() => {
    const grouped = new Map();

    formationsOfYear.forEach((formation) => {
      const label = getDomaineLabel(formation);
      grouped.set(label, (grouped.get(label) || 0) + toNumber(formation.budget));
    });

    return Array.from(grouped, ([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [formationsOfYear]);

  const topFormations = useMemo(() => {
    return [...formationsOfYear]
      .sort((a, b) => getParticipantCount(b) - getParticipantCount(a))
      .slice(0, 5);
  }, [formationsOfYear]);

  const structureRows = useMemo(() => {
    const grouped = new Map();

    formationsOfYear.forEach((formation) => {
      (formation.participants || []).forEach((participant) => {
        const fullParticipant = participantById.get(participant.id) || participant;
        const label = getStructureLabel(fullParticipant);
        grouped.set(label, (grouped.get(label) || 0) + 1);
      });
    });

    return Array.from(grouped, ([label, value]) => ({
      label,
      value,
      secondary: `${percent(value, selectedStats.participants)}% des participations`,
    }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [formationsOfYear, participantById, selectedStats.participants]);

  const trainerSplit = useMemo(() => {
    const source = formateurs.length
      ? formateurs
      : formations.map((formation) => formation.formateur).filter(Boolean);

    const unique = new Map();
    source.forEach((formateur) => {
      if (formateur?.id) {
        unique.set(formateur.id, formateur);
      }
    });

    const list = Array.from(unique.values());
    const internes = list.filter((formateur) => formateur.type?.toLowerCase() === "interne").length;
    const externes = list.filter((formateur) => formateur.type?.toLowerCase() === "externe").length;

    return {
      total: list.length,
      internes,
      externes,
      internalPercent: percent(internes, list.length),
    };
  }, [formateurs, formations]);

  const trainerActivity = useMemo(() => {
    const grouped = new Map();

    formationsOfYear.forEach((formation) => {
      const label = getFormateurLabel(formation.formateur);
      grouped.set(label, (grouped.get(label) || 0) + 1);
    });

    return Array.from(grouped, ([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [formationsOfYear]);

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

  const averageFormationCost = selectedStats.formations
    ? selectedStats.budget / selectedStats.formations
    : 0;

  const averageParticipantCost = selectedStats.participants
    ? selectedStats.budget / selectedStats.participants
    : 0;

  const visibleMonthLabel = visibleMonth.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const changeMonth = (offset) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  return (
    <div className="dashboard-screen">
      <div className="page-heading stats-heading">
        <div>
          <h1>Tableau de bord</h1>
          <p>Analyse rapide pour décider : activité, budget, participation et planning.</p>
        </div>

        <div className="stats-year-range">
        <label className="stats-year-filter">
          De
          <select value={startYear} onChange={(event) => setStartYear(event.target.value)}>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label className="stats-year-filter">
          Année analysée
          <select value={endYear} onChange={(event) => setEndYear(event.target.value)}>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        </div>
      </div>

      {error && <div className="form-error dashboard-error">{error}</div>}

      <section className="stats-comparison-grid">
        <ComparisonCard
          icon={BarChart3}
          label={`${intervalLabel} vs ${previousIntervalLabel} - formations`}
          current={selectedStats.formations}
          previous={previousStats.formations}
        />
        <ComparisonCard
          icon={UserRoundCheck}
          label={`${intervalLabel} vs ${previousIntervalLabel} - participants`}
          current={selectedStats.participants}
          previous={previousStats.participants}
        />
        <ComparisonCard
          icon={Euro}
          label={`${intervalLabel} vs ${previousIntervalLabel} - budget`}
          current={selectedStats.budget}
          previous={previousStats.budget}
          formatter={formatMoney}
        />
        <article className="stats-card comparison-card">
          <div className="stats-card-icon">
            <Award size={25} />
          </div>
          <div>
            <span>Coût moyen formation</span>
            <strong>{loading ? "..." : formatMoney(averageFormationCost)}</strong>
            <p>Budget divisé par formations</p>
          </div>
        </article>
        <article className="stats-card comparison-card">
          <div className="stats-card-icon">
            <Users size={25} />
          </div>
          <div>
            <span>Coût moyen participant</span>
            <strong>{loading ? "..." : formatMoney(averageParticipantCost)}</strong>
            <p>Budget divisé par participants</p>
          </div>
        </article>
      </section>

      <section className="stats-chart-grid three">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Formations par année</h2>
            <span>4 dernières années</span>
          </div>
          <VerticalBarChart rows={yearSeries.map((row) => ({ label: row.year, value: row.formations }))} />
        </article>

        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Budget par année</h2>
            <span>Total annuel</span>
          </div>
          <VerticalBarChart
            rows={yearSeries.map((row) => ({ label: row.year, value: row.budget }))}
            valueFormatter={formatMoney}
          />
        </article>

        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Durée par année</h2>
            <span>Jours cumulés</span>
          </div>
          <VerticalBarChart
            rows={yearSeries.map((row) => ({ label: row.year, value: row.duration }))}
            valueFormatter={(value) => `${formatNumber(value)} j`}
          />
        </article>
      </section>

      <section className="stats-chart-grid">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Budget par domaine</h2>
            <span>{intervalLabel}</span>
          </div>
          <HorizontalBarList
            rows={budgetByDomaine}
            total={selectedStats.budget}
            valueFormatter={formatMoney}
            emptyMessage="Aucun budget par domaine pour cette année."
          />
        </article>

        <article className="panel stats-panel trainers-stat-panel">
          <div className="panel-header">
            <h2>Formateurs internes / externes</h2>
            <span>{trainerSplit.total} formateur(s)</span>
          </div>

          <div className="stats-donut-row">
            <div
              className="stats-donut"
              style={{ "--stats-percent": `${trainerSplit.internalPercent}%` }}
            >
              <div>
                <strong>{trainerSplit.total}</strong>
                <span>Total</span>
              </div>
            </div>

            <div className="stats-donut-legend">
              <p>
                <span className="legend-dot green"></span>
                Internes
                <strong>{trainerSplit.internes}</strong>
              </p>
              <p>
                <span className="legend-dot pale"></span>
                Externes
                <strong>{trainerSplit.externes}</strong>
              </p>
            </div>
          </div>
        </article>
      </section>

      <section className="dashboard-bottom-grid">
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
                        {getParticipantCount(formation)}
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
            <h2>Planning à venir</h2>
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

      <section className="stats-chart-grid">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Top formations demandées</h2>
            <span>Selon les participants</span>
          </div>

          {topFormations.length === 0 ? (
            <p className="state-message">Aucune formation pour cette année.</p>
          ) : (
            <div className="stats-top-list">
              {topFormations.map((formation, index) => (
                <div className="stats-top-row" key={formation.id}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{formation.titre}</strong>
                    <small>{getDomaineLabel(formation)}</small>
                  </div>
                  <b>{getParticipantCount(formation)} participant(s)</b>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Participation par structure</h2>
            <span>{intervalLabel}</span>
          </div>
          <HorizontalBarList
            rows={structureRows}
            total={selectedStats.participants}
            emptyMessage="Aucune participation liée à une structure."
          />
        </article>
      </section>

      <section className="stats-chart-grid">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Formations par formateur</h2>
            <span>Top actifs</span>
          </div>
          <HorizontalBarList
            rows={trainerActivity}
            total={selectedStats.formations}
            emptyMessage="Aucun formateur lié aux formations de cette année."
          />
        </article>

        <article className="panel stats-panel stats-insight-panel">
          <div className="stats-insight">
            <Euro />
            <div>
              <span>Domaine le plus coûteux</span>
              <strong>{budgetByDomaine[0]?.label || "-"}</strong>
              <p>{budgetByDomaine[0] ? formatMoney(budgetByDomaine[0].value) : "Aucun budget"}</p>
            </div>
          </div>

          <div className="stats-insight">
            <Building2 />
            <div>
              <span>Structure la plus présente</span>
              <strong>{structureRows[0]?.label || "-"}</strong>
              <p>{structureRows[0] ? `${structureRows[0].value} participation(s)` : "Aucune participation"}</p>
            </div>
          </div>

          <div className="stats-insight">
            <Clock3 />
            <div>
              <span>Durée totale analysée</span>
              <strong>{formatNumber(selectedStats.duration)} jour(s)</strong>
              <p>{intervalLabel}</p>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

export default Dashboard;
