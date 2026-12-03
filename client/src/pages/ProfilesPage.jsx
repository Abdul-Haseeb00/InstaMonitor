import { useState, useEffect } from "react";
import apiClient from "../api/client.js";
import ProfileTable from "../components/ProfileTable.jsx";

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfiles = async () => {
    try {
      const res = await apiClient.get("/profiles");
      setProfiles(res.data.data);
    } catch (error) {
      console.error("Failed to fetch profiles", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  if (loading) return <div className="text-center py-10">Loading...</div>;

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Profiles</h1>
      <ProfileTable profiles={profiles} onAction={fetchProfiles} />
    </div>
  );
}
