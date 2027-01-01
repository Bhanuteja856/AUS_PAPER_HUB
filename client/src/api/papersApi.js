const API_BASE = import.meta.env.VITE_API_URL || '';

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function fetchPapers(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });

  const query = searchParams.toString();
  const res = await fetch(`${API_BASE}/api/papers${query ? `?${query}` : ''}`);
  return handleResponse(res);
}

export async function fetchPaperById(id) {
  const res = await fetch(`${API_BASE}/api/papers/${encodeURIComponent(id)}`);
  return handleResponse(res);
}

export async function createPaper(payload) {
  const res = await fetch(`${API_BASE}/api/papers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function reportBrokenPaper(paperId, reason) {
  const res = await fetch(`${API_BASE}/api/papers/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paperId, reason }),
  });
  return handleResponse(res);
}

export async function fetchCurriculum(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });

  const query = searchParams.toString();
  const res = await fetch(`${API_BASE}/api/curriculum${query ? `?${query}` : ''}`);
  return handleResponse(res);
}
