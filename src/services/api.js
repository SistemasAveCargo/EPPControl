const API_URL = import.meta.env.VITE_API_URL;
const API_KEY = import.meta.env.VITE_API_KEY;

export async function fetchAllData() {
  const res = await fetch(`${API_URL}?action=getAllData&key=${encodeURIComponent(API_KEY)}`);
  const data = await res.json();
  if (data.status !== "ok") throw new Error(data.message || "Error al cargar datos");
  return data;
}

export async function postAction(action, payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8" // Evita preflight CORS en Apps Script
    },
    body: JSON.stringify({
      key: API_KEY,
      action,
      payload
    })
  });
  const data = await res.json();
  if (data.status !== "ok") throw new Error(data.message || "Error al guardar");
  return data;
}