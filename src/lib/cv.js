import CV from "../data/cv.json";

// CV du site : un PDF par langue (public/cv), remplaçable depuis /admin. Le manifeste donne les liens versionnés.
export const cvOf = (lang) => CV[lang === "en" ? "en" : "fr"] || CV.fr;
export const cvName = (lang) => `CV_Amine_Eddahiry_${lang === "en" ? "EN" : "FR"}.pdf`;
export function downloadCv(lang) {
  const a = document.createElement("a");
  a.href = cvOf(lang).pdf; a.download = cvName(lang);
  document.body.appendChild(a); a.click(); a.remove();
}
