import { defaultRules } from "../../../rules";

/** The DGCA document the rules were written from: the address in the rules file itself, so the footer cannot drift from it. */
export const DGCA_SOURCE_URL: string = String(defaultRules._meta.source_url ?? "");

/** Where feedback goes: the repository's Issues page. There is no email address on the site, on purpose. */
export const FEEDBACK_URL = "https://github.com/Vaibhav1962/Praapya/issues";

/**
 * The source for the line on the home page: "In December 2025, DGCA counted over 10.4 lakh passengers hit by cancellations."
 * TODO: no address for this figure is in the repository, and none is invented here. Put the DGCA release or the news report
 * that states it in this constant; the home page shows the line only once it is set, with a link to it.
 */
export const PROOF_SOURCE_URL = "";
