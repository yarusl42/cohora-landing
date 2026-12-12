const defaultDashboardUrl = "https://app.cohora.org";
const defaultApiUrl = "https://api.cohora.org";

export const dashboardUrl = (
  process.env.NEXT_PUBLIC_COHORA_DASHBOARD_URL || defaultDashboardUrl
).replace(/\/$/, "");

export const signInUrl = `${dashboardUrl}/login`;
export const signupUrl = `${dashboardUrl}/signup/owner`;

// The public localization endpoint is deliberately available before sign-in.
// Keep this separate from the dashboard URL so deployments can place the API
// on its own origin.
export const apiUrl = (
  process.env.NEXT_PUBLIC_COHORA_API_URL || defaultApiUrl
).replace(/\/$/, "");
