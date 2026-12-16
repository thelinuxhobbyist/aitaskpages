import { getCloudflareContext } from "@opennextjs/cloudflare";
import { render } from "@react-email/render";
import NewMessageEmail from "@/emails/new-message";
import NewRequirementMatchEmail from "@/emails/new-requirement-match";
import RequirementInterestEmail from "@/emails/requirement-interest";
import SenderConfirmationEmail from "@/emails/sender-confirmation";
import WelcomeEmail from "@/emails/welcome";

/** Default sender — override via EMAIL_FROM; domain must be onboarded in Cloudflare Email Sending. */
const DEFAULT_EMAIL_FROM = "AI Task Pages <notify@aitaskpages.com>";

type EmailAddress = { email: string; name: string };

/** Cloudflare Email Sending Workers binding. */
export type SendEmailBinding = {
  send(message: {
    to?: string | EmailAddress | (string | EmailAddress)[];
    from: string | EmailAddress;
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string | EmailAddress;
    headers?: Record<string, string>;
  }): Promise<{ messageId: string }>;
};

/** Parse "Name <email@domain>" into the structured form Cloudflare expects. */
export function parseEmailAddress(value: string): string | EmailAddress {
  const match = value.trim().match(/^(.*?)\s*<([^>]+)>$/);
  if (!match) return value.trim();
  const name = match[1].replace(/^["']|["']$/g, "").trim();
  const email = match[2].trim();
  return name ? { email, name } : email;
}

function getEnv(): CloudflareEnv | null {
  try {
    return getCloudflareContext().env;
  } catch {
    return null;
  }
}

/** Sender address, overridable via the EMAIL_FROM env var / binding. */
export function getEmailFrom(): string {
  const env = getEnv();
  if (typeof env?.EMAIL_FROM === "string" && env.EMAIL_FROM) {
    return env.EMAIL_FROM;
  }
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  return DEFAULT_EMAIL_FROM;
}

const DEFAULT_MARKETING_FROM = "AI Task Pages <notify@aitaskpages.com>";

/** Marketing sender — falls back to transactional from address. */
export function getMarketingFrom(): string {
  const env = getEnv();
  if (typeof env?.MARKETING_EMAIL_FROM === "string" && env.MARKETING_EMAIL_FROM) {
    return env.MARKETING_EMAIL_FROM;
  }
  if (process.env.MARKETING_EMAIL_FROM) return process.env.MARKETING_EMAIL_FROM;
  return getEmailFrom() || DEFAULT_MARKETING_FROM;
}

function getEmailBinding(): SendEmailBinding {
  const env = getEnv();
  const binding = env?.EMAIL;
  if (!binding) {
    throw new Error("EMAIL binding is not configured");
  }
  return binding;
}

/** Returns true when the Cloudflare Email Sending binding is available. */
export function isEmailConfigured(): boolean {
  return !!getEnv()?.EMAIL;
}

export type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  from?: string;
  headers?: Record<string, string>;
};

/** Send one email through Cloudflare Email Sending. */
export async function sendEmail(params: SendEmailParams): Promise<void> {
  await getEmailBinding().send({
    to: params.to,
    from: parseEmailAddress(params.from ?? getEmailFrom()),
    subject: params.subject,
    html: params.html,
    headers: params.headers,
  });
}

/** Notifies a conversation participant that they have a new message. */
export async function sendNewMessageEmail(params: {
  to: string;
  recipientName: string;
  otherPartyName: string;
  conversationUrl: string;
}) {
  const html = await render(
    NewMessageEmail({
      recipientName: params.recipientName,
      otherPartyName: params.otherPartyName,
      conversationUrl: params.conversationUrl,
    })
  );

  await sendEmail({
    to: params.to,
    subject: "You have a new message on AI Task Pages",
    html,
  });
}

export async function sendSenderConfirmationEmail(params: {
  to: string;
  senderName: string;
  expertName: string;
  conversationUrl: string;
}) {
  const html = await render(
    SenderConfirmationEmail({
      senderName: params.senderName,
      expertName: params.expertName,
      conversationUrl: params.conversationUrl,
    })
  );

  await sendEmail({
    to: params.to,
    subject: `Message sent to ${params.expertName} — AI Task Pages`,
    html,
  });
}

export async function sendWelcomeEmail(params: {
  to: string;
  name?: string;
}) {
  const html = await render(WelcomeEmail({ name: params.name }));

  await sendEmail({
    to: params.to,
    subject: "Welcome to AI Task Pages",
    html,
  });
}

/** Notifies an expert about a new matching requirement. */
export async function sendNewRequirementMatchEmail(params: {
  to: string;
  expertName: string;
  requirementTitle: string;
  companyName: string;
  requirementUrl: string;
}) {
  const html = await render(
    NewRequirementMatchEmail({
      expertName: params.expertName,
      requirementTitle: params.requirementTitle,
      companyName: params.companyName,
      requirementUrl: params.requirementUrl,
    })
  );

  await sendEmail({
    to: params.to,
    subject: `New AI requirement: ${params.requirementTitle}`,
    html,
  });
}

/** Notifies a business when an expert expresses interest. */
export async function sendRequirementInterestEmail(params: {
  to: string;
  businessName: string;
  requirementTitle: string;
  expertName: string;
  interestedExpertsUrl: string;
}) {
  const html = await render(
    RequirementInterestEmail({
      businessName: params.businessName,
      requirementTitle: params.requirementTitle,
      expertName: params.expertName,
      interestedExpertsUrl: params.interestedExpertsUrl,
    })
  );

  await sendEmail({
    to: params.to,
    subject: `${params.expertName} is interested in your requirement`,
    html,
  });
}
