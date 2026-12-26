import { TRAFFIC_TEMPLATES } from "../config/trafficTemplates.js";

const MAX_USERS = 1000000;
const MAX_RPS = 1000000;
const MAX_GB = 10000000;

function isNonNegativeNumber(value, max) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

// Checks the workload JSON and returns { valid, errors, workload }.
// "errors" is a list of { field, message } so the UI and API can show helpful text.
export function validateWorkload(body) {
  const errors = [];

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: [{ field: "body", message: "Request body must be a JSON object." }] };
  }

  // 1. Name
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 80) {
    errors.push({ field: "name", message: "Workload name is required (1 to 80 characters)." });
  }

  // 2. Users
  if (!Number.isInteger(body.users) || body.users < 1 || body.users > MAX_USERS) {
    errors.push({ field: "users", message: `Users must be a whole number between 1 and ${MAX_USERS}.` });
  }

  // 3. Traffic curve: either 24 explicit values, or a known template name.
  let trafficCurve = body.trafficCurve;
  let trafficTemplate = body.trafficTemplate || "custom";

  if (trafficCurve === undefined || trafficCurve === null) {
    const template = TRAFFIC_TEMPLATES[body.trafficTemplate];
    if (template) {
      trafficCurve = [...template.curve];
    } else {
      errors.push({
        field: "trafficCurve",
        message: "Provide trafficCurve (24 numbers) or a valid trafficTemplate: " + Object.keys(TRAFFIC_TEMPLATES).join(", ") + ".",
      });
    }
  }

  if (trafficCurve !== undefined && trafficCurve !== null) {
    if (!Array.isArray(trafficCurve) || trafficCurve.length !== 24) {
      errors.push({ field: "trafficCurve", message: "Traffic curve must contain exactly 24 hourly values." });
    } else {
      trafficCurve.forEach((value, hour) => {
        if (!isNonNegativeNumber(value, MAX_RPS)) {
          errors.push({
            field: `trafficCurve[${hour}]`,
            message: `Hour ${hour} must be a number from 0 to ${MAX_RPS} requests/second.`,
          });
        }
      });
    }
  }

  // 4. Storage and data transfer
  if (!isNonNegativeNumber(body.storageGb, MAX_GB)) {
    errors.push({ field: "storageGb", message: "Storage (GB) must be a number of 0 or more." });
  }
  if (!isNonNegativeNumber(body.dataOutGb, MAX_GB)) {
    errors.push({ field: "dataOutGb", message: "Monthly data transfer out (GB) must be a number of 0 or more." });
  }

  // 5. Yes/no questions. The two extra ones are optional and default to false.
  if (typeof body.osControlRequired !== "boolean") {
    errors.push({ field: "osControlRequired", message: "osControlRequired must be true or false." });
  }
  if (typeof body.dataMustStayOnCampus !== "boolean") {
    errors.push({ field: "dataMustStayOnCampus", message: "dataMustStayOnCampus must be true or false." });
  }
  for (const optionalField of ["readyMadeSoftware", "sharedAcrossOrganisations"]) {
    if (body[optionalField] !== undefined && typeof body[optionalField] !== "boolean") {
      errors.push({ field: optionalField, message: `${optionalField} must be true or false if provided.` });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    workload: {
      name,
      users: body.users,
      trafficTemplate,
      trafficCurve,
      storageGb: body.storageGb,
      dataOutGb: body.dataOutGb,
      osControlRequired: body.osControlRequired,
      dataMustStayOnCampus: body.dataMustStayOnCampus,
      readyMadeSoftware: body.readyMadeSoftware === true,
      sharedAcrossOrganisations: body.sharedAcrossOrganisations === true,
    },
  };
}
