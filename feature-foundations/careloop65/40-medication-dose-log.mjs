// CareLoop feature foundation: Add medication dose log validation foundation
// Standalone validation module; not yet connected to the CareLoop UI.

export const REQUIRED_FIELDS = Object.freeze(["patientId","medicineId","scheduledAt","doseStatus"]);

export function validate(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return {
      valid: false,
      missing: [...REQUIRED_FIELDS],
      errors: ["A record object is required."]
    };
  }

  const missing = REQUIRED_FIELDS.filter((field) => {
    const value = record[field];
    return value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "");
  });

  return {
    valid: missing.length === 0,
    missing,
    errors: missing.map((field) => ${field} is required.)
  };
}
