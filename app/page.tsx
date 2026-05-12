"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import styles from "@/styles/Trains.module.css";

type SupabaseConfig = {
  url: string;
  anonKey: string;
  storageBucket?: string;
};

type RawDestination = {
  id: string;
  dest_name?: string | null;
  name?: string | null;
  km?: number | null;
  project_id?: string | null;
};

type Project = {
  id: string;
  name: string;
};

type RawTrip = {
  id: string;
  trip_date: string;
  dest_id: string;
  purpose?: string | null;
  tickets?: Array<{
    id?: string | null;
    direction?: string | null;
    original_name?: string | null;
    stored_name?: string | null;
  }> | null;
};

type TripTicket = {
  id: string;
  direction: "heen" | "terug";
  originalName: string;
  storedName: string;
};

type TripItem = {
  id: string;
  date: string;
  destId: string;
  purpose: string;
  destName: string;
  projectName: string;
  tickets: TripTicket[];
};

type DestinationItem = {
  id: string;
  name: string;
  projectId: string;
};

const QUARTERS = [
  { label: "Q1 — Jan / Feb / Mrt", months: [0, 1, 2] },
  { label: "Q2 — Apr / Mei / Jun", months: [3, 4, 5] },
  { label: "Q3 — Jul / Aug / Sep", months: [6, 7, 8] },
  { label: "Q4 — Okt / Nov / Dec", months: [9, 10, 11] }
];

const normalizeDestName = (dest: RawDestination) => {
  return (dest.dest_name ?? dest.name ?? "").toString();
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const formatDate = (iso?: string) => {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  if (!day || !month || !year) return iso;
  return `${day}-${month}-${year}`;
};

export default function TrainsPage() {
  const [tripDate, setTripDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tripDest, setTripDest] = useState("");
  const [tripPurpose, setTripPurpose] = useState("");
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [trainTrips, setTrainTrips] = useState<TripItem[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [openTripIds, setOpenTripIds] = useState<Set<string>>(new Set());
  const [supabaseClient, setSupabaseClient] = useState<SupabaseClient | null>(null);
  const [storageBaseUrl, setStorageBaseUrl] = useState("");
  const [storageBucket, setStorageBucket] = useState("uploads");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project.name])), [projects]);

  const sortedDestinations = useMemo(() => {
    return [...destinations].sort((a, b) => a.name.localeCompare(b.name));
  }, [destinations]);

  const yearTrips = useMemo(() => {
    return trainTrips
      .filter((trip) => new Date(trip.date).getFullYear() === selectedYear)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [selectedYear, trainTrips]);

  const totalTrips = yearTrips.length;

  const displayStorageUrl = useCallback(
    (name?: string) => {
      if (!name || !storageBaseUrl) return "#";
      return `${storageBaseUrl}/${encodeURIComponent(name)}`;
    },
    [storageBaseUrl]
  );

  useEffect(() => {
    let canceled = false;

    const loadSupabaseConfig = async (): Promise<SupabaseConfig> => {
      if (typeof window !== "undefined") {
        const globalConfig = (window as typeof window & { SUPABASE_CONFIG?: SupabaseConfig }).SUPABASE_CONFIG;
        if (globalConfig) {
          return globalConfig;
        }
      }
      const response = await fetch("/lib/supabase-config.json");
      if (!response.ok) {
        throw new Error("Kon Supabase-config niet ophalen");
      }
      return response.json();
    };

    const init = async () => {
      try {
        const config = await loadSupabaseConfig();
        const url = config.url?.trim();
        const anonKey = config.anonKey?.trim();
        const bucket = config.storageBucket?.trim() || "uploads";
        if (!url || !anonKey) {
          throw new Error("Supabase-config is incompleet");
        }
        if (canceled) return;
        setStorageBucket(bucket);
        setStorageBaseUrl(`${url.replace(/\/+$/, "")}/storage/v1/object/public/${encodeURIComponent(bucket)}`);
        const client = createClient(url, anonKey);
        setSupabaseClient(client);
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : "Onbekende fout";
        alert(`Kon Supabase-config niet laden: ${message}`);
      }
    };

    init();
    return () => {
      canceled = true;
    };
  }, []);

  const loadSupabaseTrainsData = useCallback(async () => {
    if (!supabaseClient) return;
    setIsRefreshing(true);
    try {
      const [projRes, destRes, tripsRes] = await Promise.all([
        supabaseClient.from("projects").select("*"),
        supabaseClient.from("destinations").select("*"),
        supabaseClient.from("train_trips").select("*")
      ]);

      if (projRes.error) throw projRes.error;
      if (destRes.error) throw destRes.error;
      if (tripsRes.error) throw tripsRes.error;

      const projectList = (projRes.data ?? []) as Project[];
      setProjects(projectList);

      const destData = (destRes.data ?? []) as RawDestination[];
      const destItems: DestinationItem[] = destData.map((destination) => ({
        id: destination.id,
        name: normalizeDestName(destination),
        projectId: destination.project_id ?? ""
      }));
      const destMap = new Map(destItems.map((dest) => [dest.id, dest]));
      const projectMapLocal = new Map(projectList.map((project) => [project.id, project.name]));

      const tripData = (tripsRes.data ?? []) as RawTrip[];
      const tripItems: TripItem[] = tripData.map((trip) => {
        const dest = destMap.get(trip.dest_id);
        const rawTickets = Array.isArray(trip.tickets) ? trip.tickets : [];
        const tickets: TripTicket[] = rawTickets.map((ticket) => ({
          id: ticket.id ?? uid(),
          direction: ticket.direction === "terug" ? "terug" : "heen",
          originalName: ticket.original_name ?? "",
          storedName: ticket.stored_name ?? ""
        }));
        const projectName = dest?.projectId ? projectMapLocal.get(dest.projectId) ?? "" : "";
        return {
          id: trip.id,
          date: trip.trip_date,
          destId: trip.dest_id,
          purpose: trip.purpose ?? "",
          destName: dest?.name ?? "",
          projectName,
          tickets
        };
      });

      setDestinations(destItems);
      setTrainTrips(tripItems);
      setOpenTripIds(new Set());
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Onbekende fout";
      alert(`Kon treinritten niet laden: ${message}`);
    } finally {
      setIsRefreshing(false);
    }
  }, [supabaseClient]);

  useEffect(() => {
    if (!supabaseClient) return;
    loadSupabaseTrainsData();
  }, [supabaseClient, loadSupabaseTrainsData]);

  const toggleTrip = (tripId: string) => {
    setOpenTripIds((prev) => {
      const next = new Set(prev);
      if (next.has(tripId)) {
        next.delete(tripId);
      } else {
        next.add(tripId);
      }
      return next;
    });
  };

  const deleteFromStorage = async (name?: string) => {
    if (!name || !supabaseClient) return;
    const { error } = await supabaseClient.storage.from(storageBucket).remove([name]);
    if (error) {
      throw error;
    }
  };

  const uploadToStorage = async (file: File) => {
    if (!supabaseClient) {
      throw new Error("Supabase-config nog niet geladen.");
    }
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await supabaseClient.storage.from(storageBucket).upload(safeName, file);
    if (error) {
      throw error;
    }
    return safeName;
  };

  const saveTicketMetadata = async (
    tripId: string,
    direction: "heen" | "terug",
    originalName: string,
    storedName: string
  ) => {
    if (!supabaseClient) {
      throw new Error("Supabase-config nog niet geladen.");
    }
    const trip = trainTrips.find((item) => item.id === tripId);
    const existing = trip ? trip.tickets : [];
    const payloadTickets = [
      ...existing.map((ticket) => ({
        id: ticket.id,
        direction: ticket.direction,
        original_name: ticket.originalName,
        stored_name: ticket.storedName
      })),
      {
        id: uid(),
        direction,
        original_name: originalName,
        stored_name: storedName
      }
    ];
    const { error } = await supabaseClient
      .from("train_trips")
      .update({ tickets: payloadTickets })
      .eq("id", tripId);
    if (error) {
      throw error;
    }
    await loadSupabaseTrainsData();
  };

  const uploadTicket = async (
    event: ChangeEvent<HTMLInputElement>,
    tripId: string,
    direction: "heen" | "terug"
  ) => {
    const target = event.currentTarget;
    const file = target.files?.[0];
    target.value = "";
    if (!file) return;
    try {
      const storedName = await uploadToStorage(file);
      await saveTicketMetadata(tripId, direction, file.name, storedName);
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Onbekende fout";
      alert(`Upload mislukt: ${message}`);
    }
  };

  const removeTicket = async (tripId: string, ticketId: string, storedName: string) => {
    if (!confirm("Ticket verwijderen?")) return;
    if (!supabaseClient) {
      alert("Supabase-config nog niet geladen.");
      return;
    }
    try {
      if (storedName) {
        await deleteFromStorage(storedName);
      }
      const trip = trainTrips.find((item) => item.id === tripId);
      if (!trip) return;
      const remaining = trip.tickets
        .filter((ticket) => ticket.id !== ticketId)
        .map((ticket) => ({
          id: ticket.id,
          direction: ticket.direction,
          original_name: ticket.originalName,
          stored_name: ticket.storedName
        }));
      const { error } = await supabaseClient
        .from("train_trips")
        .update({ tickets: remaining })
        .eq("id", tripId);
      if (error) {
        throw error;
      }
      await loadSupabaseTrainsData();
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Onbekende fout";
      alert(`Kon ticket niet verwijderen: ${message}`);
    }
  };

  const removeTrip = async (tripId: string) => {
    if (!confirm("Treinrit verwijderen inclusief alle tickets?")) return;
    if (!supabaseClient) {
      alert("Supabase-config nog niet geladen.");
      return;
    }
    const trip = trainTrips.find((item) => item.id === tripId);
    try {
      await Promise.all(
        (trip?.tickets ?? []).map((ticket) =>
          deleteFromStorage(ticket.storedName).catch((error) => console.error("Storage delete failed", error))
        )
      );
      const { error } = await supabaseClient.from("train_trips").delete().eq("id", tripId);
      if (error) {
        throw error;
      }
      await loadSupabaseTrainsData();
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Onbekende fout";
      alert(`Kon treinrit niet verwijderen: ${message}`);
    }
  };

  const addTrip = async () => {
    if (!tripDate) {
      alert("Vul een datum in.");
      return;
    }
    if (!tripDest) {
      alert("Kies een bestemming.");
      return;
    }
    if (!supabaseClient) {
      alert("Supabase-config nog niet geladen.");
      return;
    }
    const destination = destinations.find((item) => item.id === tripDest);
    if (!destination) {
      alert("Bestemming niet gevonden.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        trip_date: tripDate,
        dest_id: destination.id,
        purpose: tripPurpose.trim()
      };
      const { error } = await supabaseClient.from("train_trips").insert(payload);
      if (error) {
        throw error;
      }
      setSelectedYear(new Date(tripDate).getFullYear());
      setTripDest("");
      setTripPurpose("");
      await loadSupabaseTrainsData();
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Onbekende fout";
      alert(`Kon treinrit niet opslaan: ${message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeYear = (delta: number) => {
    setSelectedYear((year) => year + delta);
  };

  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <a className={styles.navLink} href="/">
          Ritten
        </a>
        <a className={`${styles.navLink} ${styles.navLinkActive}`} href="/trains.html">
          Treintickets
        </a>
        <a className={styles.navLink} href="/invoices.html">
          Facturen
        </a>
      </nav>

      <h1>Treintickets</h1>

      <section className={styles.formSection}>
        <h2>Treinrit toevoegen</h2>
        <div className={styles.formRow}>
          <div className={`${styles.formGroup} ${styles.formGroupNarrow}`}>
            <label className={styles.formLabel}>Datum</label>
            <input
              className={styles.formInput}
              type="date"
              value={tripDate}
              onChange={(event) => setTripDate(event.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>Bestemming</label>
            <select
              className={styles.formInput}
              value={tripDest}
              onChange={(event) => setTripDest(event.target.value)}
            >
              <option value="">-- Kies bestemming --</option>
              {sortedDestinations.map((destination) => {
                const projectName = destination.projectId ? projectMap.get(destination.projectId) ?? "" : "";
                const suffix = projectName ? ` [${projectName}]` : "";
                return (
                  <option key={destination.id} value={destination.id}>
                    {destination.name}
                    {suffix}
                  </option>
                );
              })}
            </select>
          </div>
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>Doel</label>
            <input
              className={styles.formInput}
              type="text"
              placeholder="bijv. Klantvergadering"
              value={tripPurpose}
              onChange={(event) => setTripPurpose(event.target.value)}
            />
          </div>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={addTrip}
            disabled={isSubmitting}
          >
            Toevoegen
          </button>
        </div>
      </section>

      <div className={styles.yearSelector}>
        <button type="button" className={`${styles.btn} ${styles.btnOutline}`} onClick={() => changeYear(-1)}>
          ←
        </button>
        <span className={styles.yearValue}>{selectedYear}</span>
        <button type="button" className={`${styles.btn} ${styles.btnOutline}`} onClick={() => changeYear(1)}>
          →
        </button>
      </div>

      <div className={styles.yearTotals}>
        <strong>Jaar {selectedYear}</strong>
        <span>
          {totalTrips} treinrit{totalTrips !== 1 ? "ten" : ""}
        </span>
        {isRefreshing && <span className={styles.statusPill}>Bijwerken…</span>}
      </div>

      <div className={styles.quartersContainer}>
        {QUARTERS.map((quarter) => {
          const quarterTrips = yearTrips.filter((trip) =>
            quarter.months.includes(new Date(trip.date).getMonth())
          );
          return (
            <div className={styles.quarterCard} key={quarter.label}>
              <div className={styles.quarterHeader}>
                <h3>{quarter.label}</h3>
                <div className={styles.quarterStats}>
                  <span>
                    {quarterTrips.length} rit{quarterTrips.length !== 1 ? "ten" : ""}
                  </span>
                </div>
              </div>
              <div className={styles.quarterBody}>
                {quarterTrips.length === 0 ? (
                  <div className={styles.quarterEmpty}>Geen treinritten in dit kwartaal</div>
                ) : (
                  quarterTrips.map((trip) => {
                    const outbound = trip.tickets.filter((ticket) => ticket.direction === "heen");
                    const ret = trip.tickets.filter((ticket) => ticket.direction === "terug");
                    const complete = outbound.length > 0 && ret.length > 0;
                    const countClass = complete ? styles.ticketCountComplete : styles.ticketCountIncomplete;
                    const countLabel = `${outbound.length} heen / ${ret.length} terug`;
                    const isOpen = openTripIds.has(trip.id);
                    return (
                      <div className={styles.tripRow} key={trip.id}>
                        <div className={styles.tripSummary} onClick={() => toggleTrip(trip.id)}>
                          <div className={styles.tripInfo}>
                            <span className={styles.tripDate}>{formatDate(trip.date)}</span>
                            <span className={styles.tripDest}>{trip.destName || "Onbekende bestemming"}</span>
                            {trip.projectName && <span className={styles.tripProject}>{trip.projectName}</span>}
                            <span className={styles.tripPurpose}>{trip.purpose}</span>
                          </div>
                          <div className={styles.tripActions}>
                            <span className={`${styles.ticketCount} ${countClass}`}>{countLabel}</span>
                            <span className={styles.tripExpand}>&#9660;</span>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                removeTrip(trip.id);
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        <div className={`${styles.tripTickets} ${isOpen ? styles.tripTicketsOpen : ""}`}>
                          <div className={styles.ticketSection}>
                            <div className={styles.ticketSectionTitle}>
                              Heenreis
                              <label className={`${styles.uploadLabel} ${styles.btnOutline} ${styles.btnSm}`}>
                                + Upload
                                <input
                                  className={styles.hiddenFileInput}
                                  type="file"
                                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                                  onChange={(event) => uploadTicket(event, trip.id, "heen")}
                                />
                              </label>
                            </div>
                            {outbound.length === 0 ? (
                              <span className={styles.emptyText}>Nog geen tickets</span>
                            ) : (
                              outbound.map((ticket) => (
                                <div className={styles.ticketFile} key={ticket.id}>
                                  <a
                                    className={styles.ticketFileLink}
                                    href={displayStorageUrl(ticket.storedName)}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {ticket.originalName || "Ticket"}
                                  </a>
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      removeTicket(trip.id, ticket.id, ticket.storedName);
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                          <div className={styles.ticketSection}>
                            <div className={styles.ticketSectionTitle}>
                              Terugreis
                              <label className={`${styles.uploadLabel} ${styles.btnOutline} ${styles.btnSm}`}>
                                + Upload
                                <input
                                  className={styles.hiddenFileInput}
                                  type="file"
                                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                                  onChange={(event) => uploadTicket(event, trip.id, "terug")}
                                />
                              </label>
                            </div>
                            {ret.length === 0 ? (
                              <span className={styles.emptyText}>Nog geen tickets</span>
                            ) : (
                              ret.map((ticket) => (
                                <div className={styles.ticketFile} key={ticket.id}>
                                  <a
                                    className={styles.ticketFileLink}
                                    href={displayStorageUrl(ticket.storedName)}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {ticket.originalName || "Ticket"}
                                  </a>
                                  <button
                                    type="button"
                                    className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      removeTicket(trip.id, ticket.id, ticket.storedName);
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
