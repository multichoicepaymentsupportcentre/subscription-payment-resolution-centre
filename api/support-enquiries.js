const { isSameOrigin } = require("../lib/arhms-security");
const { insertSupportEnquiry } = require("../lib/supabase-server");
const {
  validateSupportSubmission,
  createCustomerReference
} = require("../lib/support-submission");

function sendError(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

  if (!isSameOrigin(req)) {
    return sendError(res, 403, "This request could not be verified.");
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendError(res, 405, "This request method is not allowed.");
  }

  const contentType = String(req.headers?.["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return sendError(res, 415, "Send the support request as JSON.");
  }

  const body = req.body && typeof req.body === "object" ? req.body : null;
  if (!body || typeof body.data !== "object" || Array.isArray(body.data)) {
    return sendError(res, 400, "Provide valid support request details.");
  }
  if (typeof body.idempotency_key !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.idempotency_key)) {
    return sendError(res, 400, "The submission identifier is invalid.");
  }
  if (body.data.verification_code !== body.idempotency_key) {
    return sendError(res, 400, "The submission identifier does not match.");
  }

  const validationError = validateSupportSubmission(body.data);
  if (validationError) {
    return sendError(res, 400, validationError);
  }

  try {
    await insertSupportEnquiry(body.data);
    return res.status(201).json({
      success: true,
      customer_reference: createCustomerReference(body.idempotency_key),
      message: "Your support enquiry was submitted for review."
    });
  } catch (error) {
    if (error.message === "SUPABASE_SERVER_NOT_CONFIGURED") {
      console.error("Support submission is not configured");
      return sendError(res, 503, "Support submission is temporarily unavailable.");
    }

    console.error("Support submission failed");
    return sendError(res, 500, "We could not submit your request. Please try again.");
  }
}

module.exports = handler;
