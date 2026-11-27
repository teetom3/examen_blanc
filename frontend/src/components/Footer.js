import React from "react";

/** Pied de page. Correction : l'année est calculée au lieu d'être écrite en dur. */
const Footer = () => {
  return (
    <footer>
      <p>&copy; {new Date().getFullYear()} Application Mes Tâches</p>
    </footer>
  );
};

export default Footer;
