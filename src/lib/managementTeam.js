




const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}/api/admin/management-team${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Management team request failed.");
  }

  return data;
}

export async function getManagementTeam() {
  const data = await request("");
  return data.team || [];
}

export async function createManagementTeamMember(member) {
  const data = await request("", {
    method: "POST",
    body: JSON.stringify(member),
  });

  return data.member;
}

export async function updateManagementTeamMember(id, member) {
  const data = await request(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(member),
  });

  return data.member;
}

export async function deleteManagementTeamMember(id) {
  return request(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function updateManagementTeamStatus(id, status) {
  const data = await request(
    `/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );

  return data.member;
}

export async function updateManagementTeamFeatured(id, featured) {
  const data = await request(
    `/${encodeURIComponent(id)}/featured`,
    {
      method: "PATCH",
      body: JSON.stringify({ featured }),
    }
  );

  return data.member;
}
