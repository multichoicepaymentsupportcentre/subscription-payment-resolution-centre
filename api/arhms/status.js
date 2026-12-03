export default async function handler(req, res) {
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

    return res.status(response.status).json(result);

  } catch (error) {
    console.error("ARHMS status error:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to retrieve payment status"
    });
  }
}
