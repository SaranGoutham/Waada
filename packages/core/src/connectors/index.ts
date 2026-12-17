// Connectors (M08a/b/c, AGENTS.md §6.7). Each connector also exports the
// contract name fetchInteractions from its own module; here the unique names
// avoid collisions at the @waada/core surface.
export {
  exchangeGmailCode,
  fetchGmailInteractions,
  GMAIL_READONLY_SCOPE,
  gmailAuthUrl,
  gmailConnected,
  gmailMessageToInteraction,
  gmailQuery,
} from "./gmail.ts";
export { crmFields, fetchHubSpotInteractions } from "./hubspot.ts";
export { fetchSlackInteractions } from "./slack.ts";
