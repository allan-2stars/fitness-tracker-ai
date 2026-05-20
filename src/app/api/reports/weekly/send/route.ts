import { resolveActiveUser, requireAdmin } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { isEmailConfigured } from "@/lib/env";
import { logAudit } from "@/lib/audit";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const resolved = await requireAdmin();

    if (!isEmailConfigured()) {
      return NextResponse.json(
        { message: "Email not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL." },
        { status: 503 }
      );
    }

    // Find latest report
    const report = await prisma.weeklyReport.findFirst({
      where: { familyId: resolved.familyId },
      orderBy: { generatedAt: "desc" },
    });

    if (!report) {
      return NextResponse.json(
        { message: "No report available. Generate one first." },
        { status: 404 }
      );
    }

    // Get family member emails
    const members = await prisma.user.findMany({
      where: { familyId: resolved.familyId },
      select: { email: true, name: true },
    });

    const data = JSON.parse(report.reportJson);
    const subject = `Fitness-Pega Weekly Report — ${data.weekStart}`;

    // Simple HTML email body
    const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;">
<h1 style="color:#10b981">Fitness-Pega Weekly Report</h1>
<p style="color:#64748b">${data.weekStart} — ${data.weekEnd}</p>
<p>Active members: <strong>${data.familyStats.activeMembers}</strong> | Workouts: <strong>${data.familyStats.totalWorkouts}</strong></p>
${data.familyStats.topAchiever ? `<p>Top achiever: <strong>${data.familyStats.topAchiever.name}</strong> with ${data.familyStats.topAchiever.workouts} workouts</p>` : ""}
<p style="color:#64748b;margin-top:2rem">View full report in the Fitness-Pega app.</p>
</div>`;

    const results = [];
    for (const member of members) {
      const emailTo = process.env.RESEND_TO_EMAIL || member.email;
      const result = await sendEmail({ to: emailTo, subject, html });
      results.push({ email: emailTo, name: member.name, sent: result.sent, error: result.error });
    }

    await logAudit(resolved.effectiveUserId, "report.generated", {
      sentTo: results.length,
      weekStart: data.weekStart,
    });

    return NextResponse.json({ results });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Not authenticated") return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      if (error.message === "Admin access required") return NextResponse.json({ message: "Admin only" }, { status: 403 });
    }
    console.error("Report send error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
