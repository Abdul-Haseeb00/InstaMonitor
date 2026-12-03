import { useState, useEffect, useRef, useCallback } from "react";
import apiClient from "../api/client.js";
import AddProfileForm from "../components/AddProfileForm.jsx";
import ProfileTable from "../components/ProfileTable.jsx";
import {
  Users,
  RefreshCw,
  AlertCircle,
  Plus,
  LayoutDashboard,
  Activity,
  Loader2,
  CheckCircle2,
  X,
  Clock,
  Zap,
  AlertTriangle,
} from "lucide-react";

// ── Safe Number Formatter ───────────────────────────────
const formatNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
};

// ── Request Status Messages ─────────────────────────────
const REQUEST_MESSAGES = {
  loading_dashboard: {
    title: "Loading dashboard",
    subtitle: "Fetching your monitored profiles...",
  },
  adding_profile: {
    title: "Adding Instagram profile",
    subtitle: "Fetching profile information from Instagram...",
  },
  refreshing_profile: {
    title: "Refreshing Instagram profile",
    subtitle: "Fetching the latest profile data...",
  },
  refreshing_dashboard: {
    title: "Refreshing profiles",
    subtitle: "Checking your monitored profiles...",
  },
};

const getContextualMessage = (elapsed) => {
  if (elapsed <= 5) return null;
  if (elapsed <= 15) return `Request running for ${elapsed}s`;
  if (elapsed <= 30)
    return `This is taking a little longer than usual... (${elapsed}s)`;
  return `The request is still processing. You can keep this page open while we wait... (${elapsed}s)`;
};

// ── Request Status Card Component ───────────────────────
const RequestStatusCard = ({ state, onDismiss, onRetry }) => {
  if (!state.loading && !state.error && !state.success) return null;

  const elapsed = state.elapsedSeconds || 0;

  // Success state
  if (state.success) {
    return (
      <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-5 flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {state.successMessage}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            Completed in {elapsed}s
          </p>
        </div>
        <button
          onClick={onDismiss}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Error state
  if (state.error) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 shadow-sm p-5 flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            Something went wrong
          </p>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
            {state.error}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Request failed after {elapsed}s
          </p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg hover:bg-rose-100 active:scale-95 transition-all border border-rose-200"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try Again
            </button>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Loading state
  const msg =
    REQUEST_MESSAGES[state.type] || REQUEST_MESSAGES.loading_dashboard;
  const contextual = getContextualMessage(elapsed);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex items-start gap-4">
      <div className="w-10 h-10 rounded-xl bg-[#006b2c]/10 flex items-center justify-center shrink-0">
        <Loader2 className="w-5 h-5 text-[#006b2c] animate-spin" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{msg.title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{msg.subtitle}</p>
        {contextual && (
          <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {contextual}
          </p>
        )}
      </div>
      <div className="shrink-0">
        <span className="text-xs font-semibold text-[#006b2c] bg-[#006b2c]/5 px-2.5 py-1 rounded-lg">
          {elapsed}s
        </span>
      </div>
    </div>
  );
};

// ── Main Dashboard Page ─────────────────────────────────
export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalProfiles: 0,
    totalFollowers: 0,
    profilesInError: 0,
  });
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Request tracking state
  const [requestState, setRequestState] = useState({
    loading: false,
    type: null,
    startedAt: null,
    elapsedSeconds: 0,
    error: null,
    success: false,
    successMessage: "",
  });

  const timerRef = useRef(null);
  const successTimerRef = useRef(null);

  // ── Timer Management ────────────────────────────────
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setRequestState((prev) => {
        if (!prev.startedAt || !prev.loading) return prev;
        const elapsed = Math.floor((Date.now() - prev.startedAt) / 1000);
        return { ...prev, elapsedSeconds: elapsed };
      });
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearSuccess = useCallback(() => {
    setRequestState((prev) => ({
      ...prev,
      success: false,
      successMessage: "",
    }));
  }, []);

  const startRequest = useCallback(
    (type) => {
      stopTimer();
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      setRequestState({
        loading: true,
        type,
        startedAt: Date.now(),
        elapsedSeconds: 0,
        error: null,
        success: false,
        successMessage: "",
      });
      startTimer();
    },
    [startTimer, stopTimer],
  );

  const endRequest = useCallback(
    (successMessage = "") => {
      stopTimer();
      setRequestState((prev) => ({
        ...prev,
        loading: false,
        success: true,
        successMessage,
        error: null,
      }));
      // Auto-dismiss success after 3 seconds
      successTimerRef.current = setTimeout(() => {
        clearSuccess();
      }, 3000);
    },
    [stopTimer, clearSuccess],
  );

  const failRequest = useCallback(
    (errorMessage) => {
      stopTimer();
      setRequestState((prev) => ({
        ...prev,
        loading: false,
        success: false,
        error: errorMessage,
      }));
    },
    [stopTimer],
  );

  const dismissStatus = useCallback(() => {
    stopTimer();
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    setRequestState({
      loading: false,
      type: null,
      startedAt: null,
      elapsedSeconds: 0,
      error: null,
      success: false,
      successMessage: "",
    });
  }, [stopTimer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, [stopTimer]);

  // ── Data Fetching ─────────────────────────────────────
  const computeStats = useCallback((profilesData) => {
    const totalFollowers = profilesData.reduce(
      (sum, p) => sum + Number(p.followers_count ?? p.followersCount ?? 0),
      0,
    );
    const totalProfiles = profilesData.length;
    const profilesInError = profilesData.filter(
      (p) => p.status === "error",
    ).length;
    return { totalProfiles, totalFollowers, profilesInError };
  }, []);

  const fetchData = useCallback(
    async (requestType = "loading_dashboard") => {
      try {
        startRequest(requestType);
        const profilesRes = await apiClient.get("/profiles");
        const profilesData = profilesRes.data.data || [];
        setProfiles(profilesData);
        setStats(computeStats(profilesData));

        const successMsgs = {
          loading_dashboard: "Dashboard loaded successfully",
          refreshing_dashboard: "Dashboard refreshed",
          refreshing_profile: "Profile refreshed",
        };
        endRequest(successMsgs[requestType] || "Completed");
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
        failRequest(
          "We couldn't fetch your profile data. Please check your connection and try again.",
        );
      } finally {
        setLoading(false);
      }
    },
    [startRequest, endRequest, failRequest, computeStats],
  );

  useEffect(() => {
    fetchData("loading_dashboard");
  }, [fetchData]);

  // ── Handlers ────────────────────────────────────────
  const handleRefresh = useCallback(() => {
    if (requestState.loading) return;
    fetchData("refreshing_dashboard");
  }, [fetchData, requestState.loading]);

  const handleAddProfileLoading = useCallback(
    (isLoading) => {
      if (isLoading) {
        startRequest("adding_profile");
      }
    },
    [startRequest],
  );

  const handleAddProfileSuccess = useCallback(() => {
    endRequest("Profile added successfully");
    fetchData("refreshing_dashboard");
  }, [endRequest, fetchData]);

  const handleAddProfileError = useCallback(
    (err) => {
      failRequest(
        err?.response?.data?.message ||
          "We couldn't add this profile. The username may be invalid or Instagram may be temporarily unavailable.",
      );
    },
    [failRequest],
  );

  const handleTableAction = useCallback(
    (actionType) => {
      if (actionType === "refresh") {
        fetchData("refreshing_profile");
      } else {
        fetchData("refreshing_dashboard");
      }
    },
    [fetchData],
  );

  // ── Loading Screen (Initial) ────────────────────────
  if (loading) {
    return (
      <div className="space-y-8 max-w-6xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#006b2c] flex items-center justify-center shadow-sm">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
                Dashboard
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Overview of your monitored Instagram profiles
              </p>
            </div>
          </div>
        </div>

        <RequestStatusCard
          state={requestState}
          onDismiss={dismissStatus}
          onRetry={() => fetchData("loading_dashboard")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-gray-100 animate-pulse" />
                <div className="w-8 h-5 rounded-full bg-gray-100 animate-pulse" />
              </div>
              <div className="w-20 h-3 bg-gray-100 rounded animate-pulse mb-2" />
              <div className="w-16 h-8 bg-gray-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Profiles",
      value: stats.totalProfiles,
      icon: Users,
      iconBg: "bg-[#006b2c]/10",
      iconColor: "text-[#006b2c]",
      badgeBg: "bg-gray-900",
      textColor: "text-gray-900",
    },
    {
      label: "Total Followers",
      value: stats.totalFollowers,
      icon: Zap,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      badgeBg: "bg-emerald-500",
      textColor: "text-emerald-700",
    },
    {
      label: "Errors",
      value: stats.profilesInError,
      icon: AlertCircle,
      iconBg: "bg-rose-50",
      iconColor: "text-rose-600",
      badgeBg: "bg-rose-500",
      textColor: "text-rose-700",
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#006b2c] flex items-center justify-center shadow-sm">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
              Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Overview of your monitored Instagram profiles
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 bg-white rounded-xl border border-gray-200 shadow-sm">
          <Activity className="w-4 h-4 text-[#006b2c]" />
          <span className="text-xs font-semibold text-[#006b2c] uppercase tracking-wider">
            {profiles.filter((p) => p.status === "active").length} Active
          </span>
        </div>
      </div>

      {/* Request Status */}
      <RequestStatusCard
        state={requestState}
        onDismiss={dismissStatus}
        onRetry={() => fetchData("refreshing_dashboard")}
      />

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map(
          ({
            label,
            value,
            icon: Icon,
            iconBg,
            iconColor,
            badgeBg,
            textColor,
          }) => (
            <div
              key={label}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`p-2.5 rounded-xl ${iconBg} ${iconColor} group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </div>
                <span
                  className={`text-xs font-semibold px-2 py-1 rounded-full text-white shadow-sm ${badgeBg}`}
                >
                  {formatNumber(value)}
                </span>
              </div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                {label}
              </p>
              <p
                className={`text-2xl font-semibold ${textColor} tracking-tight`}
              >
                {formatNumber(value)}
              </p>
            </div>
          ),
        )}
      </div>

      {/* Add Profile Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Plus className="w-5 h-5 text-[#006b2c]" strokeWidth={2} />
            <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight">
              Add New Profile
            </h2>
          </div>
        </div>
        <div className="p-6">
          <AddProfileForm
            onSuccess={handleAddProfileSuccess}
            onError={handleAddProfileError}
            onLoadingChange={handleAddProfileLoading}
          />
        </div>
      </div>

      {/* Profiles Table Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#006b2c]" strokeWidth={2} />
            <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight">
              Monitored Profiles
            </h2>
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
              {profiles.length}
            </span>
          </div>
          <button
            onClick={handleRefresh}
            disabled={requestState.loading}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
              requestState.loading
                ? "text-gray-400 cursor-not-allowed"
                : "text-[#006b2c] hover:bg-[#006b2c]/5"
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${requestState.loading && requestState.type === "refreshing_dashboard" ? "animate-spin" : ""}`}
            />
            {requestState.loading &&
            requestState.type === "refreshing_dashboard"
              ? "Refreshing..."
              : "Refresh"}
          </button>
        </div>
        <div className="p-6">
          {profiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mb-4 border border-gray-100">
                <Users className="w-7 h-7 text-gray-300" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-semibold text-gray-900 mb-1">
                No profiles yet
              </p>
              <p className="text-xs text-gray-400 max-w-[220px] mb-5 leading-relaxed">
                Add your first Instagram profile above to start monitoring.
              </p>
            </div>
          ) : (
            <ProfileTable profiles={profiles} onAction={handleTableAction} />
          )}
        </div>
      </div>
    </div>
  );
}
