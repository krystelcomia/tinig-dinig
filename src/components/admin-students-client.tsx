"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserCheck,
  UserX,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  Star,
  UserPlus,
  Link2,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  evaluatePasswordStrength,
  formatListeningTimeLabel,
} from "@/lib/constants";
import { enterStudentView } from "@/lib/student-view";

export interface AdminAccountOption {
  id: string;
  name: string;
  email: string;
  username: string | null;
}

export interface StudentRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  studentId: string | null;
  gradeOrSection: string | null;
  accountStatus: string;
  assignedAdminId: string | null;
  assignedAdminName: string | null;
  createdAt: Date | string;
  exploredCount: number;
  completedCount: number;
  totalListenedSeconds: number;
  reviewCount: number;
}

interface StudentDetailPayload {
  student: {
    id: string;
    name: string;
    email: string;
    username: string | null;
    studentId: string | null;
    gradeOrSection: string | null;
    accountStatus: string;
    assignedAdminId?: string | null;
    assignedAdminName?: string | null;
    banReason: string | null;
    createdAt: string;
  };
  history: Array<{
    id: string;
    pieceTitle: string;
    genreName: string;
    progressPercent: number;
    totalListenedSeconds: number;
    completed: boolean;
    lastAccessedAt: string;
  }>;
  reviews: Array<{
    id: string;
    pieceTitle: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }>;
}

export function AdminStudentsClient({
  initialStudents,
  admins,
  currentAdminId,
}: {
  initialStudents: StudentRow[];
  admins: AdminAccountOption[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentRow[]>(initialStudents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "deactivated">("all");
  const [connectionFilter, setConnectionFilter] = useState<"all" | "mine" | "unlinked">("all");

  const [detail, setDetail] = useState<StudentDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);
  const [reason, setReason] = useState("");
  const [toggling, setToggling] = useState(false);

  // Create Student Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newStudentId, setNewStudentId] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newGradeOrSection, setNewGradeOrSection] = useState("");
  const [newAssignedAdminId, setNewAssignedAdminId] = useState<string>(currentAdminId);
  const [newPassword, setNewPassword] = useState("");
  const [newRecoveryCode, setNewRecoveryCode] = useState("");

  // Edit Link & Section Modal state
  const [editingLink, setEditingLink] = useState<StudentRow | null>(null);
  const [linkAdminId, setLinkAdminId] = useState<string>("");
  const [linkGradeSection, setLinkGradeSection] = useState<string>("");
  const [savingLink, setSavingLink] = useState(false);

  // Student View Impersonation state
  const [switchingStudentId, setSwitchingStudentId] = useState<string | null>(null);

  const filtered = students.filter((s) => {
    if (statusFilter !== "all" && s.accountStatus !== statusFilter) return false;
    if (connectionFilter === "mine" && s.assignedAdminId !== currentAdminId) return false;
    if (connectionFilter === "unlinked" && s.assignedAdminId) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.username?.toLowerCase().includes(q) ?? false) ||
        (s.studentId?.toLowerCase().includes(q) ?? false) ||
        (s.gradeOrSection?.toLowerCase().includes(q) ?? false) ||
        (s.assignedAdminName?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  function resetCreateForm() {
    setNewName("");
    setNewStudentId("");
    setNewEmail("");
    setNewUsername("");
    setNewGradeOrSection("");
    setNewAssignedAdminId(currentAdminId);
    setNewPassword("");
    setNewRecoveryCode("");
    setCreateError(null);
  }

  function openLinkModal(student: StudentRow) {
    setEditingLink(student);
    setLinkAdminId(student.assignedAdminId || "");
    setLinkGradeSection(student.gradeOrSection || "");
  }

  async function openDetail(id: string) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/students/${id}`);
      if (!res.ok) {
        toast.error("Hindi mabuksan ang detalye ng mag-aaral.");
        return;
      }
      const data = (await res.json()) as StudentDetailPayload;
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleOpenStudentView(student: { id: string; name: string }) {
    if (switchingStudentId) return;
    setSwitchingStudentId(student.id);
    const result = await enterStudentView(student);
    if (!result.ok) {
      toast.error(result.error);
      setSwitchingStudentId(null);
      return;
    }
    toast.success(`Binubuksan ang View ng Mag-aaral para kay ${student.name}...`);
    router.push("/dashboard");
    router.refresh();
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    const pwdStrength = evaluatePasswordStrength(newPassword);
    if (!pwdStrength.isValid) {
      setCreateError(
        "Ang password ay dapat hindi bababa sa 8 karakter at may malaking titik, maliit na titik, numero, at espesyal na karakter."
      );
      return;
    }

    if (newRecoveryCode.trim() && !/^\d{6}$/.test(newRecoveryCode.trim())) {
      setCreateError("Ang recovery code ay dapat eksaktong 6 na numero (hal. 482910).");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          studentId: newStudentId.trim(),
          email: newEmail.trim(),
          username: newUsername.trim(),
          gradeOrSection: newGradeOrSection.trim() || null,
          password: newPassword,
          recoveryCode: newRecoveryCode.trim() || null,
          assignedAdminId: newAssignedAdminId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Nabigo sa paggawa ng account ng mag-aaral.");
        return;
      }

      if (data.student) {
        setStudents((prev) => [data.student as StudentRow, ...prev]);
      }
      toast.success(`Matagumpay na nagawa at naidagdag si ${newName.trim()}.`);
      setCreateOpen(false);
      resetCreateForm();
    } catch {
      setCreateError("May naganap na error habang ginagawa ang account.");
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveLink(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLink) return;

    setSavingLink(true);
    try {
      const res = await fetch(`/api/admin/students/${editingLink.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedAdminId: linkAdminId || null,
          gradeOrSection: linkGradeSection.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Nabigo sa pag-update ng koneksyon.");
        return;
      }

      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingLink.id
            ? {
                ...s,
                assignedAdminId: data.assignedAdminId ?? null,
                assignedAdminName: data.assignedAdminName ?? null,
                gradeOrSection: data.gradeOrSection ?? null,
              }
            : s
        )
      );

      if (detail && detail.student.id === editingLink.id) {
        setDetail({
          ...detail,
          student: {
            ...detail.student,
            assignedAdminId: data.assignedAdminId ?? null,
            assignedAdminName: data.assignedAdminName ?? null,
            gradeOrSection: data.gradeOrSection ?? null,
          },
        });
      }

      toast.success(`Na-update ang koneksyon ni ${editingLink.name}.`);
      setEditingLink(null);
    } catch {
      toast.error("May naganap na error sa pag-save.");
    } finally {
      setSavingLink(false);
    }
  }

  async function handleConfirmStatusChange() {
    if (!confirmToggle) return;
    const nextStatus =
      confirmToggle.accountStatus === "active" ? "deactivated" : "active";

    setToggling(true);
    try {
      const res = await fetch(`/api/admin/students/${confirmToggle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: nextStatus === "deactivated" ? reason.trim() || null : null,
        }),
      });
      if (!res.ok) {
        toast.error("Nabigo sa pag-update ng katayuan ng account.");
        return;
      }
      setStudents((prev) =>
        prev.map((s) =>
          s.id === confirmToggle.id ? { ...s, accountStatus: nextStatus } : s
        )
      );
      toast.success(
        nextStatus === "deactivated"
          ? `Na-deactivate ang account ni ${confirmToggle.name}.`
          : `Na-reactivate ang account ni ${confirmToggle.name}.`
      );
      setConfirmToggle(null);
      setReason("");
    } finally {
      setToggling(false);
    }
  }

  const passwordStrength = evaluatePasswordStrength(newPassword);

  return (
    <div className="space-y-6">
      {/* Top Action Bar & Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Maghanap ng pangalan, Student ID, pangkat, o tagapangasiwa..."
              className="w-full rounded-xl border border-blue-200 bg-[#f8fbff] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1d4ed8] focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e40af]"
          >
            <UserPlus className="h-4 w-4" />
            <span>Magdagdag ng Mag-aaral</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-50 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Koneksyon:</span>
            {(
              [
                { key: "all", label: "Lahat" },
                { key: "mine", label: "Nakakonekta sa Akin" },
                { key: "unlinked", label: "Walang Nakakonekta" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setConnectionFilter(opt.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  connectionFilter === opt.key
                    ? "bg-[#0b1f3a] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Katayuan:</span>
            {(["all", "active", "deactivated"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === st
                    ? "bg-[#1d4ed8] text-white"
                    : "bg-blue-50/70 text-slate-700 hover:bg-blue-100"
                }`}
              >
                {st === "all"
                  ? "Lahat"
                  : st === "active"
                  ? "Aktibo"
                  : "Hindi Aktibo"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Walang nakarehistrong mag-aaral na tumutugma sa iyong filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-100 bg-[#f8fbff] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mag-aaral</th>
                  <th className="px-4 py-3.5">ID at Username</th>
                  <th className="px-4 py-3.5">Nakakonektang Tagapangasiwa</th>
                  <th className="px-4 py-3.5">Aktibidad</th>
                  <th className="px-4 py-3.5">Katayuan</th>
                  <th className="px-5 py-3.5 text-right">Mga Aksyon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filtered.map((s) => {
                  const isMine = s.assignedAdminId === currentAdminId;
                  const isSwitching = switchingStudentId === s.id;
                  return (
                    <tr key={s.id} className="hover:bg-blue-50/30">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#0b1f3a]">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                        {s.gradeOrSection && (
                          <p className="mt-1 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8]">
                            {s.gradeOrSection}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <p className="font-semibold text-[#0b1f3a]">
                          {s.studentId || "—"}
                        </p>
                        <p className="text-slate-500">
                          {s.username ? `@${s.username}` : "—"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        {s.assignedAdminName ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              isMine
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-blue-50 text-[#1d4ed8]"
                            }`}
                          >
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span>
                              {isMine
                                ? `${s.assignedAdminName} (Ikaw)`
                                : s.assignedAdminName}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                            Walang nakakonekta
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">
                        <p>
                          {s.exploredCount} piyesa · {s.completedCount} tapos
                        </p>
                        <p>
                          {formatListeningTimeLabel(s.totalListenedSeconds)} ·{" "}
                          {s.reviewCount} puna
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            s.accountStatus === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {s.accountStatus === "active" ? "Aktibo" : "Hindi Aktibo"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {s.accountStatus === "active" && (
                            <button
                              type="button"
                              disabled={Boolean(switchingStudentId)}
                              onClick={() => handleOpenStudentView(s)}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#0b1f3a] px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#163663] disabled:opacity-60"
                            >
                              {isSwitching ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              <span>Buksan Bilang Mag-aaral</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openLinkModal(s)}
                            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 px-2.5 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Ikonekta / I-edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={loadingDetail}
                            onClick={() => openDetail(s.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-slate-50"
                          >
                            <span>Detalye</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmToggle(s)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                              s.accountStatus === "active"
                                ? "border-red-200 text-red-600 hover:bg-red-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {s.accountStatus === "active" ? (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                <span>I-deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>I-reactivate</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Student Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-blue-100 px-6 py-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
                  Magdagdag ng Account ng Mag-aaral
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Gumawa ng bagong account ng mag-aaral at ikonekta agad sa isang tagapangasiwa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Isara"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateStudent}
              className="flex-1 space-y-4 overflow-y-auto p-6"
            >
              {createError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {createError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Buong Pangalan *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="hal. Maria Clara Santos"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Numero ng Mag-aaral (Student ID) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudentId}
                    onChange={(e) => setNewStudentId(e.target.value)}
                    placeholder="hal. 2026-00105"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="maria@paaralan.ph"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="hal. maria_santos"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Baitang o Pangkat (Opsyonal)
                  </label>
                  <input
                    type="text"
                    value={newGradeOrSection}
                    onChange={(e) => setNewGradeOrSection(e.target.value)}
                    placeholder="hal. Baitang 10 - Rizal"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Tagapangasiwang Nakakonekta
                  </label>
                  <select
                    value={newAssignedAdminId}
                    onChange={(e) => setNewAssignedAdminId(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  >
                    <option value="">Walang nakakonekta</option>
                    {admins.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.id === currentAdminId ? " (Ikaw)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    Pansamantalang Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Hindi bababa sa 8 karakter"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                  />
                  {newPassword.length > 0 && (
                    <p
                      className={`mt-1 text-[11px] font-medium ${
                        passwordStrength.isValid
                          ? "text-emerald-600"
                          : "text-amber-600"
                      }`}
                    >
                      {passwordStrength.isValid
                        ? "Matatag ang password."
                        : "Dapat may malaking titik, maliit na titik, numero, at simbolo."}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                    6-Digit Recovery Code (Opsyonal)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={newRecoveryCode}
                    onChange={(e) =>
                      setNewRecoveryCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="hal. 482910"
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm tracking-widest outline-none focus:border-[#1d4ed8]"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Para makapag-reset ng password kung makalimutan ito.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Kanselahin
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Gawin at Ikonekta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link & Section Edit Modal */}
      {editingLink && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
                  Ikonekta at I-edit ang Mag-aaral
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {editingLink.name} ({editingLink.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingLink(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Isara"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="mt-5 space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#0b1f3a]">
                    Tagapangasiwang Nakakonekta
                  </label>
                  {linkAdminId !== currentAdminId && (
                    <button
                      type="button"
                      onClick={() => setLinkAdminId(currentAdminId)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1d4ed8] hover:underline"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Ikonekta sa Akin
                    </button>
                  )}
                </div>
                <select
                  value={linkAdminId}
                  onChange={(e) => setLinkAdminId(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                >
                  <option value="">Walang nakakonekta</option>
                  {admins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.id === currentAdminId ? " (Ikaw)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0b1f3a]">
                  Baitang o Pangkat
                </label>
                <input
                  type="text"
                  value={linkGradeSection}
                  onChange={(e) => setLinkGradeSection(e.target.value)}
                  placeholder="hal. Baitang 10 - Rizal"
                  className="w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingLink(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Kanselahin
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
                >
                  {savingLink && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>I-save ang Pagbabago</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 px-6 py-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
                  {detail.student.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {detail.student.email} · ID: {detail.student.studentId || "—"}
                  {detail.student.gradeOrSection
                    ? ` · ${detail.student.gradeOrSection}`
                    : ""}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#1d4ed8]">
                  Tagapangasiwa:{" "}
                  {detail.student.assignedAdminName || "Walang nakakonekta"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {detail.student.accountStatus === "active" && (
                  <button
                    type="button"
                    disabled={Boolean(switchingStudentId)}
                    onClick={() =>
                      handleOpenStudentView({
                        id: detail.student.id,
                        name: detail.student.name,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1f3a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#163663]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Buksan Bilang Mag-aaral</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                  aria-label="Isara"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Kasaysayan ng Pakikinig ({detail.history.length})
                </h3>
                {detail.history.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Wala pang aktibidad ng pakikinig.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-blue-50 rounded-2xl border border-blue-100">
                    {detail.history.map((h) => (
                      <li
                        key={h.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#0b1f3a]">{h.pieceTitle}</p>
                          <p className="text-slate-500">
                            {h.genreName} · {formatListeningTimeLabel(h.totalListenedSeconds)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                            h.completed
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-blue-50 text-[#1d4ed8]"
                          }`}
                        >
                          {h.completed && <CheckCircle2 className="h-3 w-3" />}
                          {h.progressPercent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Mga Rating at Komento ({detail.reviews.length})
                </h3>
                {detail.reviews.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">Wala pang naipasang puna.</p>
                ) : (
                  <ul className="mt-2 space-y-2.5">
                    {detail.reviews.map((r) => (
                      <li
                        key={r.id}
                        className="rounded-xl border border-blue-100 bg-[#f8fbff] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-[#0b1f3a]">
                          <span>{r.pieceTitle}</span>
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {r.rating}/5
                          </span>
                        </div>
                        {r.comment && <p className="mt-1 text-slate-600">{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Deactivate/Reactivate Modal */}
      {confirmToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">
              {confirmToggle.accountStatus === "active"
                ? "I-deactivate ang Account?"
                : "I-reactivate ang Account?"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {confirmToggle.accountStatus === "active"
                ? `Hindi makakapag-log in si ${confirmToggle.name} at agad na isasara ang aktibong sesyon.`
                : `Ibabalik ang access ni ${confirmToggle.name} sa platform.`}
            </p>
            {confirmToggle.accountStatus === "active" && (
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Dahilan ng pag-deactivate (opsyonal)"
                className="mt-3 w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
              />
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmToggle(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={handleConfirmStatusChange}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                  confirmToggle.accountStatus === "active"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {toggling && <Loader2 className="h-4 w-4 animate-spin" />}
                Kumpirmahin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
