import React, { useState, useEffect } from "react";
import api, { getErrorMessage } from "../api";
import TaskForm from "../components/TaskForm";

/**
 * Page « Mes tâches » : liste, ajout, case « terminée » et suppression.
 *
 * Corrections :
 * - une tâche ajoutée apparaît immédiatement (avant : il fallait recharger la page) ;
 * - une tâche peut être marquée comme terminée (case à cocher, appel PUT /api/tasks/:id) ;
 * - les erreurs de chargement, de modification et de suppression sont affichées ;
 * - un indicateur de chargement s'affiche pendant la récupération des tâches.
 *
 * Le titre est affiché comme du TEXTE par React ({task.title}) : un contenu comme
 * <script> n'est jamais exécuté (protection XSS native de React, pas de dangerouslySetInnerHTML).
 */
const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get("/tasks");
        setTasks(res.data);
      } catch (err) {
        setError(getErrorMessage(err, "Impossible de charger les tâches."));
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  /** Ajoute en tête de liste la tâche créée par TaskForm. */
  const addTask = (task) => {
    setTasks((current) => [task, ...current]);
  };

  /** Inverse l'état « terminée » d'une tâche. */
  const toggleTask = async (task) => {
    setError("");
    try {
      const res = await api.put(`/tasks/${task._id}`, { isCompleted: !task.isCompleted });
      setTasks((current) => current.map((t) => (t._id === task._id ? res.data : t)));
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de modifier la tâche."));
    }
  };

  const deleteTask = async (id) => {
    setError("");
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((current) => current.filter((task) => task._id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Impossible de supprimer la tâche."));
    }
  };

  return (
    <div className="container">
      <h1>Mes tâches</h1>
      <TaskForm addTask={addTask} />
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {loading ? (
        <p className="empty">Chargement...</p>
      ) : tasks.length === 0 ? (
        <p className="empty">Aucune tâche pour le moment.</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task._id} className={`task-item ${task.isCompleted ? "completed" : ""}`}>
              <label className="task-label">
                <input
                  type="checkbox"
                  checked={task.isCompleted}
                  onChange={() => toggleTask(task)}
                  aria-label={`Marquer « ${task.title} » comme ${task.isCompleted ? "non terminée" : "terminée"}`}
                />
                <span>{task.title}</span>
              </label>
              <button onClick={() => deleteTask(task._id)}>Supprimer</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Tasks;
