"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Appointment } from "@/data/appointments";
import { adminClient, isFirebaseConfigured } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  watchPage,
  watchChanges,
  watchIncoming,
  searchDirectory,
  appointmentCounts,
  type Filter,
  type PageCursor,
} from "@/lib/appointments";
import {
  validName,
  nationalPhone,
  displayDate,
  validRequestedSchedule,
  confirmationFor,
  shouldNotify,
  slots,
} from "@/lib/schedule";
import { primeAudioPipeline, playNotificationChime } from "@/lib/notificationAudio";
import { useAppointmentAction } from "./useAppointmentAction";
import { AppointmentDialog } from "@/components/admin/AppointmentDialog";
import {
  Archive,
  Check,
  RotateCcw,
  Phone,
  MessageCircle,
  Search,
  LayoutDashboard,
  CalendarCheck,
  LogOut,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Sun,
  Sunset,
  Moon,
  Menu,
  X,
  Plus,
  ExternalLink,
  RefreshCw,
  Columns3,
  ListFilter,
  Lock,
  Loader2,
  ShieldCheck,
  Volume2,
  VolumeX,
  Bell,
  User,
} from "lucide-react";

const T = {
  bg: "#F3F6FA",
  sidebar: "#14283F",
  sidebarHover: "#1B3550",
  sidebarActive: "#0F766E",
  surface: "#FFFFFF",
  heading: "#172B42",
  body: "#43556B",
  secondary: "#63758A",
  border: "#D9E2EC",
  accent: "#0F766E",
  accentLight: "#E6F4F3",
  white: "#FFFFFF",
  pending: { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
  accepted: { bg: "#D1FAE5", text: "#065F46", border: "#6EE7B7" },
  rejected: { bg: "#FEE2E2", text: "#991B1B", border: "#FCA5A5" },
} as const;
type ViewMode = "kanban" | "table";

function DoctorLoginView() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    primeAudioPipeline();
    setError(null);
    setLoading(true);

    try {
      await signInWithEmailAndPassword(adminClient().auth, email.trim(), password);
    } catch {
      setError("Sign-in failed. Check your email, password and connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: T.bg }}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Brand Header */}
        <div className="p-8 text-center text-white" style={{ backgroundColor: T.sidebar }}>
          <div
            className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center font-bold text-lg mb-3 shadow-md"
            style={{ backgroundColor: T.accent, color: T.white }}
          >
            D
          </div>
          <h1 className="text-xl font-bold tracking-tight">Dermverse Clinic</h1>
          <p className="text-xs text-slate-300 mt-1 flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Doctor & Administration Portal
          </p>
        </div>

        {/* Form Body */}
        <form method="post" onSubmit={handleSubmit} className="p-8 space-y-5" autoComplete="off">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
            >
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="doctor-email"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Doctor Email
            </label>
            <div className="relative">
              <input
                type="email"
                id="doctor-email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter username"
                autoComplete="username"
                className="w-full rounded-lg border border-slate-300 py-2.5 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="doctor-password"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                id="doctor-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                className="w-full rounded-lg border border-slate-300 py-2.5 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-white font-semibold text-sm cursor-pointer shadow-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
            style={{ backgroundColor: T.accent }}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Sign In to Dashboard
              </>
            )}
          </button>

          <div className="pt-2 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors inline-flex items-center gap-1"
            >
              <ExternalLink className="h-3 w-3" />
              Return to Public Clinic Website
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sidebar                                                            */
/* ------------------------------------------------------------------ */

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  activeView: ViewMode;
  filter: Filter;
  onFilter: (filter: Filter) => void;
  onSelectView: (view: ViewMode) => void;
  onLogout: () => void;
}

function Sidebar({ open, onClose, activeView, onSelectView, onLogout, filter, onFilter }: SidebarProps) {
  const extra = filter === "Archived" || filter === "Directory";
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        aria-label="Dashboard navigation"
        style={{ backgroundColor: T.sidebar }}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col",
          "transition-transform duration-200 ease-in-out",
          "lg:translate-x-0 lg:static lg:z-auto lg:visible overflow-y-auto",
          open ? "translate-x-0" : "-translate-x-full invisible",
        )}
      >
        {/* Branding */}
        <div className="flex h-14 items-center gap-2.5 px-5 shrink-0 border-b border-[#1E3A5A]">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
            style={{ backgroundColor: T.accent, color: T.white }}
          >
            D
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[11px] font-medium uppercase tracking-widest" style={{ color: "#94A3B8" }}>
              Dermverse
            </span>
            <span className="text-[13px] font-semibold" style={{ color: T.white }}>
              Doctor Admin
            </span>
          </div>

          <button
            className="ml-auto lg:hidden p-1 rounded"
            style={{ color: "#94A3B8" }}
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="mt-4 flex-1 px-3 space-y-1">
          <button
            aria-pressed={!extra && activeView === "kanban"}
            onClick={() => {
              if (extra) onFilter("All");
              onSelectView("kanban");
              onClose();
            }}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors cursor-pointer text-left",
              !extra && activeView === "kanban" ? "shadow-sm" : "",
            )}
            style={{
              backgroundColor: !extra && activeView === "kanban" ? T.sidebarActive : "transparent",
              color: !extra && activeView === "kanban" ? T.white : "#94A3B8",
            }}
          >
            <Columns3 className="h-4.5 w-4.5 shrink-0" />
            Time Slot Columns
          </button>

          <button
            aria-pressed={!extra && activeView === "table"}
            onClick={() => {
              if (extra) onFilter("All");
              onSelectView("table");
              onClose();
            }}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors cursor-pointer text-left",
              !extra && activeView === "table" ? "shadow-sm" : "",
            )}
            style={{
              backgroundColor: !extra && activeView === "table" ? T.sidebarActive : "transparent",
              color: !extra && activeView === "table" ? T.white : "#94A3B8",
            }}
          >
            <ListFilter className="h-4.5 w-4.5 shrink-0" />
            All Appointments Table
          </button>

          <div className="pt-4 pb-2 px-3 text-[10px] font-semibold tracking-wider text-[#CBD5E1] uppercase">
            Quick Links
          </div>

          {(["Archived", "Directory"] as const).map((name) => (
            <button
              key={name}
              aria-pressed={filter === name}
              onClick={() => {
                onFilter(name);
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[#94A3B8] hover:bg-[#1B3550] hover:text-white aria-pressed:bg-teal-700 aria-pressed:text-white"
            >
              {name === "Archived" ? <Archive size={16} /> : <ClipboardList size={16} />}
              {name}
            </button>
          ))}
          <Link
            href="/appointment"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-[#94A3B8] hover:text-white hover:bg-[#1B3550] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <CalendarCheck className="h-4 w-4" />
              Patient Booking Form
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </Link>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-[#94A3B8] hover:text-white hover:bg-[#1B3550] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="h-4 w-4" />
              Public Website
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </nav>

        {/* Doctor Info & Logout */}
        <div className="p-3 border-t border-[#1E3A5A] space-y-1">
          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-red-400 hover:text-red-300 hover:bg-[#1B3550] transition-colors cursor-pointer text-left"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
          <Link
            href="/"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-[#94A3B8] hover:text-white hover:bg-[#1B3550] transition-colors"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            Exit Dashboard
          </Link>
        </div>
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Top bar                                                            */
/* ------------------------------------------------------------------ */

interface TopBarProps {
  onMenuClick: () => void;
  onOpenAddModal: () => void;
  onRefresh: () => void;
  onLogout: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  refreshing?: boolean;
  live: boolean;
  userEmail?: string | null;
}

function TopBar({
  onMenuClick,
  onOpenAddModal,
  onRefresh,
  onLogout,
  soundEnabled,
  onToggleSound,
  refreshing,
  live,
  userEmail,
}: TopBarProps) {
  return (
    <header
      className="flex min-h-14 items-center justify-between shrink-0 gap-1 px-2 sm:px-4 lg:px-6 border-b"
      style={{
        backgroundColor: T.surface,
        borderColor: T.border,
      }}
    >
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden p-1.5 rounded-md cursor-pointer hover:bg-slate-100"
          style={{ color: T.body }}
          onClick={onMenuClick}
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1
            className="text-sm min-[420px]:text-base font-semibold leading-tight"
            style={{
              color: T.heading,
              fontFamily: 'var(--font-jost), "Inter", system-ui, -apple-system, sans-serif',
            }}
          >
            Doctor Dashboard
          </h1>
          <p className="text-[11px] text-slate-500 hidden sm:block">
            Dr. Jansi&apos;s Dermverse Clinic{live && " • Live Cloud Database"}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 min-[420px]:gap-2 sm:gap-3">
        <button
          onClick={onToggleSound}
          title={soundEnabled ? "Mute notification sound" : "Enable notification sound"}
          aria-label={soundEnabled ? "Sound On, mute notifications" : "Sound Off, enable notifications"}
          className={cn(
            "flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            soundEnabled
              ? "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
          )}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-teal-700" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-slate-600" />
          )}
          <span className="hidden sm:inline">{soundEnabled ? "Sound On" : "Sound Off"}</span>
        </button>

        <button
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh appointments"
          className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          style={{ borderColor: T.border, color: T.secondary }}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          <span className="hidden md:inline">Refresh</span>
        </button>

        <button
          aria-label="New appointment"
          onClick={onOpenAddModal}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shadow-sm hover:opacity-95 transition-opacity"
          style={{ backgroundColor: T.accent }}
        >
          <Plus className="h-4 w-4" />
          <span className="hidden min-[520px]:inline">New Appointment</span>
        </button>

        <div className="hidden min-[900px]:flex lg:hidden xl:flex items-center gap-2 pl-2 border-l border-slate-200">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
            style={{ backgroundColor: T.accent, color: T.white }}
            title={userEmail || "Dr. Jansi"}
          >
            <User className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-slate-700 hidden sm:inline">
            {userEmail ? userEmail.split("@")[0] : "Dr. Jansi"}
          </span>
        </div>

        <button
          onClick={onLogout}
          aria-label="Sign Out of Doctor Dashboard"
          className="flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Summary card (Interactive)                                         */
/* ------------------------------------------------------------------ */

interface SummaryCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  accentColor?: string;
  isActive: boolean;
  onClick: () => void;
}

function SummaryCard({ label, value, icon: Icon, accentColor, isActive, onClick }: SummaryCardProps) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={cn(
        "rounded-lg border px-2 py-3 min-[390px]:px-4 flex items-center gap-2 min-[390px]:gap-3.5 transition-all cursor-pointer text-left w-full",
        isActive ? "ring-2 ring-offset-1 shadow-sm" : "hover:border-slate-400 hover:shadow-xs",
      )}
      style={{
        backgroundColor: T.surface,
        borderColor: isActive ? accentColor || T.accent : T.border,
      }}
    >
      <div
        className="flex h-10 w-10 items-center justify-center rounded-lg shrink-0"
        style={{
          backgroundColor: accentColor ? `${accentColor}18` : T.accentLight,
          color: accentColor || T.accent,
        }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wider" style={{ color: T.secondary }}>
          {label}
        </p>
        <p className="text-2xl font-bold leading-tight" style={{ color: accentColor || T.heading }}>
          {value}
        </p>
      </div>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Status Badge                                                       */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }: { status: Appointment["status"] | "Archived" }) {
  const styles = {
    Archived: { bg: "#F1F5F9", color: T.secondary, border: T.border },
    Pending: { bg: T.pending.bg, color: T.pending.text, border: T.pending.border },
    Accepted: { bg: T.accepted.bg, color: T.accepted.text, border: T.accepted.border },
    Rejected: { bg: T.rejected.bg, color: T.rejected.text, border: T.rejected.border },
  };
  const s = styles[status] || styles.Pending;
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0"
      style={{ backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}` }}
    >
      {status}
    </span>
  );
}

type Load = "loading" | "live" | "failed" | "offline" | "denied";
const filters: Filter[] = ["All", "Pending", "Accepted", "Rejected"];
const icons = [Sun, Sunset, Moon, Clock];
const control =
  "aria-pressed:bg-teal-800 aria-pressed:text-white aria-pressed:hover:bg-teal-900 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm font-medium hover:bg-teal-50 disabled:opacity-50";

type RowActions = {
  review: (item: Appointment, archive?: boolean) => void;
  decide: (item: Appointment, action: "Accepted" | "Rejected" | "Pending") => void;
  busy: boolean;
};

function needsReview(item: Appointment) {
  return (
    !validRequestedSchedule(item) ||
    !validName(item.patientName) ||
    !nationalPhone(item.phone) ||
    (item.status === "Accepted" && !confirmationFor(item))
  );
}

function ScheduleSummary({ item }: { item: Appointment }) {
  const day = item.status === "Accepted" ? item.scheduledDate : item.preferredDate;
  return (
    <div className="text-xs font-medium text-slate-600">
      {day && (
        <span className="inline-flex items-center gap-1.5">
          <CalendarCheck size={13} />
          {displayDate(day)}
        </span>
      )}
      {!item.archived && needsReview(item) && (
        <span className="block text-amber-900">Manual review required</span>
      )}
    </div>
  );
}

function Patient({
  item,
  actions,
  table = false,
}: {
  item: Appointment;
  actions: RowActions;
  table?: boolean;
}) {
  return (
    <button
      type="button"
      className="min-w-0 text-left text-sm font-semibold leading-snug text-[#172B42] hover:underline [overflow-wrap:anywhere]"
      aria-label={table ? "Review" : "Review request"}
      title="View appointment details"
      disabled={actions.busy}
      onClick={() => actions.review(item)}
    >
      {item.patientName || "Unnamed patient"}
      {item.message && (
        <MessageCircle aria-label="Patient note" className="ml-1 inline text-teal-700" size={14} />
      )}
    </button>
  );
}

function PhoneLink({ item }: { item: Appointment }) {
  const phone = nationalPhone(item.phone);
  return phone ? (
    <a className="hover:underline" href={"tel:+91" + phone}>
      {item.phone}
    </a>
  ) : (
    <span>{item.phone || "No phone"}</span>
  );
}

function ArchiveButton({ item, actions }: { item: Appointment; actions: RowActions }) {
  if (item.archived) return null;
  return (
    <button
      aria-label="Archive appointment"
      title="Archive appointment"
      disabled={actions.busy}
      className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
      onClick={() => actions.review(item, true)}
    >
      <Archive size={14} />
    </button>
  );
}

function Actions({
  item,
  actions,
  table = false,
}: {
  item: Appointment;
  actions: RowActions;
  table?: boolean;
}) {
  const pending = item.status === "Pending";
  const canAccept = !needsReview(item);
  if (item.archived)
    return (
      <button
        disabled={actions.busy}
        className="flex items-center gap-1 rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800"
        onClick={() => actions.review(item)}
      >
        <RotateCcw size={14} /> Restore
      </button>
    );
  if (pending && !table)
    return (
      <fieldset className="flex min-w-0 gap-2" disabled={actions.busy}>
        <button
          disabled={!canAccept}
          title={!canAccept ? "Cannot accept: patient name, phone, date, or slot is incomplete." : undefined}
          onClick={() => actions.decide(item, "Accepted")}
          className="flex-1 rounded-md py-1.5 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 flex items-center justify-center gap-1 text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: "#059669" }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Accept
        </button>
        <button
          onClick={() => actions.decide(item, "Rejected")}
          className="flex-1 rounded-md py-1.5 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 flex items-center justify-center gap-1 text-white shadow-xs disabled:opacity-50"
          style={{ backgroundColor: "#DC2626" }}
        >
          <XCircle className="h-3.5 w-3.5" />
          Reject
        </button>
      </fieldset>
    );
  const accepted = item.status === "Accepted";
  const small = "inline-flex items-center gap-1 rounded px-2 py-1 font-semibold disabled:opacity-50";
  return (
    <fieldset
      disabled={actions.busy}
      className={cn(
        "flex min-w-0 items-center gap-1.5",
        table ? "justify-end text-xs" : "flex-wrap justify-between text-[11px]",
      )}
    >
      {!table &&
        (accepted ? (
          <span className="flex items-center gap-1 font-medium text-emerald-700">
            <Check size={14} /> Confirmed
          </span>
        ) : (
          <span className="flex items-center gap-1 font-medium text-red-700">
            <X size={14} /> Declined
          </span>
        ))}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {accepted ? (
          <button
            className={cn(small, "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100")}
            onClick={() => actions.review(item)}
          >
            <MessageCircle size={12} />
            {canAccept ? "Message" : "Details"}
          </button>
        ) : (
          <button
            disabled={!canAccept}
            title={!canAccept ? "Cannot accept: patient name, phone, date, or slot is incomplete." : undefined}
            className={cn(small, "bg-emerald-600 text-white hover:bg-emerald-700 disabled:cursor-not-allowed")}
            onClick={() => actions.decide(item, "Accepted")}
          >
            Accept
          </button>
        )}
        {item.status !== "Pending" && (
          <button
            className={cn(small, "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}
            onClick={() => actions.decide(item, "Pending")}
          >
            Revert
          </button>
        )}
        {item.status !== "Rejected" && (
          <button
            className={cn(
              small,
              pending
                ? "bg-red-600 text-white hover:bg-red-700"
                : "border border-red-200 text-red-600 hover:bg-red-50",
            )}
            onClick={() => actions.decide(item, "Rejected")}
          >
            {pending ? "Reject" : "Cancel"}
          </button>
        )}
        {table && <ArchiveButton item={item} actions={actions} />}
      </div>
    </fieldset>
  );
}

function AppointmentCard({ item, actions }: { item: Appointment; actions: RowActions }) {
  return (
    <article
      className="rounded-lg border p-3.5 transition-shadow hover:shadow-md bg-white flex flex-col justify-between"
      style={{ borderColor: T.border }}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <Patient item={item} actions={actions} />
          <StatusBadge status={item.archived ? "Archived" : item.status} />
        </div>
        <p className="text-[13px] leading-relaxed wrap-break-word mb-2 font-medium" style={{ color: T.body }}>
          {item.concern}
        </p>
        <div className="flex items-center justify-between gap-1 text-xs mb-3" style={{ color: T.secondary }}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Phone className="h-3 w-3 shrink-0" />
              <PhoneLink item={item} />
            </div>
            <ScheduleSummary item={item} />
          </div>
          <ArchiveButton item={item} actions={actions} />
        </div>
      </div>
      <div className="pt-2 border-t border-slate-100">
        <Actions item={item} actions={actions} />
      </div>
    </article>
  );
}

const columns = [...slots, { id: null, label: "Needs review", time: "" }];
const slotLabel = (slot: (typeof columns)[number]) =>
  slot.time ? slot.label + " (" + slot.time.replaceAll(":00", "").replace("–", "-") + ")" : slot.label;

function AppointmentColumns({ rows, actions }: { rows: Appointment[]; actions: RowActions }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pb-6">
      {columns.map((slot, i) => {
        const appointments = rows.filter((item) => item.timeSlot === slot.id);
        if (!slot.id && !appointments.length) return null;
        const Icon = icons[i];
        return (
          <section
            key={slot.label}
            className="rounded-lg border flex flex-col min-w-0 min-h-0 bg-slate-50/60"
            style={{ borderColor: T.border }}
          >
            <h3
              className="flex items-center justify-between gap-1 rounded-t-lg border-b bg-white px-4 py-2.5"
              style={{ borderColor: T.border }}
            >
              <span
                className="flex items-center gap-2 text-[13px] font-semibold"
                style={{ color: T.heading }}
              >
                <Icon className="shrink-0" size={16} color={T.accent} />
                {slotLabel(slot)}
              </span>
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full px-2 text-[11px] font-bold"
                style={{ backgroundColor: T.accentLight, color: T.accent }}
              >
                {appointments.length}
              </span>
            </h3>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 md:min-h-55">
              {appointments.length ? (
                appointments.map((item) => <AppointmentCard key={item.id} item={item} actions={actions} />)
              ) : (
                <div className="flex flex-col items-center px-2 py-2 text-center md:py-10">
                  <Icon className="mb-2 hidden opacity-30 md:block" size={32} color={T.secondary} />
                  <p className="text-[13px] font-medium text-slate-500">
                    No {slotLabel(slot).toLowerCase()} appointments
                  </p>{" "}
                  <p className="hidden md:block text-[11px] text-slate-400 mt-0.5">
                    Requests matching current filter will appear here
                  </p>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function AppointmentTable({ rows, actions }: { rows: Appointment[]; actions: RowActions }) {
  return (
    <div
      className="overflow-x-auto rounded-lg border border-slate-200 bg-white pb-2 shadow-xs"
      role="region"
      aria-label="Appointment list"
      tabIndex={0}
    >
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            {["Patient", "Phone", "Concern", "Slot", "Status", "Actions"].map((label) => (
              <th key={label} scope="col" className="px-4 py-3 last:text-right">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((item) => {
            const i = columns.findIndex((slot) => slot.id === item.timeSlot);
            const Icon = icons[i];
            return (
              <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                <td className="max-w-56 px-4 py-3">
                  <Patient item={item} actions={actions} table />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                  <PhoneLink item={item} />
                </td>
                <td className="max-w-64 px-4 py-3 text-slate-700">{item.concern}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                    <Icon
                      size={14}
                      className={
                        ["text-amber-500", "text-orange-500", "text-indigo-500", "text-slate-500"][i]
                      }
                    />
                    {slotLabel(columns[i])}
                  </span>
                  <ScheduleSummary item={item} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={item.archived ? "Archived" : item.status} />
                </td>
                <td className="px-4 py-3">
                  <Actions item={item} actions={actions} table />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Board({ user, titles }: { user: FirebaseUser; titles: string[] }) {
  const [statusFilter, setFilter] = useState<Filter>("All");
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selected, setSelected] = useState<{
    item: Appointment | "new";
    archive?: boolean;
    blocked?: boolean;
  } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<Load>("loading");
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof appointmentCounts>> | null>(null);
  const [items, setItems] = useState<Appointment[]>([]);
  const [history, setHistory] = useState<PageCursor[]>([]);
  const [next, setNext] = useState<PageCursor>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<Appointment[] | null>(null);
  const [searching, setSearching] = useState(false);
  const search = useRef<AbortController | null>(null);
  const sound = useRef(true);
  const recount = useRef(() => {});
  const cursor = history.at(-1) ?? null;
  const visible =
    results ??
    items.filter((a) =>
      [a.patientName, a.phone, a.concern].some((s) =>
        s.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      ),
    );
  const sidebar = useRef<HTMLDivElement>(null);

  const resetSearch = useCallback(() => {
    search.current?.abort();
    setResults(null);
    setSearching(false);
  }, []);
  function changeFilter(filter: Filter) {
    resetSearch();
    setFilter(filter);
    setHistory([]);
    setState("loading");
    setRefresh((v) => v + 1);
  }
  const retry = useCallback(() => {
    resetSearch();
    setState("loading");
    setRefresh((v) => v + 1);
  }, [resetSearch]);
  const logout = async () => {
    try {
      await signOut(adminClient().auth);
    } catch {
      setToastMessage("Sign out failed. Retry before leaving this device.");
    }
  };
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);
  useEffect(() => {
    if (!sidebarOpen) return;
    const opener = document.activeElement as HTMLElement;
    sidebar.current?.querySelector("button")?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
      if (e.key !== "Tab") return;
      const buttons = Array.from(
        sidebar.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]") ?? [],
      );
      const first = buttons.at(0);
      const last = buttons.at(-1);
      if (first && last && document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    const resize = () => {
      if (window.innerWidth >= 1024) setSidebarOpen(false);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("resize", resize);
      opener?.focus();
    };
  }, [sidebarOpen]);
  useEffect(() => {
    let active = true;
    let counter = 0;
    let timer = 0;
    const counts = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fetchCounts, 250);
    };
    recount.current = counts;
    const fetchCounts = () => {
      const version = ++counter;
      appointmentCounts()
        .then((data) => {
          if (active && version === counter && navigator.onLine) setSummary(data);
        })
        .catch(() => {
          if (active && version === counter) setSummary(null);
        });
    };
    const offline = () => {
      resetSearch();
      setSummary(null);
      setItems([]);
      setState("offline");
    };
    const stop = watchPage(
      statusFilter,
      cursor,
      (rows, more) => {
        if (!active) return;
        setItems(rows);
        setNext(more);
        setState("live");
        counts();
      },
      (failure) => {
        if (!active) return;
        setItems([]);
        setSummary(null);
        if (failure === "denied") setSelected(null);
        resetSearch();
        setState(failure);
      },
    );
    const stale = window.setTimeout(() => {
      setState((value) => (value === "loading" ? "failed" : value));
    }, 15000);
    window.addEventListener("offline", offline);
    window.addEventListener("online", retry);
    window.addEventListener("focus", counts);
    return () => {
      active = false;
      stop();
      window.clearTimeout(stale);
      window.clearTimeout(timer);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", retry);
      window.removeEventListener("focus", counts);
    };
  }, [statusFilter, cursor, refresh, retry, resetSearch]);
  useEffect(() => {
    let last = "";
    let started = 0;
    const stopChanges = watchChanges(() => recount.current());
    const stop = watchIncoming((id, created, manual) => {
      if (started && shouldNotify(id !== last, created, started, manual)) {
        if (sound.current) void playNotificationChime();
        setToastMessage("New appointment request received");
      }
      if (id !== last) recount.current();
      started = Math.max(started, created, 1);
      last = id;
    });
    const prime = () => {
      if (sound.current) primeAudioPipeline();
    };
    window.addEventListener("pointerdown", prime, { once: true });
    window.addEventListener("keydown", prime, { once: true });
    return () => {
      stop();
      stopChanges();
      search.current?.abort();
      window.removeEventListener("pointerdown", prime);
      window.removeEventListener("keydown", prime);
    };
  }, []);

  function saved() {
    setToastMessage("Appointment saved");
    resetSearch();
    recount.current();
  }
  const quick = useAppointmentAction(saved);
  const actions: RowActions = {
    busy: quick.busy,
    review(item, archive) {
      quick.setError("");
      setSelected({ item, archive });
    },
    async decide(item, action) {
      const result = await quick.run(item, action);
      if (result?.confirmed) setSelected({ item: result.confirmed, blocked: result.blocked });
    },
  };

  async function find() {
    resetSearch();
    const request = new AbortController();
    search.current = request;
    setSearching(true);
    try {
      const matches = await searchDirectory(searchQuery, statusFilter, request.signal);
      if (!request.signal.aborted) setResults(matches);
    } catch {
      if (!request.signal.aborted) setToastMessage("Search failed. Please retry.");
    } finally {
      if (!request.signal.aborted) setSearching(false);
    }
  }

  return (
    <div
      className="flex h-dvh overflow-hidden"
      style={{
        backgroundColor: T.bg,
        color: T.body,
        fontFamily: 'var(--font-jost), "Inter", system-ui, -apple-system, sans-serif',
        lineHeight: "1.5",
        fontSize: "14px",
      }}
    >
      {toastMessage && (
        <div
          role="status"
          className="fixed top-4 right-4 z-50 flex max-w-[90vw] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Bell size={16} className="shrink-0 text-teal-400" />
          {toastMessage}
          <button aria-label="Dismiss notification" onClick={() => setToastMessage("")}>
            <X size={18} />
          </button>
        </div>
      )}
      {selected && (
        <AppointmentDialog
          selected={selected.item}
          confirmArchive={selected.archive}
          initialBlocked={selected.blocked}
          titles={titles}
          close={() => setSelected(null)}
          saved={saved}
        />
      )}
      <div ref={sidebar} className="contents">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeView={viewMode}
          filter={statusFilter}
          onFilter={changeFilter}
          onSelectView={setViewMode}
          onLogout={logout}
        />
      </div>
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden" inert={sidebarOpen}>
        <TopBar
          onMenuClick={() => setSidebarOpen(true)}
          onOpenAddModal={() => {
            if (quick.busy) return;
            if (state === "live") setSelected({ item: "new" });
            else setToastMessage("Connect to the appointment list first.");
          }}
          onRefresh={retry}
          onLogout={logout}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            sound.current = !soundEnabled;
            setSoundEnabled(!soundEnabled);
            if (!soundEnabled) primeAudioPipeline();
            setToastMessage(soundEnabled ? "Sound muted" : "Sound enabled");
          }}
          refreshing={state === "loading"}
          live={state === "live" && !results}
          userEmail={user.email}
        />
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 lg:px-6">
            {summary ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <SummaryCard
                  label="Total Requests"
                  value={summary.total}
                  icon={ClipboardList}
                  isActive={statusFilter === "All"}
                  onClick={() => changeFilter("All")}
                />
                <SummaryCard
                  label="Pending"
                  value={summary.pending}
                  icon={Clock}
                  accentColor="#D97706"
                  isActive={statusFilter === "Pending"}
                  onClick={() => changeFilter("Pending")}
                />
                <SummaryCard
                  label="Accepted"
                  value={summary.accepted}
                  icon={CheckCircle2}
                  accentColor="#059669"
                  isActive={statusFilter === "Accepted"}
                  onClick={() => changeFilter("Accepted")}
                />
                <SummaryCard
                  label="Rejected"
                  value={summary.rejected}
                  icon={XCircle}
                  accentColor="#DC2626"
                  isActive={statusFilter === "Rejected"}
                  onClick={() => changeFilter("Rejected")}
                />
              </div>
            ) : (
              <p role="status">
                {state === "loading" ? "Loading totals…" : "Totals unavailable. Refresh to retry."}
              </p>
            )}
            <div className="rounded-lg border px-4 py-3 bg-white" style={{ borderColor: T.border }}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-[15px] font-semibold" style={{ color: T.heading }}>
                    {statusFilter === "Archived"
                      ? "Archived appointments"
                      : statusFilter === "Directory"
                        ? "Directory"
                        : "Appointments"}
                  </h2>

                  <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                    <button
                      aria-pressed={viewMode === "kanban"}
                      onClick={() => setViewMode("kanban")}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition-colors",
                        viewMode === "kanban"
                          ? "bg-white text-slate-800 shadow-xs"
                          : "text-slate-500 hover:text-slate-800",
                      )}
                    >
                      <Columns3 className="h-3.5 w-3.5" />
                      Columns
                    </button>
                    <button
                      aria-pressed={viewMode === "table"}
                      onClick={() => setViewMode("table")}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition-colors",
                        viewMode === "table"
                          ? "bg-white text-slate-800 shadow-xs"
                          : "text-slate-500 hover:text-slate-800",
                      )}
                    >
                      <ListFilter className="h-3.5 w-3.5" />
                      Table
                    </button>
                  </div>
                </div>
                <div className="flex w-full flex-col sm:flex-row sm:w-auto sm:items-center gap-2.5">
                  <div className="relative">
                    <Search
                      className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none"
                      style={{ color: T.secondary }}
                    />
                    <input
                      type="search"
                      aria-label="Filter page by patient, phone or concern"
                      value={searchQuery}
                      onChange={(e) => {
                        resetSearch();
                        setSearchQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && searchQuery.trim() && !searching && state === "live")
                          void find();
                      }}
                      placeholder="Search name, phone, concern..."
                      className="w-full sm:w-55 rounded-md border py-1.5 pl-8 pr-3 text-[13px] outline-none transition-colors"
                      style={{
                        borderColor: T.border,
                        color: T.heading,
                        backgroundColor: T.bg,
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
                      onBlur={(e) => (e.currentTarget.style.borderColor = T.border)}
                    />
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {filters.map((s) => {
                      const active = statusFilter === s;
                      return (
                        <button
                          key={s}
                          aria-pressed={active}
                          onClick={() => changeFilter(s)}
                          className={cn(
                            "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                            "border",
                          )}
                          style={{
                            backgroundColor: active ? T.accent : "transparent",
                            color: active ? T.white : T.secondary,
                            borderColor: active ? T.accent : T.border,
                          }}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              {searchQuery.trim() && (
                <button
                  className="mt-2 rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800"
                  disabled={searching || state !== "live"}
                  onClick={find}
                >
                  {searching ? "Searching…" : "Search all pages"}
                </button>
              )}
              <p
                className={
                  state === "live" && !results && statusFilter !== "Directory" ? "sr-only" : "mt-2 text-sm"
                }
                role="status"
              >
                {state === "live"
                  ? results
                    ? "Showing matches from all pages. Search again for updates."
                    : "Live · Page " +
                      (history.length + 1) +
                      (statusFilter === "Directory" ? " · Includes undated and archived requests." : "")
                  : {
                      loading: "Loading appointments…",
                      offline: "Offline. Reconnect to resume.",
                      denied: "Access denied. Check your authorised account.",
                      failed: "Unable to load appointments. Retry or check configuration.",
                    }[state]}
              </p>
            </div>
            {quick.busy && <p role="status">Checking appointment…</p>}
            {quick.error && (
              <p role="alert" className="flex items-center justify-between gap-2 text-red-800">
                {quick.error}
                <button
                  className={control}
                  onClick={() => {
                    quick.setError("");
                    retry();
                  }}
                >
                  Refresh list
                </button>
              </p>
            )}
            {state !== "live" ? (
              state !== "loading" && (
                <button className={control} onClick={retry}>
                  Retry
                </button>
              )
            ) : (
              <>
                {!visible.length && (searchQuery || viewMode === "table") ? (
                  <p>
                    {searchQuery ? "No matches in this selection." : "No appointments in this selection."}
                  </p>
                ) : viewMode === "kanban" ? (
                  <AppointmentColumns rows={visible} actions={actions} />
                ) : (
                  <AppointmentTable rows={visible} actions={actions} />
                )}
                {!results && (history.length > 0 || next) && (
                  <nav aria-label="Appointment pages" className="flex items-center justify-between gap-3">
                    <button
                      className={control}
                      disabled={!history.length}
                      onClick={() => {
                        setHistory(history.slice(0, -1));
                        retry();
                      }}
                    >
                      Previous
                    </button>
                    <span>Page {history.length + 1}</span>
                    <button
                      className={control}
                      disabled={!next}
                      onClick={() => {
                        setHistory([...history, next]);
                        retry();
                      }}
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AdminDashboard({ titles }: { titles: string[] }) {
  const [user, setUser] = useState<FirebaseUser | null | undefined>(undefined);
  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    return onAuthStateChanged(adminClient().auth, setUser, () => setUser(null));
  }, []);
  return (
    <div data-admin-shell>
      {!isFirebaseConfigured() ? (
        <p role="alert">The doctor portal is not configured.</p>
      ) : user === undefined ? (
        <div
          role="status"
          className="flex min-h-screen flex-col items-center justify-center gap-3"
          style={{ backgroundColor: T.bg }}
        >
          <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Loading Doctor Portal...
          </p>
        </div>
      ) : user ? (
        <Board key={user.uid} user={user} titles={titles} />
      ) : (
        <DoctorLoginView />
      )}
    </div>
  );
}
