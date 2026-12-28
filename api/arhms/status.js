module.exports = async (req, res) => {
  const { isSameOrigin, verifyCapability } = require("../../lib/arhms-security");

  if (!isSameOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: "Unsupported request origin"
    });
  };

  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const { reference } = req.body || {};

    if (!reference || typeof reference !== "string") {
      return res.status(400).json({
        success: false,
        error: "Payment reference is required"
      });
    }

    if (!/^UTIL-[A-Za-z0-9-]{8,100}$/.test(reference)) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment reference"
      });
    }

    if (!process.env.ARHMS_CAPABILITY_SECRET) {
      return res.status(503).json({
        success: false,
        error: "Status service is not configured"
      });
    }

    if (!verifyCapability(req, "status", reference)) {
      return res.status(403).json({
        success: false,
        error: "Authenticated transaction ownership is required"
      });
    }

    const apiKey = process.env.ARHMS_COMMISSION_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: "ARHMS API key is not configured"
      });
    }

    const response = await fetch(
      `https://arhmsgh.com/api/v2/utilities/orders/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: apiKey,
          Accept: "application/json"
        }
      }
    );

    const result = await response.json();
    const data = result?.data && typeof result.data === "object" ? result.data : result;

    return res.status(response.status).json({
      success: response.ok && result?.success !== false,
      data: {
        reference,
        status: data.status ?? data.order_status ?? null,
        biller: data.biller ?? data.biller_name ?? null,
        amount: data.amount ?? data.amount_paid ?? null
      }
    });

  } catch (error) {
    console.error("ARHMS status request failed");

    return res.status(500).json({
      success: false,
      error: "Unable to retrieve payment status"
    });
  }
}
