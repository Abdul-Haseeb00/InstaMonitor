import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client.js";
import {
  ArrowUp,
  ArrowDown,
  Minus,
  Loader2,
  RefreshCw,
  Pause,
  Play,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  X,
  Clock,
  User,
  BarChart3,
  Check,
  XCircle,
} from "lucide-react";

// ── Safe Number Formatter ─────────────────────────────
const formatNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
};

// ── Status Config ───────────────────────────────────────
const STATUS_CONFIG = {
  active: {
    label: "Active",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  paused: {
    label: "Paused",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  error: {
    label: "Error",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
};

// ── Success Toast ─────────────────────────────────────
const SuccessToast = ({ message, visible, onDismiss }) => {
  if (!visible) return null;
  return (
    <div className="fixed top-6 right-6 z-[9999] animate-in fade-in slide-in-from-right-4 duration-200">
      <div className="bg-white rounded-xl border border-emerald-200 shadow-lg px-4 py-3 flex items-center gap-3 min-w-[280px]">
        <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
        <p className="text-sm font-semibold text-gray-900">{message}</p>
        <button
          onClick={onDismiss}
          className="ml-auto p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

// ── Confirmation Dialog ─────────────────────────────────
const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading,
  loadingLabel,
}) => {
  if (!isOpen) return null;

  const isDanger = variant === "danger";
  const confirmBg = isDanger
    ? "bg-rose-600 hover:bg-rose-700"
    : "bg-[#006b2c] hover:bg-[#005a25]";
  const confirmText = "text-white";
  const iconBg = isDanger ? "bg-rose-50" : "bg-amber-50";
  const iconColor = isDanger ? "text-rose-600" : "text-amber-600";
  const Icon = isDanger ? Trash2 : AlertTriangle;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
        onClick={!isLoading ? onClose : undefined}
      />
      <div className="relative w-full max-w-[400px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`h-1 w-full ${isDanger ? "bg-rose-500" : "bg-amber-500"}`}
        />
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}
            >
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                {title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 mt-6">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 border border-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${confirmText} ${confirmBg} active:scale-95 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-sm`}
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isLoading ? loadingLabel : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main ProfileTable ───────────────────────────────────
export default function ProfileTable({ profiles, onAction }) {
  // Per-row action states
  const [refreshingId, setRefreshingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState({
    open: false,
    type: null, // 'pause' | 'resume' | 'delete'
    profile: null,
  });

  // Success toast state
  const [successToast, setSuccessToast] = useState({
    visible: false,
    message: "",
  });

  // Timer state for refresh
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef(null);
  const toastTimerRef = useRef(null);

  // ── Timer helpers ───────────────────────────────────
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const startTime = Date.now();
    setElapsedSeconds(0);
    timerRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedSeconds(0);
  }, []);

  const showSuccess = useCallback((message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setSuccessToast({ visible: true, message });
    toastTimerRef.current = setTimeout(() => {
      setSuccessToast({ visible: false, message: "" });
    }, 3000);
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      stopTimer();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [stopTimer]);

  // ── Refresh ─────────────────────────────────────────
  const handleRefresh = async (id) => {
    if (refreshingId === id) return;
    setRefreshingId(id);
    startTimer();

    try {
      await apiClient.post(`/profiles/${id}/refresh`);
      stopTimer();
      showSuccess("Profile refreshed successfully");
      if (onAction) await onAction("refresh");
    } catch (error) {
      stopTimer();
      console.error("Refresh failed", error);
      showSuccess("Failed to refresh profile. Please try again.");
    } finally {
      setRefreshingId(null);
    }
  };

  // ── Pause / Resume ──────────────────────────────────
  const openStatusConfirm = (profile) => {
    const isActive = profile.status === "active";
    setConfirmModal({
      open: true,
      type: isActive ? "pause" : "resume",
      profile,
    });
  };

  const handleToggleStatus = async () => {
    const { profile } = confirmModal;
    if (!profile) return;

    const newStatus = profile.status === "active" ? "paused" : "active";
    setUpdatingStatusId(profile.id);
    setConfirmModal((prev) => ({ ...prev, open: false }));

    try {
      await apiClient.patch(`/profiles/${profile.id}/status`, {
        status: newStatus,
      });
      showSuccess(
        newStatus === "paused"
          ? "Profile paused successfully"
          : "Profile resumed successfully",
      );
      if (onAction) await onAction("status");
    } catch (error) {
      console.error("Status update failed", error);
      showSuccess("Failed to update profile status. Please try again.");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // ── Delete ──────────────────────────────────────────
  const openDeleteConfirm = (profile) => {
    setConfirmModal({
      open: true,
      type: "delete",
      profile,
    });
  };

  const handleDelete = async () => {
    const { profile } = confirmModal;
    if (!profile) return;

    setDeletingId(profile.id);
    setConfirmModal((prev) => ({ ...prev, open: false }));

    try {
      await apiClient.delete(`/profiles/${profile.id}`);
      showSuccess("Profile deleted successfully");
      if (onAction) await onAction("delete");
    } catch (error) {
      console.error("Delete failed", error);
      showSuccess("Failed to delete profile. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  // ── Render helpers ──────────────────────────────────
  const renderChange = (value) => {
    const num = Number(value) || 0;
    if (num > 0) {
      return (
        <span className="text-emerald-600 flex items-center gap-0.5 text-xs font-semibold">
          <ArrowUp className="w-3 h-3" />
          {formatNumber(num)}
        </span>
      );
    }
    if (num < 0) {
      return (
        <span className="text-rose-600 flex items-center gap-0.5 text-xs font-semibold">
          <ArrowDown className="w-3 h-3" />
          {formatNumber(Math.abs(num))}
        </span>
      );
    }
    return (
      <span className="text-gray-400 flex items-center gap-0.5 text-xs font-semibold">
        <Minus className="w-3 h-3" />0
      </span>
    );
  };

  const getRefreshLabel = () => {
    if (elapsedSeconds <= 5) return "Refreshing...";
    if (elapsedSeconds <= 10) return `Refreshing... ${elapsedSeconds}s`;
    return `Still fetching... ${elapsedSeconds}s`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // ── Confirmation modal content ──────────────────────
  const getConfirmContent = () => {
    const { type, profile } = confirmModal;
    if (!profile) return {};

    if (type === "pause") {
      return {
        title: "Pause Profile?",
        description: `Are you sure you want to pause monitoring for @${profile.username}? The profile will no longer be checked for updates.`,
        confirmLabel: "Pause",
        loadingLabel: "Pausing...",
        variant: "default",
      };
    }
    if (type === "resume") {
      return {
        title: "Resume Profile?",
        description: `Do you want to resume monitoring for @${profile.username}? The profile will start being checked for updates again.`,
        confirmLabel: "Resume",
        loadingLabel: "Resuming...",
        variant: "default",
      };
    }
    return {
      title: "Delete Profile?",
      description: `Are you sure you want to permanently delete @${profile.username}? This action cannot be undone and all monitoring data will be lost.`,
      confirmLabel: "Delete Profile",
      loadingLabel: "Deleting...",
      variant: "danger",
    };
  };

  const confirmContent = getConfirmContent();

  return (
    <>
      {/* Success Toast */}
      <SuccessToast
        message={successToast.message}
        visible={successToast.visible}
        onDismiss={() => setSuccessToast({ visible: false, message: "" })}
      />

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmModal.open}
        onClose={() =>
          setConfirmModal({ open: false, type: null, profile: null })
        }
        onConfirm={
          confirmModal.type === "delete" ? handleDelete : handleToggleStatus
        }
        title={confirmContent.title}
        description={confirmContent.description}
        confirmLabel={confirmContent.confirmLabel}
        loadingLabel={confirmContent.loadingLabel}
        variant={confirmContent.variant}
        isLoading={
          confirmModal.type === "delete" ? !!deletingId : !!updatingStatusId
        }
      />

      {/* Table */}
      <div className="overflow-x-auto -mx-6 px-6">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr className="border-b border-gray-200">
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-left whitespace-nowrap">
                Name
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-left whitespace-nowrap">
                Team
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-right whitespace-nowrap">
                Followers
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-right whitespace-nowrap">
                Posts
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-center whitespace-nowrap">
                External Link
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-left whitespace-nowrap">
                Changes
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-left whitespace-nowrap">
                Last Checked
              </th>
              <th className="px-5 py-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider text-center whitespace-nowrap">
                Status
              </th>
              <th className="px-5 py-4 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap w-40">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {profiles.map((profile) => {
              const followers = Number(
                profile.followersCount ?? profile.followers_count ?? 0,
              );
              const posts = Number(
                profile.postsCount ?? profile.posts_count ?? 0,
              );
              const following = Number(
                profile.followingCount ?? profile.following_count ?? 0,
              );
              const followersChange = Number(
                profile.followersChange ?? profile.followers_change ?? 0,
              );
              const postsChange = Number(
                profile.postsChange ?? profile.posts_change ?? 0,
              );
              const followingChange = Number(
                profile.followingChange ?? profile.following_change ?? 0,
              );
              const profilePic =
                profile.profilePicUrl || profile.profile_pic_url || null;
              const lastScraped =
                profile.lastScrapedAt ||
                profile.last_checked_at ||
                profile.lastCheckedAt ||
                null;
              const status =
                STATUS_CONFIG[profile.status] || STATUS_CONFIG.error;
              const name = profile.name || "Unnamed";
              const team = profile.team === "team2" ? "Team 2" : "Team 1";
              const hasExternalLink =
                profile.externalUrl && profile.externalUrl.trim() !== "";

              const isRefreshing = refreshingId === profile.id;
              const isUpdatingStatus = updatingStatusId === profile.id;
              const isDeleting = deletingId === profile.id;
              const anyActionRunning =
                isRefreshing || isUpdatingStatus || isDeleting;

              return (
                <tr
                  key={profile.id}
                  className="group hover:bg-[#006b2c]/[0.02] transition-colors duration-150"
                >
                  {/* Name */}
                  <td className="px-5 py-4">
                    <Link
                      to={`/profiles/${profile.id}`}
                      className="flex items-center gap-3 group/link"
                    >
                      <div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden shrink-0 border border-gray-100">
                        <img
                          src={
                            profilePic ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.username)}&background=e5e7eb&color=374151`
                          }
                          alt={name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.username)}&background=e5e7eb&color=374151`;
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 group-hover/link:text-[#006b2c] transition-colors truncate">
                          {name}
                        </p>
                        <p className="text-xs text-gray-400">
                          @{profile.username}
                        </p>
                      </div>
                    </Link>
                  </td>

                  {/* Team */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{team}</span>
                  </td>

                  {/* Followers */}
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatNumber(followers)}
                    </span>
                  </td>

                  {/* Posts */}
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatNumber(posts)}
                    </span>
                  </td>

                  {/* External Link */}
                  <td className="px-5 py-4 text-center whitespace-nowrap">
                    {hasExternalLink ? (
                      <a
                        href={profile.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        title="External link available"
                        aria-label="External link available"
                      >
                        <Check className="w-4 h-4" />
                      </a>
                    ) : (
                      <span
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-gray-400"
                        title="No external link"
                        aria-label="No external link"
                      >
                        <X className="w-4 h-4" />
                      </span>
                    )}
                  </td>

                  {/* Changes */}
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-3 h-3 text-gray-400" />
                        {renderChange(followersChange)}
                        <span className="text-[11px] text-gray-400">
                          followers
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-3 h-3 text-gray-400" />
                        {renderChange(postsChange)}
                        <span className="text-[11px] text-gray-400">posts</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-3 h-3 text-gray-400" />
                        {renderChange(followingChange)}
                        <span className="text-[11px] text-gray-400">
                          following
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Last Checked */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-sm text-gray-600">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {formatDate(lastScraped)}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${status.bg} ${status.text} ${status.border}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${status.dot}`}
                      />
                      {status.label}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Refresh */}
                      <button
                        onClick={() => handleRefresh(profile.id)}
                        disabled={anyActionRunning}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isRefreshing
                            ? "bg-[#006b2c]/5 text-[#006b2c]"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                        title="Refresh profile data"
                      >
                        {isRefreshing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        {isRefreshing ? getRefreshLabel() : "Refresh"}
                      </button>

                      {/* Pause / Resume */}
                      <button
                        onClick={() => openStatusConfirm(profile)}
                        disabled={anyActionRunning}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isUpdatingStatus
                            ? "bg-amber-50 text-amber-600"
                            : profile.status === "active"
                              ? "text-amber-600 hover:bg-amber-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                        title={
                          profile.status === "active"
                            ? "Pause monitoring"
                            : "Resume monitoring"
                        }
                      >
                        {isUpdatingStatus ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : profile.status === "active" ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        {isUpdatingStatus
                          ? profile.status === "active"
                            ? "Pausing..."
                            : "Resuming..."
                          : profile.status === "active"
                            ? "Pause"
                            : "Resume"}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => openDeleteConfirm(profile)}
                        disabled={anyActionRunning}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isDeleting
                            ? "bg-rose-50 text-rose-600"
                            : "text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                        title="Delete profile"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        {isDeleting ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
