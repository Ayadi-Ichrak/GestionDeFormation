import { useEffect, useMemo, useState } from "react";
import { LockKeyhole, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { getProfile, updateProfile } from "../services/trainingService";
import { saveToken } from "../utils/tokenUtils";

const initialForm = {
  email: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function roleLabel(role) {
  if (role === "ROLE_ADMIN") {
    return "Administrateur";
  }

  if (role === "ROLE_RESPONSABLE") {
    return "Responsable";
  }

  if (role === "ROLE_USER") {
    return "Utilisateur";
  }

  return role;
}

function ProfileSettings() {
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProfile();
        setProfile(data);
        setFormData((current) => ({
          ...current,
          email: data.email || "",
        }));
      } catch {
        setError("Impossible de charger les informations du profil.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const displayName = useMemo(() => {
    const email = profile?.email || formData.email;
    return email.includes("@") ? email.split("@")[0] : email || "Utilisateur";
  }, [formData.email, profile]);

  const roles = profile?.roles || [];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const resetPasswords = () => {
    setFormData((current) => ({
      ...current,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const email = formData.email.trim();
    const currentPassword = formData.currentPassword;
    const newPassword = formData.newPassword.trim();
    const confirmPassword = formData.confirmPassword.trim();

    if (!email) {
      setError("Veuillez saisir un email.");
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setError("La confirmation du mot de passe ne correspond pas.");
      return;
    }

    if (newPassword && !currentPassword) {
      setError("Veuillez saisir le mot de passe actuel pour le modifier.");
      return;
    }

    setSaving(true);

    try {
      const updated = await updateProfile({
        email,
        currentPassword: newPassword ? currentPassword : "",
        newPassword,
      });

      if (updated.token) {
        saveToken(updated.token);
        window.dispatchEvent(new Event("profile-updated"));
      }

      setProfile(updated);
      setFormData((current) => ({
        ...current,
        email: updated.email || email,
      }));
      resetPasswords();
      setSuccess("Profil mis à jour avec succès.");
    } catch (err) {
      const message = err.response?.data?.message || "Mise à jour impossible. Vérifiez les champs saisis.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-settings-page">
      <div className="page-heading">
        <h1>Paramètres du profil</h1>
        <p>Modifiez les informations de votre compte connecté.</p>
      </div>

      <section className="profile-settings-layout">
        <aside className="panel profile-overview-card">
          <div className="profile-overview-avatar">
            <UserRound size={42} />
          </div>
          <h2>{displayName}</h2>
          <p>{profile?.email || "Chargement..."}</p>

          <div className="profile-role-list">
            {roles.map((role) => (
              <span key={role}>
                <ShieldCheck size={15} />
                {roleLabel(role)}
              </span>
            ))}
          </div>

          <div className="profile-note">
            <strong>Compte personnel</strong>
            <p>Le rôle est géré par l'administrateur. Ici, vous pouvez modifier votre email et votre mot de passe.</p>
          </div>
        </aside>

        <article className="panel profile-form-card">
          <div className="form-title-row">
            <div>
              <h2>Informations du compte</h2>
              <p>Les données sont lues depuis la base et mises à jour via le backend.</p>
            </div>
            <div className="form-title-icon">
              <Mail size={20} />
            </div>
          </div>

          {loading && <p className="state-message">Chargement du profil...</p>}
          {error && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}

          {!loading && (
            <form className="crud-form profile-form" onSubmit={handleSubmit}>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="votre.email@formation.tn"
                />
              </label>

              <div className="profile-password-box">
                <div className="profile-password-heading">
                  <LockKeyhole size={19} />
                  <div>
                    <strong>Changer le mot de passe</strong>
                    <span>Laissez ces champs vides pour garder le mot de passe actuel.</span>
                  </div>
                </div>

                <label>
                  Mot de passe actuel
                  <input
                    type="password"
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={handleChange}
                    placeholder="Mot de passe actuel"
                  />
                </label>

                <div className="form-grid two-columns">
                  <label>
                    Nouveau mot de passe
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleChange}
                      placeholder="Minimum 6 caractères"
                    />
                  </label>

                  <label>
                    Confirmation
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Répétez le mot de passe"
                    />
                  </label>
                </div>
              </div>

              <div className="form-actions">
                <button className="secondary-button" type="button" onClick={resetPasswords}>
                  Annuler le mot de passe
                </button>
                <button className="primary-button" type="submit" disabled={saving}>
                  <Save size={18} />
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          )}
        </article>
      </section>
    </div>
  );
}

export default ProfileSettings;
