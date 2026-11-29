
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function getCurrentUser() {
  try {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) return null;

    const data = await response.json();
    return data.success ? data.user : null;
  } catch (error) {
    console.error("Unable to check login session:", error);
    return null;
  }
}

export async function logout() {
  const response = await fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to log out.");
  }

  return response.json();
}
