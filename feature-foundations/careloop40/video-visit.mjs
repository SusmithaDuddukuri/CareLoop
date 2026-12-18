/**
 * Video consultation visit records
 * Standalone CareLoop validation foundation.
 */

export const REQUIRED_FIELDS = Object.freeze(["appointmentId","patientId","doctorId","meetingStatus","scheduledAt"]);

export function validate(record) {
    const errors = [];

    if (!record || typeof record !== "object" || Array.isArray(record)) {
        return {
            valid: false,
            errors: ["A record object is required."]
        };
    }

    for (const field of REQUIRED_FIELDS) {
        const value = record[field];

        if (
            value === undefined ||
            value === null ||
            (typeof value === "string" && value.trim() === "")
        ) {
            errors.push(field + " is required.");
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

export default {
    REQUIRED_FIELDS,
    validate
};
