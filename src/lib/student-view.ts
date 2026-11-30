import { authClient } from "@/lib/auth-client";

export async function enterStudentView(student: {
  id: string;
  name: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await fetch("/api/admin/impersonate-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phase: "start",
        studentId: student.id,
        studentName: student.name,
      }),
    }).catch(() => null);

    const res = await authClient.admin.impersonateUser({
      userId: student.id,
    });

    if (res.error) {
      return {
        ok: false,
        error:
          res.error.message ||
          "Hindi mabuksan ang view ng mag-aaral. Tiyaking aktibo ang account.",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "May naganap na error habang lumilipat sa view ng mag-aaral.",
    };
  }
}
