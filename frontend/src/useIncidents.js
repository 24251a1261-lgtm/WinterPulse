import { API_BASE_URL } from "./config";

import { useCallback, useEffect, useState } from "react";

const API = API_BASE_URL;

export default function useIncidents() {
  const [incidents, setIncidents] = useState([]);
  const [incidentsLoading, setIncidentsLoading] = useState(true);
  const [incidentsError, setIncidentsError] = useState("");

  const refreshIncidents = useCallback(async () => {
    try {
      const response = await fetch(`${API}/incidents`);

      if (!response.ok) {
        throw new Error("Unable to retrieve incident records.");
      }

      const data = await response.json();

      setIncidents(
        Array.isArray(data.incidents) ? data.incidents : []
      );

      setIncidentsError("");
    } catch (error) {
      setIncidentsError(error.message || "Incident service unavailable.");
    } finally {
      setIncidentsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshIncidents();

    const interval = setInterval(refreshIncidents, 5000);

    return () => clearInterval(interval);
  }, [refreshIncidents]);

  return {
    incidents,
    incidentsLoading,
    incidentsError,
    refreshIncidents
  };
}
