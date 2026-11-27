import React, { useState } from "react";
import api, { getErrorMessage } from "../api";

const MAX_TITLE_LENGTH = 200;

/**
 * Formulaire d'ajout d'une tâche.
 *
 * Envoie POST /api/tasks puis transmet la tâche créée au parent via `addTask`,
 * pour qu'elle s'affiche immédiatement dans la liste.
 *
 * Corrections : un titre vide ou composé uniquement d'espaces n'est plus envoyé
 * (bouton désactivé + message) ; longueur limitée à 200 caractères ; les erreurs
 * de l'API sont affichées ; pas de double envoi pendant la requête.
 *
 * @param {object} props
 * @param {(task: object) => void} props.addTask - reçoit la tâche créée par l'API
 * @returns {React.ReactElement}
 */
const TaskForm = ({ addTask }) => {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isEmpty = title.trim() === "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isEmpty) {
      setError("Le titre de la tâche est obligatoire.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/tasks", { title: title.trim() });
      addTask(res.data);
      setTitle("");
    } catch (err) {
      setError(getErrorMessage(err, "Impossible d'ajouter la tâche."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-group task-form">
      <input
        type="text"
        placeholder="Ajouter une tâche..."
        aria-label="Titre de la nouvelle tâche"
        maxLength={MAX_TITLE_LENGTH}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <button type="submit" className="btn" disabled={isEmpty || loading}>
        {loading ? "Ajout..." : "Ajouter la tâche"}
      </button>
    </form>
  );
};

export default TaskForm;
