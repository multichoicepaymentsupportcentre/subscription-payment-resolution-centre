function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || "https://fdhmrmdmpbommoshbmjt.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { url, serviceRoleKey };
}

async function findSupportEnquiryBySubmissionId(submissionId, fetchImpl = globalThis.fetch) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVER_NOT_CONFIGURED");
  }

  const query = new URL(url.replace(/\/$/, "") + "/rest/v1/support_enquiries");
  query.searchParams.set("select", "*");
  query.searchParams.set("verification_code", "eq." + submissionId);
  query.searchParams.set("limit", "1");

  const response = await fetchImpl(query.toString(), {
    method: "GET",
    headers: {
      apikey: serviceRoleKey,
      Authorization: "Bearer " + serviceRoleKey,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error("SUPABASE_LOOKUP_FAILED");
  }

  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function insertSupportEnquiry(data, fetchImpl = globalThis.fetch) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVER_NOT_CONFIGURED");
  }

  const response = await fetchImpl(url.replace(/\/$/, "") + "/rest/v1/support_enquiries", {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: "Bearer " + serviceRoleKey,
      "Content-Type": "application/json",
      Prefer: "return=minimal"
    },
    body: JSON.stringify([data])
  });

  if (!response.ok) {
    throw new Error("SUPABASE_INSERT_FAILED");
  }

  return true;
}

module.exports = {
  getSupabaseConfig,
  insertSupportEnquiry,
  findSupportEnquiryBySubmissionId
};
