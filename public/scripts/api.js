export async function apiRequest(endpoint, method = "GET", body = null) {
  const response = await fetch(endpoint, {
    method,
    headers: method === "GET" ? {} : { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : null
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "request failed");
  }
  return result;
}
