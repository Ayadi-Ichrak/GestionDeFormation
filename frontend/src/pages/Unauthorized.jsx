import { Link } from "react-router-dom";

function Unauthorized() {
  return (
    <div className="dashboard-page">
      <div className="dashboard-card">
        <h1>Accès refusé</h1>
        <p>Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>

        <Link to="/participants" className="link-button">
          Aller aux participants
        </Link>
      </div>
    </div>
  );
}

export default Unauthorized;