import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../services/authService";
import { saveToken } from "../utils/tokenUtils";

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="input-icon-svg">
      <path d="M20 21a8 8 0 0 0-16 0" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="input-icon-svg">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="eye-icon-svg">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="eye-icon-svg">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6A2 2 0 0 0 12 14a2 2 0 0 0 1.4-.6" />
      <path d="M9.9 4.2A10.6 10.6 0 0 1 12 4c6.5 0 10 8 10 8a16.6 16.6 0 0 1-3.1 4.1" />
      <path d="M6.6 6.6C3.6 8.6 2 12 2 12s3.5 8 10 8a10.8 10.8 0 0 0 4.8-1.1" />
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    localStorage.removeItem("token");
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const redirectByRole = () => {
    navigate("/dashboard");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password.trim()) {
      setError("Veuillez saisir votre email et votre mot de passe.");
      return;
    }

    try {
      setLoading(true);

      const token = await login(formData.email, formData.password);
      saveToken(token);

      redirectByRole();
    } catch (err) {
      if (!err.response) {
        setError("Connexion impossible au backend. Vérifiez que Spring Boot est lancé sur le port 8081.");
      } else if (err.response.status === 403 || err.response.status === 401) {
        setError("Email ou mot de passe incorrect, ou ancienne session expirée. Réessayez maintenant.");
      } else {
        setError(`Erreur serveur pendant la connexion (${err.response.status}).`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-background">
      <div className="bg-circle bg-circle-1"></div>
      <div className="bg-circle bg-circle-2"></div>
      <div className="bg-circle bg-circle-3"></div>

      <div className="bg-wave bg-wave-1"></div>
      <div className="bg-wave bg-wave-2"></div>

      <div className="bg-grid"></div>

      <div className="bg-accent bg-accent-1"></div>
      <div className="bg-accent bg-accent-2"></div>
      <div className="bg-accent bg-accent-3"></div>

      <section className="login-center">
        <div className="login-card-pro login-card-small">
          <div className="login-brand">
            <div className="logo-mark">
              <span className="logo-part left"></span>
              <span className="logo-part right"></span>
            </div>

            <div>
              <h2>Excellent Training</h2>
              <p>by Green Building</p>
            </div>
          </div>

          <div className="login-heading">
            <h1>Connexion</h1>
            <p>
              Bienvenue ! Connectez-vous à votre compte pour accéder à votre
              espace.
            </p>
          </div>

          {error && <div className="login-alert">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form-pro">
            <div className="field-block">
              <label>Email</label>
              <div className="field-control">
                <UserIcon />
                <input
                  type="email"
                  name="email"
                  placeholder="Entrez votre email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field-block">
              <label>Mot de passe</label>
              <div className="field-control">
                <LockIcon />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Entrez votre mot de passe"
                  value={formData.password}
                  onChange={handleChange}
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <div className="login-tools">
              <label className="remember-check">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                />
                <span>Se souvenir de moi</span>
              </label>

              <button type="button" className="forgot-link">
                Mot de passe oublié ?
              </button>
            </div>

            <button type="submit" className="login-main-button" disabled={loading}>
              <span>{loading ? "Connexion..." : "Se connecter"}</span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default Login;
