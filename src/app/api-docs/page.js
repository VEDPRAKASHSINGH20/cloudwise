import PageHeader from "../../components/common/PageHeader.js";

const ENDPOINTS = [
  ["GET", "/health", "Liveness check. Returns roll_no, problem and commit."],
  ["POST", "/api/estimate", "Workload JSON in, full recommendation, costs and scaling out."],
  ["POST", "/api/scenarios", "Validate, calculate and save a scenario (201)."],
  ["GET", "/api/scenarios", "List saved scenarios, newest first."],
  ["GET", "/api/scenarios/{id}", "One full saved scenario (404 if missing)."],
  ["DELETE", "/api/scenarios/{id}", "Delete a scenario (404 if missing)."],
];

const REQUEST_EXAMPLE = `{
  "name": "College ERP",
  "users": 500,
  "trafficTemplate": "college-erp",
  "trafficCurve": [5,3,2,2,2,4,10,40,120,180,200,190,150,170,180,160,100,60,30,20,15,10,8,6],
  "storageGb": 100,
  "dataOutGb": 50,
  "osControlRequired": false,
  "dataMustStayOnCampus": true,
  "readyMadeSoftware": false,
  "sharedAcrossOrganisations": false
}`;

const RESPONSE_EXAMPLE = `{
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Private",
    "reasons": ["..."],
    "warnings": [],
    "rulesFired": ["SVC-3", "DEP-3"]
  },
  "costs": {
    "options": [
      { "key": "iaas-on-demand", "label": "IaaS On-demand",
        "compute": 4800, "storage": 200, "transfer": 250, "total": 5250 }
    ],
    "cheapestKey": "iaas-on-demand",
    "breakEven": { "breakEvenMonth": null, "message": "..." },
    "mixedPlan": { "reservedInstances": 1, "total": 3858 }
  },
  "scaling": {
    "hourly": [{ "hour": 0, "requestsPerSecond": 5, "requiredInstances": 1,
                 "availableInstances": 1, "slaBreach": false }],
    "slaBreachHours": [8, 9],
    "overProvisioningWastePercent": 44.44,
    "monthlySavings": 4080
  },
  "summary": { "cheapestOption": "IaaS On-demand", "estimatedMonthlySavings": 4080 }
}   (shortened)`;

const ERROR_EXAMPLE = `HTTP 422
{
  "error": "Validation failed.",
  "details": [{ "field": "trafficCurve", "message": "Traffic curve must contain exactly 24 hourly values." }]
}`;

function CodeBlock({ children }) {
  return <pre className="overflow-x-auto rounded-md bg-slate-900 p-4 text-xs text-slate-100">{children}</pre>;
}

export default function ApiDocsPage() {
  return (
    <>
      <PageHeader title="API Documentation" description="All endpoints return JSON. No login is needed." />
      <div className="space-y-6">
        <div className="panel overflow-x-auto p-0">
          <table className="w-full min-w-[520px] border-collapse">
            <thead>
              <tr><th className="table-head">Method</th><th className="table-head">Path</th><th className="table-head">Description</th></tr>
            </thead>
            <tbody>
              {ENDPOINTS.map(([method, path, description]) => (
                <tr key={method + path}>
                  <td className="table-cell font-semibold">{method}</td>
                  <td className="table-cell font-mono text-xs">{path}</td>
                  <td className="table-cell text-slate-600">{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">POST /api/estimate: request</h2>
          <p className="text-sm text-slate-600">
            Send <code>trafficCurve</code> (exactly 24 numbers) or a <code>trafficTemplate</code> of college-erp, food-delivery, e-commerce or custom.
            <code> readyMadeSoftware</code> and <code>sharedAcrossOrganisations</code> are optional (default false).
          </p>
          <CodeBlock>{REQUEST_EXAMPLE}</CodeBlock>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Response (200)</h2>
          <CodeBlock>{RESPONSE_EXAMPLE}</CodeBlock>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Status codes</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>200 or 201: success.</li>
            <li>400: the body is not valid JSON, or the scenario id is malformed.</li>
            <li>404: scenario not found.</li>
            <li>422: valid JSON but invalid values. The details list says which field and why.</li>
            <li>500: unexpected server or database error.</li>
          </ul>
          <CodeBlock>{ERROR_EXAMPLE}</CodeBlock>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Try it from a terminal</h2>
          <CodeBlock>{`curl -X POST https://YOUR-APP.vercel.app/api/estimate \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Demo","users":100,"trafficTemplate":"food-delivery","storageGb":50,"dataOutGb":20,"osControlRequired":false,"dataMustStayOnCampus":false}'`}</CodeBlock>
        </section>
      </div>
    </>
  );
}
