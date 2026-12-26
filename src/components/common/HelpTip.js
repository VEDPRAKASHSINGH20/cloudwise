import { Info } from "lucide-react";

// A small (i) icon. Hover (or long-press) shows the explanation.
export default function HelpTip({ text }) {
  return (
    <span title={text} className="inline-flex cursor-help align-middle text-slate-400" aria-label={text}>
      <Info size={14} />
    </span>
  );
}
