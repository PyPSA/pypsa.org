// Pushes brevo/doi.html to the Brevo double opt-in template.
import { readFileSync } from "node:fs";

function need(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable ${name}`);
    process.exit(1);
  }
  return value;
}

const apiKey = need("BREVO_API_KEY");
const templateId = need("BREVO_DOI_TEMPLATE_ID");
const sender = { name: "PyPSA", email: "noreply@news.pypsa.org" };
const replyTo = process.env.BREVO_REPLY_TO || "contact@pypsa.org";
const htmlContent = readFileSync(new URL("../brevo/doi.html", import.meta.url), "utf8");

const res = await fetch(`https://api.brevo.com/v3/smtp/templates/${templateId}`, {
  method: "PUT",
  headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
  body: JSON.stringify({
    templateName: "pypsa.org DOI confirm",
    subject: "Confirm your PyPSA newsletter subscription",
    sender,
    replyTo,
    tag: "optin",
    isActive: true,
    htmlContent,
  }),
});
if (!res.ok) {
  console.error(`Brevo responded ${res.status}: ${await res.text()}`);
  process.exit(1);
}
process.stdout.write(`Updated template ${templateId}` + "\n");
