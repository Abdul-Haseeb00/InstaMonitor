import { useState } from "react";
import apiClient from "../api/client.js";
import { Loader2 } from "lucide-react";

export default function AddProfileForm({
  onSuccess,
  onError,
  onLoadingChange,
}) {
  const [profileUrl, setProfileUrl] = useState("");
  const [name, setName] = useState("");
  const [team, setTeam] = useState("team1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    onLoadingChange?.(true);
    try {
      await apiClient.post("/profiles", { profileUrl, name, team });
      setProfileUrl("");
      setName("");
      setTeam("team1");
      onSuccess?.();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to add profile";
      setError(message);
      onError?.(err);
    } finally {
      setLoading(false);
      onLoadingChange?.(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="profile-name"
            className="block text-xs font-medium text-gray-500 mb-1"
          >
            Name *
          </label>
          <input
            id="profile-name"
            type="text"
            required
            placeholder="e.g., John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label
            htmlFor="profile-team"
            className="block text-xs font-medium text-gray-500 mb-1"
          >
            Team *
          </label>
          <select
            id="profile-team"
            required
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="team1">Team 1</option>
            <option value="team2">Team 2</option>
          </select>
        </div>
      </div>
      <div>
        <label
          htmlFor="profile-url"
          className="block text-xs font-medium text-gray-500 mb-1"
        >
          Instagram Profile URL *
        </label>
        <input
          id="profile-url"
          type="url"
          required
          placeholder="https://www.instagram.com/username/"
          value={profileUrl}
          onChange={(e) => setProfileUrl(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Adding Profile...
          </>
        ) : (
          "Add Profile"
        )}
      </button>
    </form>
  );
}
