import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGaugeHigh, faUser, faBriefcase, faFolderOpen, faAward, faGraduationCap, faLanguage, faCommentDots, faImages, faShieldHalved,
  faRightFromBracket, faArrowUpRightFromSquare, faLock, faKey, faEye, faEyeSlash, faMobileScreenButton, faCircleCheck, faCloudArrowUp,
  faArrowUp, faArrowDown, faTrashCan, faPlus, faChevronDown, faCookieBite, faBan, faServer, faUserSecret, faFingerprint, faClock,
  faCircleExclamation, faSpinner, faRocket, faCamera, faHandSparkles, faXmark, faCodeBranch, faGlobe, faPen, faInbox, faRotate, faFilePdf,
} from "@fortawesome/free-solid-svg-icons";

// Icônes de l'espace admin (Font Awesome, version gratuite). Nom court -> icône.
const MAP = {
  grid: faGaugeHigh, user: faUser, branch: faBriefcase, folder: faFolderOpen, award: faAward, cap: faGraduationCap, globe: faLanguage,
  chat: faCommentDots, shield: faShieldHalved, frame: faImages, card: faShieldHalved, logout: faRightFromBracket, external: faArrowUpRightFromSquare, lock: faLock,
  key: faKey, eye: faEye, eyeOff: faEyeSlash, phone: faMobileScreenButton, ok: faCircleCheck, upload: faCloudArrowUp, up: faArrowUp,
  down: faArrowDown, trash: faTrashCan, plus: faPlus, chevron: faChevronDown, cookie: faCookieBite, ban: faBan, server: faServer,
  incognito: faUserSecret, finger: faFingerprint, clock: faClock, alert: faCircleExclamation, spinner: faSpinner, rocket: faRocket,
  camera: faCamera, hello: faHandSparkles, close: faXmark, git: faCodeBranch, web: faGlobe, edit: faPen, inbox: faInbox, refresh: faRotate, file: faFilePdf,
};

export default function FA({ name, className = "", spin, ...rest }) {
  const icon = MAP[name] || faCircleCheck;
  return <FontAwesomeIcon icon={icon} className={"fa-i " + className} spin={spin} fixedWidth {...rest} />;
}
