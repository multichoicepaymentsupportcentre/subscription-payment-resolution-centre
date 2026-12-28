const crypto = require("crypto");

const ALLOWED_SUBMISSION_FIELDS = new Set([
  "full_name",
  "phone",
  "email",
  "service",
  "complaint",
  "iuc_number",
  "amount_paid",
  "verification_code",
  "arhms_reference",
  "payment_method",
  "transaction_reference",
  "payment_status",
  "payment_verified_at",
  "verified_by"
]);

const SUBSCRIPTION_CATEGORIES = new Set([
  "Check My Subscription",
  "Subscription Renewal Assistance",
  "Subscription Expiry Enquiry",
  "Verify My Account",
  "Subscription Disconnected",
  "General Subscription Enquiry",
  "Upgrade / Downgrade",
  "Subscription Not Activated",
  "Fix Error",
  "Activate Decoder",
  "Decoder Assistance"
]);

const GENERAL_SERVICES = new Set([
  "General Enquiry",
  "Subscription Enquiry",
  "Payment Enquiry",
  "Other"
]);

const SECRET_PATTERNS = [
  /\b(?:pin|otp|password)\b/i,
  /\bcvv\b/i,
  /\b(?:bank|card)[ -]?(?:password|pin|credential|secret)\b/i
];

function isUuid(value) {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getSubmissionCategory(data) {
  const match = String(data.complaint || "").match(/^Support category:\s*([^.]+)\./);
  return match ? match[1].trim() : "";
}

function containsSecretCredential(value) {
  return typeof value === "string"
    && SECRET_PATTERNS.some(pattern => pattern.test(value));
}

function canonicalPayload(payload) {
  const stable = {};
  ALLOWED_SUBMISSION_FIELDS.forEach(field => {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      let value = payload[field];
      if (value === undefined) value = null;
      if (typeof value === "string") value = value.trim();
      stable[field] = value;
    }
  });
  return JSON.stringify(stable, Object.keys(stable).sort());
}

function payloadHash(payload) {
  return crypto.createHash("sha256").update(canonicalPayload(payload)).digest("hex");
}

function validateSupportSubmission(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Please provide valid support details.";
  }

  const fieldNames = Object.keys(data);
  if (fieldNames.some(field => !ALLOWED_SUBMISSION_FIELDS.has(field))) {
    return "This submission contains unsupported fields.";
  }

  if (typeof data.full_name !== "string"
    || data.full_name.trim().length < 2
    || data.full_name.trim().length > 120) {
    return "Enter a valid full name.";
  }

  if (typeof data.phone !== "string"
    || !/^\d{7,15}$/.test(data.phone.trim())) {
    return "Enter a valid phone number.";
  }

  if (typeof data.service !== "string"
    || data.service.trim().length < 2
    || data.service.trim().length > 120) {
    return "Select a valid DStv or GOtv service.";
  }

  const service = data.service.trim();
  const validSubscriptionService =
    service === "DStv Subscription"
    || service === "GOtv Subscription";
  const validPaymentService =
    /^Payment (?:Reversal|Complaint) - (?:DStv|GOtv|Other)$/.test(service);
  const validGeneralService = GENERAL_SERVICES.has(service);

  if (!validSubscriptionService && !validPaymentService && !validGeneralService) {
    return "Select a valid DStv or GOtv service.";
  }

  if (typeof data.complaint !== "string"
    || data.complaint.trim().length < 2
    || data.complaint.trim().length > 5000) {
    return "Enter a clear description of the support request.";
  }

  if (validSubscriptionService) {
    const category = getSubmissionCategory(data);
    if (!SUBSCRIPTION_CATEGORIES.has(category)) {
      return "Select a valid support request type.";
    }
  }

  if (data.iuc_number != null) {
    if (typeof data.iuc_number !== "string"
      || (data.iuc_number !== ""
        && !/^\d{5,20}$/.test(data.iuc_number))) {
      return "Enter a valid IUC or Smartcard number.";
    }
  }

  if (data.amount_paid != null
    && (typeof data.amount_paid !== "number"
      || !Number.isFinite(data.amount_paid)
      || data.amount_paid < 0
      || data.amount_paid > 1000000)) {
    return "Enter a valid payment amount.";
  }

  if (data.email != null
    && data.email !== ""
    && (typeof data.email !== "string"
      || data.email.length > 254
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))) {
    return "Enter a valid email address.";
  }

  if (data.verification_code !== undefined
    && !isUuid(data.verification_code)) {
    return "The submission identifier is invalid.";
  }

  if (typeof data.arhms_reference === "string"
    && data.arhms_reference.length > 120) {
    return "The transaction reference is too long.";
  }

  if (typeof data.payment_method === "string"
    && data.payment_method.length > 80) {
    return "Select a valid payment method.";
  }

  if (typeof data.transaction_reference === "string"
    && data.transaction_reference.length > 120) {
    return "The transaction reference is too long.";
  }

  if (Object.entries(data).some(([field, value]) =>
    typeof value === "string" && containsSecretCredential(value))) {
    return "Do not include PINs, OTPs, passwords or banking credentials.";
  }

  if (data.payment_status != null
    && data.payment_status !== "pending"
    && data.payment_status !== "paid"
    && data.payment_status !== "failed") {
    return "The payment status is invalid.";
  }

  if (data.payment_verified_at != null
    && typeof data.payment_verified_at !== "string") {
    return "The payment verification details are invalid.";
  }

  if (data.verified_by != null
    && typeof data.verified_by !== "string") {
    return "The verification details are invalid.";
  }

  return null;
}

function createCustomerReference(verificationCode) {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const source = isUuid(verificationCode)
    ? verificationCode.replace(/-/g, "").slice(0, 8)
    : crypto.randomBytes(4).toString("hex");
  return "MCS-" + date + "-" + source.toUpperCase();
}

module.exports = {
  ALLOWED_SUBMISSION_FIELDS,
  SUBSCRIPTION_CATEGORIES,
  validateSupportSubmission,
  createCustomerReference,
  containsSecretCredential,
  canonicalPayload,
  payloadHash
};
