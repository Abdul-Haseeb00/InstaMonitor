import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import apiClient from "../api/client.js";
import {
  ArrowLeft,
  ExternalLink,
  Users,
  Clock,
  AlertCircle,
  CheckCircle2,
  PauseCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  FileText,
  Building2,
  BadgeCheck,
  Clapperboard,
  Info,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Custom tooltip component
function ChartTooltip({ active, payload, metricName }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white border border-gray-200 p-2 rounded shadow">
        <p className="text-xs font-medium">
          {new Date(data.timestamp).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        <p className="text-sm font-semibold">
          {metricName}: {data.value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
}

export default function ProfileDetailPage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30"); // days: 7,30,90,180,365,all

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, historyRes, changesRes] = await Promise.all([
          apiClient.get(`/profiles/${id}`),
          apiClient.get(`/profiles/${id}/history`),
          apiClient.get(`/profiles/${id}/changes`),
        ]);
        setProfile(profileRes.data.data);
        setHistory(historyRes.data.data.history || []);
        setChanges(changesRes.data.data || []);
      } catch (error) {
        console.error("Failed to fetch profile detail", error);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  // Safe getters for both camelCase and snake_case
  const get = (obj, camel, snake, fallback = 0) => {
    return obj?.[camel] ?? obj?.[snake] ?? fallback;
  };

  const filteredHistory = useMemo(() => {
    let filtered = history;
    if (range !== "all") {
      const now = new Date();
      const cutoff = new Date(
        now.getTime() - parseInt(range) * 24 * 60 * 60 * 1000,
      );
      filtered = history.filter(
        (item) => new Date(item.date || item.scraped_at) >= cutoff,
      );
    }
    // Sort ascending by date/timestamp
    return filtered.sort(
      (a, b) =>
        new Date(a.date || a.scraped_at) - new Date(b.date || b.scraped_at),
    );
  }, [history, range]);

  // Prepare chart data with timestamp and formatted label
  const followersChartData = filteredHistory.map((h) => ({
    timestamp: new Date(h.date || h.scraped_at).getTime(),
    date: new Date(h.date || h.scraped_at).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    value: Number(h.followers ?? h.followers_count ?? 0),
  }));

  const postsChartData = filteredHistory.map((h) => ({
    timestamp: new Date(h.date || h.scraped_at).getTime(),
    date: new Date(h.date || h.scraped_at).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    value: Number(h.posts ?? h.posts_count ?? 0),
  }));

  const currentMetrics = profile
    ? {
        followers: get(profile, "followersCount", "followers_count"),
        following: get(profile, "followingCount", "following_count"),
        posts: get(profile, "postsCount", "posts_count"),
        totalMedia: get(profile, "totalMediaCount", "total_media_count"),
      }
    : null;

  const firstMetrics = filteredHistory.length > 0 ? filteredHistory[0] : null;

  const growthSummary = useMemo(() => {
    if (!currentMetrics || !firstMetrics) return null;
    const prevFollowers = get(firstMetrics, "followers", "followers_count");
    const prevPosts = get(firstMetrics, "posts", "posts_count");
    const prevFollowing = get(firstMetrics, "following", "following_count");
    const calcRate = (prev, curr) =>
      prev === 0 ? (curr > 0 ? 100 : 0) : ((curr - prev) / prev) * 100;
    return {
      followersGrowth: currentMetrics.followers - prevFollowers,
      followersRate: calcRate(prevFollowers, currentMetrics.followers),
      postsGrowth: currentMetrics.posts - prevPosts,
      postsRate: calcRate(prevPosts, currentMetrics.posts),
      followingGrowth: currentMetrics.following - prevFollowing,
      followingRate: calcRate(prevFollowing, currentMetrics.following),
    };
  }, [currentMetrics, firstMetrics]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-10 h-10">
            <div className="absolute inset-0 border-[3px] border-gray-100 rounded-full" />
            <div className="absolute inset-0 border-[3px] border-[#006b2c] border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-sm text-gray-500 font-semibold">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center border border-gray-100">
            <FileText className="w-7 h-7 text-gray-300" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-base font-semibold text-gray-900">
              Profile not found
            </p>
            <p className="text-sm text-gray-400 mt-1">
              The profile you are looking for does not exist or has been
              removed.
            </p>
          </div>
          <Link
            to="/profiles"
            className="mt-2 flex items-center gap-2 px-5 py-2.5 bg-[#006b2c] text-white text-sm font-semibold rounded-xl hover:bg-[#005a25] active:scale-95 transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Profiles
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = {
    active: {
      label: "Active",
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      dot: "bg-emerald-500",
      icon: CheckCircle2,
    },
    paused: {
      label: "Paused",
      bg: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      dot: "bg-amber-500",
      icon: PauseCircle,
    },
    error: {
      label: "Error",
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      dot: "bg-rose-500",
      icon: XCircle,
    },
  };
  const status = statusConfig[profile.status] || statusConfig.error;
  const StatusIcon = status.icon;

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

  const renderChange = (value) => {
    const num = Number(value) || 0;
    if (num > 0)
      return (
        <span className="text-emerald-600 flex items-center">
          <TrendingUp className="w-4 h-4 mr-1" />+{num}
        </span>
      );
    if (num < 0)
      return (
        <span className="text-rose-600 flex items-center">
          <TrendingDown className="w-4 h-4 mr-1" />
          {num}
        </span>
      );
    return (
      <span className="text-gray-500 flex items-center">
        <Minus className="w-4 h-4 mr-1" />0
      </span>
    );
  };

  const metricCards = [
    {
      label: "Followers",
      current: currentMetrics.followers,
      change: get(profile, "followersChange", "followers_change"),
      icon: Users,
      iconBg: "bg-[#006b2c]/10",
      iconColor: "text-[#006b2c]",
    },
    {
      label: "Following",
      current: currentMetrics.following,
      change: get(profile, "followingChange", "following_change"),
      icon: Users,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      label: "Posts",
      current: currentMetrics.posts,
      change: get(profile, "postsChange", "posts_change"),
      icon: FileText,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
    },
    {
      label: "Total Media",
      current: currentMetrics.totalMedia,
      change: get(profile, "totalMediaChange", "total_media_change"),
      icon: Clapperboard,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Link
            to="/profiles"
            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-300 transition-all shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <img
            src={get(
              profile,
              "profilePicUrl",
              "profile_pic_url",
              `https://ui-avatars.com/api/?name=${profile.username}&background=random`,
            )}
            alt={profile.username}
            className="w-14 h-14 rounded-full border-2 border-gray-200"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
                @{profile.username}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${status.bg} ${status.text} ${status.border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                <StatusIcon className="w-3.5 h-3.5" />
                {status.label}
              </span>
              {get(
                profile,
                "isProfessionalAccount",
                "is_professional_account",
              ) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                  <BadgeCheck className="w-3.5 h-3.5" /> Professional
                </span>
              )}
            </div>
            {get(profile, "fullName", "full_name") && (
              <p className="text-sm text-gray-600 mt-1">
                {get(profile, "fullName", "full_name")}
              </p>
            )}
            {get(profile, "businessCategoryName", "business_category_name") && (
              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />{" "}
                {get(profile, "businessCategoryName", "business_category_name")}
              </p>
            )}
            <a
              href={get(profile, "profileUrl", "profile_url", "#")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-[#006b2c] hover:text-[#005a25] hover:underline transition-colors mt-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open on Instagram
            </a>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Last checked</p>
          <p className="text-sm font-medium text-gray-700">
            {formatDate(get(profile, "lastScrapedAt", "last_scraped_at"))}
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {profile.lastError && (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-5 flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-rose-800">
              Last check failed
            </p>
            <p className="text-sm text-rose-600">{profile.lastError}</p>
            <p className="text-xs text-rose-400 mt-1">
              Previous data is still displayed.
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map(
          ({ label, current, change, icon: Icon, iconBg, iconColor }) => (
            <div
              key={label}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-xl ${iconBg} ${iconColor}`}>
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </div>
              </div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                {label}
              </p>
              <p className="text-2xl font-semibold text-gray-900">
                {Number(current).toLocaleString()}
              </p>
              <div className="mt-1 text-sm font-medium">
                {renderChange(change)}
              </div>
            </div>
          ),
        )}
      </div>

      {/* Charts Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-[#006b2c]" strokeWidth={2} />
            <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight">
              Historical Trends
            </h2>
          </div>
          <div className="flex gap-2">
            {["7", "30", "90", "180", "365", "all"].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${range === r ? "bg-[#006b2c] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                {r === "all" ? "All" : `${r}D`}
              </button>
            ))}
          </div>
        </div>
        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Followers Chart */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-4">
              Followers Growth
            </h3>
            {followersChartData.length >= 2 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={followersChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis
                    domain={[
                      (dataMin) => Math.floor(dataMin * 0.95),
                      (dataMax) => Math.ceil(dataMax * 1.05),
                    ]}
                    tickFormatter={(value) => value.toLocaleString()}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip metricName="Followers" />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#006b2c"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChartMessage text="Not enough historical data yet." />
            )}
          </div>

          {/* Posts Chart */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-4">
              Posts Growth
            </h3>
            {postsChartData.length >= 2 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={postsChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis
                    domain={[
                      (dataMin) => Math.floor(dataMin * 0.95),
                      (dataMax) => Math.ceil(dataMax * 1.05),
                    ]}
                    tickFormatter={(value) => value.toLocaleString()}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip metricName="Posts" />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChartMessage text="Not enough historical data yet." />
            )}
          </div>
        </div>
      </div>

      {/* Growth Summary */}
      {growthSummary && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Growth Summary
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">Followers</p>
              <p className="text-xl font-semibold">
                {currentMetrics.followers.toLocaleString()}
              </p>
              <p className="text-sm">
                {renderChange(growthSummary.followersGrowth)} (
                {growthSummary.followersRate.toFixed(1)}%)
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">Posts</p>
              <p className="text-xl font-semibold">
                {currentMetrics.posts.toLocaleString()}
              </p>
              <p className="text-sm">
                {renderChange(growthSummary.postsGrowth)} (
                {growthSummary.postsRate.toFixed(1)}%)
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">Following</p>
              <p className="text-xl font-semibold">
                {currentMetrics.following.toLocaleString()}
              </p>
              <p className="text-sm">
                {renderChange(growthSummary.followingGrowth)} (
                {growthSummary.followingRate.toFixed(1)}%)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Activity Timeline (table) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-[#006b2c]" strokeWidth={2} />
          <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight">
            Activity / Changes
          </h2>
        </div>
        <div className="overflow-x-auto">
          {(() => {
            const relevantFields = [
              "followersCount",
              "followingCount",
              "postsCount",
              "igtvVideoCount",
              "totalMediaCount",
            ];
            const labelMap = {
              followersCount: "Followers",
              followingCount: "Following",
              postsCount: "Posts",
              igtvVideoCount: "IGTV Videos",
              totalMediaCount: "Total Media",
            };
            const metricChanges = changes.filter((c) =>
              relevantFields.includes(c.fieldName),
            );

            if (metricChanges.length === 0) {
              return (
                <p className="text-sm text-gray-400 text-center py-6">
                  No metric changes detected since the previous check.
                </p>
              );
            }

            return (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Metric
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Previous
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      New
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Change
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {metricChanges.slice(0, 20).map((change) => {
                    const label =
                      labelMap[change.fieldName] || change.fieldName;
                    const oldVal = Number(change.oldValue);
                    const newVal = Number(change.newValue);
                    const delta = newVal - oldVal;
                    const isPositive = delta > 0;
                    const isNegative = delta < 0;

                    return (
                      <tr
                        key={change.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                          {new Date(change.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {label}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-500">
                          {oldVal.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-900 font-medium">
                          {newVal.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              isPositive
                                ? "text-emerald-600"
                                : isNegative
                                  ? "text-rose-600"
                                  : "text-gray-400"
                            }`}
                          >
                            {isPositive ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : isNegative ? (
                              <TrendingDown className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                            {delta > 0 ? "+" : ""}
                            {delta.toLocaleString()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}
        </div>
      </div>
      {/* Profile Information */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Info className="w-5 h-5 text-[#006b2c]" /> Profile Information
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {profile.username && (
            <InfoRow label="Username" value={`@${profile.username}`} />
          )}
          {get(profile, "fullName", "full_name") && (
            <InfoRow
              label="Full Name"
              value={get(profile, "fullName", "full_name")}
            />
          )}
          {get(profile, "businessCategoryName", "business_category_name") && (
            <InfoRow
              label="Category"
              value={get(
                profile,
                "businessCategoryName",
                "business_category_name",
              )}
            />
          )}
          {get(profile, "isProfessionalAccount", "is_professional_account") && (
            <InfoRow label="Account Type" value="Professional" />
          )}
          {get(profile, "hasClips", "has_clips") && (
            <InfoRow label="Clips" value="Available" />
          )}
          {get(profile, "externalUrl", "external_url") && (
            <div>
              <dt className="text-sm font-medium text-gray-500">
                External Website
              </dt>
              <dd>
                <a
                  href={get(profile, "externalUrl", "external_url")}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#006b2c] hover:underline text-sm"
                >
                  {get(profile, "externalUrl", "external_url").replace(
                    /^https?:\/\//,
                    "",
                  )}
                </a>
              </dd>
            </div>
          )}
          {get(profile, "bio", "bio") && (
            <div className="col-span-1 sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500">Bio</dt>
              <dd className="text-sm text-gray-700 mt-1">
                {get(profile, "bio", "bio")}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}

function EmptyChartMessage({ text }) {
  return (
    <div className="flex items-center justify-center h-[250px] bg-gray-50 rounded-xl">
      <p className="text-sm text-gray-400 text-center">{text}</p>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <dt className="text-sm font-medium text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-700">{value}</dd>
    </div>
  );
}
