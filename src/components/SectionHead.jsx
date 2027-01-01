import Reveal from "./Reveal.jsx";
import SplitTitle from "./SplitTitle.jsx";

// En-tête commun des sections : grand titre qui monte lettre par lettre, puis une phrase d’introduction.
export default function SectionHead({ title, lead, children, className = "" }) {
  return (
    <header className={"sh " + className}>
      <SplitTitle>{title}</SplitTitle>
      {lead && <Reveal as="p" delay={0.12} className="sh-lead">{lead}</Reveal>}
      {children}
    </header>
  );
}
