function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || "https://fdhmrmdmpbommoshbmjt.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { url, serviceRoleKey };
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
  insertSupportEnquiry
};
