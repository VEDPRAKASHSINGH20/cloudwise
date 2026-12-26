"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { TRAFFIC_TEMPLATES } from "../../config/trafficTemplates.js";
import { useWorkload } from "../../context/WorkloadContext.js";
import { useToast } from "../common/ToastProvider.js";
import { ErrorBanner } from "../common/StateMessages.js";
import HelpTip from "../common/HelpTip.js";
import TrafficEditor from "./TrafficEditor.js";
import AiWorkloadInput from "./AiWorkloadInput.js";

// The form keeps everything as text so people can type freely.
// buildPayload() converts the text to numbers and checks it before sending.
function createDefaultForm() {
  return {
    name: "College ERP",
    users: "500",
    trafficTemplate: "college-erp",
    trafficCurve: TRAFFIC_TEMPLATES["college-erp"].curve.map(String),
    storageGb: "100",
    dataOutGb: "50",
    osControlRequired: false,
    dataMustStayOnCampus: false,
    readyMadeSoftware: false,
    sharedAcrossOrganisations: false,
  };
}

function createFormFromWorkload(workload) {
  return {
    name: workload.name,
    users: String(workload.users),
    trafficTemplate: workload.trafficTemplate || "custom",
    trafficCurve: workload.trafficCurve.map(String),
    storageGb: String(workload.storageGb),
    dataOutGb: String(workload.dataOutGb),
    osControlRequired: workload.osControlRequired,
    dataMustStayOnCampus: workload.dataMustStayOnCampus,
    readyMadeSoftware: workload.readyMadeSoftware,
    sharedAcrossOrganisations: workload.sharedAcrossOrganisations,
  };
}

function parseNumber(text, field, label, errors) {
  if (String(text).trim() === "" || Number.isNaN(Number(text))) {
    errors[field] = `${label} must be a number.`;
    return null;
  }
  return Number(text);
}

// Returns { payload, errors }. If errors is not empty, nothing is sent to the server.
function buildPayload(form) {
  const errors = {};

  if (form.name.trim() === "") errors.name = "Enter a workload name.";

  const users = parseNumber(form.users, "users", "Users", errors);
  if (users !== null && (!Number.isInteger(users) || users < 1)) errors.users = "Users must be a whole number of 1 or more.";

  const storageGb = parseNumber(form.storageGb, "storageGb", "Storage", errors);
  if (storageGb !== null && storageGb < 0) errors.storageGb = "Storage cannot be negative.";

  const dataOutGb = parseNumber(form.dataOutGb, "dataOutGb", "Data transfer", errors);
  if (dataOutGb !== null && dataOutGb < 0) errors.dataOutGb = "Data transfer cannot be negative.";

  const trafficCurve = form.trafficCurve.map((text, hour) => {
    const value = parseNumber(text, `trafficCurve[${hour}]`, `Hour ${hour}`, errors);
    if (value !== null && value < 0) errors[`trafficCurve[${hour}]`] = "Traffic cannot be negative.";
    return value;
  });

  const payload = {
    name: form.name.trim(),
    users,
    trafficTemplate: form.trafficTemplate,
    trafficCurve,
    storageGb,
    dataOutGb,
    osControlRequired: form.osControlRequired,
    dataMustStayOnCampus: form.dataMustStayOnCampus,
    readyMadeSoftware: form.readyMadeSoftware,
    sharedAcrossOrganisations: form.sharedAcrossOrganisations,
  };
  return { payload, errors };
}

// Turns the API's error list into { fieldName: message }.
function errorsFromDetails(details) {
  const result = {};
  details.forEach((detail) => {
    result[detail.field] = detail.message;
  });
  return result;
}

function Field({ label, error, hint, tip, children }) {
  return (
    <div>
      <label className="field-label">
        {label} {tip && <HelpTip text={tip} />}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ToggleField({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-md border border-slate-200 p-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1 h-4 w-4" />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
    </label>
  );
}

export default function WorkloadForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const { estimate, ready, loading, runEstimate } = useWorkload();
  const [form, setForm] = useState(createDefaultForm);
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const hasLoadedPrevious = useRef(false);

  // If an estimate already exists, start from its values so people can tweak and re-run.
  useEffect(() => {
    if (!ready || hasLoadedPrevious.current) return;
    hasLoadedPrevious.current = true;
    if (estimate) setForm(createFormFromWorkload(estimate.workload));
  }, [ready, estimate]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function chooseTemplate(templateKey) {
    setForm((current) => ({
      ...current,
      trafficTemplate: templateKey,
      trafficCurve: TRAFFIC_TEMPLATES[templateKey].curve.map(String),
    }));
    setErrors({});
  }

  function updateHour(hour, value) {
    setForm((current) => {
      const trafficCurve = [...current.trafficCurve];
      trafficCurve[hour] = value;
      // Editing a value means this is no longer exactly the template.
      return { ...current, trafficCurve, trafficTemplate: "custom" };
    });
    setErrors((current) => ({ ...current, [`trafficCurve[${hour}]`]: undefined }));
  }

  // Copies values found in the plain-English description into the form.
  function applyParsedFields(fields) {
    setForm((current) => {
      const next = { ...current };
      if (fields.name !== undefined) next.name = fields.name;
      if (fields.users !== undefined) next.users = String(fields.users);
      if (fields.storageGb !== undefined) next.storageGb = String(fields.storageGb);
      if (fields.dataOutGb !== undefined) next.dataOutGb = String(fields.dataOutGb);
      if (fields.trafficCurve !== undefined) {
        next.trafficCurve = fields.trafficCurve.map(String);
        next.trafficTemplate = fields.trafficTemplate || "custom";
      }
      for (const flag of ["osControlRequired", "dataMustStayOnCampus", "readyMadeSoftware", "sharedAcrossOrganisations"]) {
        if (fields[flag] !== undefined) next[flag] = fields[flag];
      }
      return next;
    });
    setErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormMessage("");

    const { payload, errors: clientErrors } = buildPayload(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormMessage("Some fields need attention. They are highlighted below.");
      showToast("Please fix the highlighted fields.", "error");
      return;
    }

    const result = await runEstimate(payload);
    if (!result.ok) {
      setErrors(errorsFromDetails(result.details));
      setFormMessage(result.message);
      showToast(result.message, "error");
      return;
    }
    showToast("Estimate ready.");
    router.push("/recommendations");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formMessage && <ErrorBanner message={formMessage} />}

      <AiWorkloadInput onApply={applyParsedFields} />

      <div className="panel space-y-4">
        <h2 className="text-base font-semibold">Workload</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Application name" error={errors.name}>
            <input className={`field-input ${errors.name ? "field-input-error" : ""}`} value={form.name}
              onChange={(event) => updateField("name", event.target.value)} maxLength={80} />
          </Field>
          <Field label="Number of users" error={errors.users} tip="Used for SaaS pricing (Rs 150 per user per month).">
            <input type="number" min="1" step="1" inputMode="numeric" className={`field-input ${errors.users ? "field-input-error" : ""}`}
              value={form.users} onChange={(event) => updateField("users", event.target.value)} />
          </Field>
          <Field label="Storage required (GB)" error={errors.storageGb} tip="Charged at Rs 2 per GB per month.">
            <input type="number" min="0" step="any" inputMode="decimal" className={`field-input ${errors.storageGb ? "field-input-error" : ""}`}
              value={form.storageGb} onChange={(event) => updateField("storageGb", event.target.value)} />
          </Field>
          <Field label="Monthly data transfer out (GB)" error={errors.dataOutGb} tip="Charged at Rs 5 per GB.">
            <input type="number" min="0" step="any" inputMode="decimal" className={`field-input ${errors.dataOutGb ? "field-input-error" : ""}`}
              value={form.dataOutGb} onChange={(event) => updateField("dataOutGb", event.target.value)} />
          </Field>
        </div>
      </div>

      <div className="panel space-y-4">
        <h2 className="text-base font-semibold">24-hour traffic curve</h2>
        <Field label="Traffic template" hint={TRAFFIC_TEMPLATES[form.trafficTemplate]?.description}>
          <select className="field-input" value={form.trafficTemplate} onChange={(event) => chooseTemplate(event.target.value)}>
            {Object.entries(TRAFFIC_TEMPLATES).map(([key, template]) => (
              <option key={key} value={key}>{template.label}</option>
            ))}
          </select>
        </Field>
        <p className="text-sm text-slate-600">Requests per second for each hour of the day. Edit any value.</p>
        <TrafficEditor values={form.trafficCurve} errors={errors} onChange={updateHour} />
      </div>

      <div className="panel space-y-3">
        <h2 className="text-base font-semibold">Requirements</h2>
        <ToggleField label="OS-level control is required" description="You must install software or configure the operating system. Leads to IaaS."
          checked={form.osControlRequired} onChange={(value) => updateField("osControlRequired", value)} />
        <ToggleField label="Data must stay on campus" description="Leads to a Private, Hybrid or Community deployment."
          checked={form.dataMustStayOnCampus} onChange={(value) => updateField("dataMustStayOnCampus", value)} />
        <ToggleField label="A ready-made software product fits the need" description="You do not want to build the application. Leads to SaaS (if no OS control is needed)."
          checked={form.readyMadeSoftware} onChange={(value) => updateField("readyMadeSoftware", value)} />
        <ToggleField label="Shared with other organisations" description="For example several colleges using the same system. Can lead to a Community cloud."
          checked={form.sharedAcrossOrganisations} onChange={(value) => updateField("sharedAcrossOrganisations", value)} />
      </div>

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading && <Loader2 className="animate-spin" size={16} />}
        {loading ? "Calculating..." : "Calculate estimate"}
      </button>
    </form>
  );
}
