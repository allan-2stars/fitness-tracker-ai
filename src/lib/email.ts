import { isEmailConfigured } from "@/lib/env";

export async function sendEmail(args: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { sent: false, error: "Email not configured — RESEND_API_KEY or RESEND_FROM_EMAIL missing" };
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: args.to,
      subject: args.subject,
      html: args.html,
    });

    return { sent: true };
  } catch (error: any) {
    console.error("Email send failed:", error.message ?? error);
    return { sent: false, error: error.message ?? "Unknown email error" };
  }
}
