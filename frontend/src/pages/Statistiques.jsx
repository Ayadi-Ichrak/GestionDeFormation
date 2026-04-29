import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Building2,
  CalendarDays,
  Clock3,
  Euro,
  PieChart,
  TrendingDown,
  TrendingUp,
  UserRoundCheck,
  Users,
} from "lucide-react";
import {
  getFormateurs,
  getFormations,
  getParticipants,
} from "../services/trainingService";

const currentYear = new Date().getFullYear();

function toNumber(value) {
  return Number(value || 0);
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

function formatMoney(value) {
  return `${Math.round(value).toLocaleString("fr-FR")} €`;
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("fr-FR");
}

function percent(value, total) {
  return total ? Math.round((value * 100) / total) : 0;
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

function Statistiques() {
  const [formations, setFormations] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  useEffect(() => {
    const loadStatistics = async () => {
      setLoading(true);
      setError("");
      setWarning("");

      const [formationsResult, participantsResult, formateursResult] = await Promise.allSettled([
        getFormations(),
        getParticipants(),
        getFormateurs(),
      ]);

      if (formationsResult.status === "rejected") {
        setError("Impossible de charger les formations depuis le backend.");
        setLoading(false);
        return;
      }

      const formationsData = formationsResult.value || [];
      const participantsData = participantsResult.status === "fulfilled" ? participantsResult.value || [] : [];
      const formateursData = formateursResult.status === "fulfilled" ? formateursResult.value || [] : [];

      if (participantsResult.status === "rejected" || formateursResult.status === "rejected") {
        setWarning("Certaines données secondaires n'ont pas pu être chargées, les statistiques restent partielles.");
      }

      const knownYears = [...new Set(formationsData.map(getFormationYear))]
        .filter(Boolean)
        .sort((a, b) => b - a);

      setFormations(formationsData);
      setParticipants(participantsData);
      setFormateurs(formateursData);
      setSelectedYear((current) => {
        const numericCurrent = Number(current);
        return knownYears.includes(numericCurrent) ? current : String(knownYears[0] || currentYear);
      });
      setLoading(false);
    };

    loadStatistics();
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

  const selectedYearNumber = Number(selectedYear);
  const previousYearNumber = selectedYearNumber - 1;

  const selectedStats = formationsByYear.get(selectedYearNumber) || buildEmptyYear(selectedYearNumber);
  const previousStats = formationsByYear.get(previousYearNumber) || buildEmptyYear(previousYearNumber);

  const formationsOfYear = useMemo(() => {
    return formations.filter((formation) => getFormationYear(formation) === selectedYearNumber);
  }, [formations, selectedYearNumber]);

  const yearSeries = useMemo(() => {
    const baseYears = [...years].slice(0, 4).sort((a, b) => a - b);
    return baseYears.map((year) => formationsByYear.get(year) || buildEmptyYear(year));
  }, [formationsByYear, years]);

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
      : formations
          .map((formation) => formation.formateur)
          .filter(Boolean);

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

  const averageFormationCost = selectedStats.formations
    ? selectedStats.budget / selectedStats.formations
    : 0;

  const averageParticipantCost = selectedStats.participants
    ? selectedStats.budget / selectedStats.participants
    : 0;

  return (
    <div className="stats-page">
      <div className="page-heading stats-heading">
        <div>
          <h1>Statistiques</h1>
          <p>Analysez l'activité, les budgets, les participations et les formateurs du centre.</p>
        </div>

        <label className="stats-year-filter">
          Année analysée
          <select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)}>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <div className="form-error dashboard-error">{error}</div>}
      {warning && <div className="stats-warning">{warning}</div>}

      <section className="stats-kpi-grid">
        <article className="stats-card stats-kpi-card">
          <CalendarDays />
          <span>Formations</span>
          <strong>{loading ? "..." : selectedStats.formations}</strong>
        </article>
        <article className="stats-card stats-kpi-card">
          <Users />
          <span>Participants liés</span>
          <strong>{loading ? "..." : selectedStats.participants}</strong>
        </article>
        <article className="stats-card stats-kpi-card">
          <Euro />
          <span>Budget total</span>
          <strong>{loading ? "..." : formatMoney(selectedStats.budget)}</strong>
        </article>
        <article className="stats-card stats-kpi-card">
          <Clock3 />
          <span>Durée totale</span>
          <strong>{loading ? "..." : `${formatNumber(selectedStats.duration)} j`}</strong>
        </article>
      </section>

      <section className="stats-comparison-grid">
        <ComparisonCard
          icon={BarChart3}
          label={`${selectedYearNumber} vs ${previousYearNumber} - formations`}
          current={selectedStats.formations}
          previous={previousStats.formations}
        />
        <ComparisonCard
          icon={UserRoundCheck}
          label={`${selectedYearNumber} vs ${previousYearNumber} - participants`}
          current={selectedStats.participants}
          previous={previousStats.participants}
        />
        <ComparisonCard
          icon={Euro}
          label={`${selectedYearNumber} vs ${previousYearNumber} - budget`}
          current={selectedStats.budget}
          previous={previousStats.budget}
          formatter={formatMoney}
        />
        <article className="stats-card comparison-card">
          <div className="stats-card-icon">
            <Award size={25} />
          </div>
          <div>
            <span>Coût moyen d'une formation</span>
            <strong>{formatMoney(averageFormationCost)}</strong>
            <p>Budget ÷ nombre de formations</p>
          </div>
        </article>
        <article className="stats-card comparison-card">
          <div className="stats-card-icon">
            <Users size={25} />
          </div>
          <div>
            <span>Coût moyen par participant</span>
            <strong>{formatMoney(averageParticipantCost)}</strong>
            <p>Budget ÷ participants liés</p>
          </div>
        </article>
      </section>

      <section className="stats-chart-grid three">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Formations par année</h2>
            <span>4 dernières années</span>
          </div>
          <VerticalBarChart
            rows={yearSeries.map((row) => ({ label: row.year, value: row.formations }))}
          />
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
            <span>{selectedYear}</span>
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

      <section className="stats-chart-grid">
        <article className="panel stats-panel">
          <div className="panel-header">
            <h2>Top 5 formations demandées</h2>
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
            <h2>Taux de participation par structure</h2>
            <span>{selectedYear}</span>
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
            <PieChart />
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
            <Award />
            <div>
              <span>Formateur le plus actif</span>
              <strong>{trainerActivity[0]?.label || "-"}</strong>
              <p>{trainerActivity[0] ? `${trainerActivity[0].value} formation(s)` : "Aucune formation"}</p>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

export default Statistiques;
