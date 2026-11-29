"use client";

import { useState } from "react";
import { Loader2, Save, KeyRound, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { evaluatePasswordStrength } from "@/lib/constants";
import { LogoutConfirmButton } from "./logout-confirm-dialog";

interface ProfileClientProps {
  user: {
    name: string;
    email: string;
    username: string | null;
    studentId: string | null;
    gradeOrSection: string | null;
    preferredFontSize: number;
    preferredLineSpacing: string;
    emailNotifications: boolean;
  };
}

export function ProfileClient({ user }: ProfileClientProps) {
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username || "");
  const [gradeOrSection, setGradeOrSection] = useState(user.gradeOrSection || "");
  const [preferredFontSize, setPreferredFontSize] = useState(user.preferredFontSize);
  const [preferredLineSpacing, setPreferredLineSpacing] = useState(
    user.preferredLineSpacing
  );
  const [emailNotifications, setEmailNotifications] = useState(user.emailNotifications);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username: username || undefined,
          gradeOrSection: gradeOrSection || null,
          preferredFontSize,
          preferredLineSpacing,
          emailNotifications,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Hindi na-save ang mga pagbabago.");
        return;
      }
      toast.success("Matagumpay na na-update ang iyong profile at kagustuhan.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!strength.isValid) {
      toast.error(
        "Ang bagong password ay dapat 8+ karakter at may malaki/maliit na titik at numero."
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Hindi magkatugma ang bagong password at kumpirmasyon.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        toast.error(error.message || "Nabigo sa pagpapalit ng password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success("Matagumpay na napalitan ang iyong password.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Profile & Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-3xl border border-blue-100 bg-white p-6 shadow-xs lg:col-span-7"
      >
        <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
          Impormasyon ng Mag-aaral at Kagustuhan
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Email
            </label>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Numero ng Mag-aaral
            </label>
            <input
              type="text"
              value={user.studentId || "—"}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Buong Pangalan
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
            Baitang at Seksyon
          </label>
          <input
            type="text"
            value={gradeOrSection}
            onChange={(e) => setGradeOrSection(e.target.value)}
            placeholder="Hal. Baitang 10 - Rizal"
            className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Default na Laki ng Teksto ({preferredFontSize}px)
            </label>
            <input
              type="range"
              min={14}
              max={26}
              step={2}
              value={preferredFontSize}
              onChange={(e) => setPreferredFontSize(Number(e.target.value))}
              className="mt-2 w-full accent-[#1d4ed8]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Agwat ng Linya sa Transkrip
            </label>
            <select
              value={preferredLineSpacing}
              onChange={(e) => setPreferredLineSpacing(e.target.value)}
              className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            >
              <option value="compact">Masikip</option>
              <option value="normal">Normal</option>
              <option value="relaxed">Maluwag</option>
              <option value="loose">Pinakamaluwag</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-xl bg-blue-50/70 p-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
            className="h-4 w-4 rounded border-blue-300 text-[#1d4ed8]"
          />
          <span>Tumanggap ng abiso sa mga bagong piyesa at anunsyo</span>
        </label>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
        >
          {savingProfile ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>I-save ang Profile</span>
        </button>
      </form>

      {/* Change Password & Session */}
      <div className="space-y-6 lg:col-span-5">
        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-3xl border border-blue-100 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#1d4ed8]" />
              <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
                Palitan ang Password
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((s) => !s)}
              className="text-xs font-semibold text-[#1d4ed8]"
            >
              {showPasswords ? (
                <span className="inline-flex items-center gap-1">
                  <EyeOff className="h-3.5 w-3.5" /> Itago
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> Ipakita
                </span>
              )}
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Kasalukuyang Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Bagong Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
            {newPassword && (
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Lakas: <span className="text-[#1d4ed8]">{strength.label}</span>
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Kumpirmahin ang Bagong Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b1f3a] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>I-update ang Password</span>
          </button>
        </form>

        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h3 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Sesyon ng Account
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Ligtas na isara ang iyong aktibong sesyon sa device na ito.
          </p>
          <div className="mt-4">
            <LogoutConfirmButton className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
