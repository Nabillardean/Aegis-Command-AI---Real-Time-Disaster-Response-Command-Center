
"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  AlertTriangle,
  Bot,
  CloudLightning,
  CloudRain,
  Flame,
  MessageSquareText,
  Mountain,
  Radar,
  SendHorizontal,
  Sparkles,
  Stethoscope,
  Waves,
  Wind,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type JSX } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Severity = "HIGH" | "MEDIUM" | "LOW";
type IncidentType = "Flood" | "Fire" | "Landslide" | "Medical";
type IncidentStatus = "Active" | "Monitoring" | "Resolved";
type WeatherCondition = "Rain" | "Storm" | "Wind";
type UnitType = "Ambulance" | "FireTruck" | "RescueTeam" | "Helicopter";
type UnitStatus = "En Route" | "On Site" | "Standby";
type LogTone = "risk" | "dispatch" | "status" | "system";

type Incident = {
  id: string;
  district: string;
  type: IncidentType;
  severity: Severity;
  status: IncidentStatus;
  weather: WeatherCondition;
  riskIndex: number;
  signal: number;
  citizens: number;
  eta: string;
  summary: string;
  deployment: string;
  immediateAction: string;
  supportUnits: string;
  rationale: string;
  confidence: number;
  escalationProbability: number;
  areaGrowth: number;
  spreadRadiusKm: number;
  projectedPopulation: number;
  evacuationZones: string[];
  rainfall: number;
  windSpeed: number;
  coordinates: [number, number];
};

type RescueUnit = {
  id: string;
  type: UnitType;
  status: UnitStatus;
  etaMinutes: number;
  targetIncidentId: string;
  coordinates: [number, number];
};

type RiskPoint = {
  time: string;
  value: number;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type ActivityLog = {
  id: string;
  time: string;
  tone: LogTone;
  event: string;
};

const IncidentMap = dynamic(() => import("./components/IncidentMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Memuat peta taktis...</div>,
});

const baseIncidents: Incident[] = [
  {
    id: "INC-2041",
    district: "Jakarta Utara",
    type: "Flood",
    severity: "HIGH",
    status: "Active",
    weather: "Rain",
    riskIndex: 88,
    signal: 92,
    citizens: 1270,
    eta: "05m",
    summary: "Ketinggian air naik cepat, akses utama terputus di 2 titik.",
    deployment: "2 tim SAR air, 1 truk logistik, 4 ambulans siaga",
    immediateAction: "Tutup akses B1, aktifkan jalur evakuasi Cendrawasih",
    supportUnits: "Pompa mobile, drone thermal, dapur lapangan",
    rationale: "Curah hujan tinggi + drainase kritis + kepadatan penduduk tinggi.",
    confidence: 86,
    escalationProbability: 62,
    areaGrowth: 18,
    spreadRadiusKm: 6.4,
    projectedPopulation: 1520,
    evacuationZones: ["Zona A Pelabuhan", "Zona B Muara", "Zona C Bandengan"],
    rainfall: 21,
    windSpeed: 34,
    coordinates: [-6.112, 106.866],
  },
  {
    id: "INC-2038",
    district: "Bandung Barat",
    type: "Landslide",
    severity: "MEDIUM",
    status: "Monitoring",
    weather: "Storm",
    riskIndex: 69,
    signal: 74,
    citizens: 410,
    eta: "11m",
    summary: "Longsor menutup jalur penghubung desa dan memutus listrik lokal.",
    deployment: "1 rescue gunung, 1 alat berat mini, 2 tim medis",
    immediateAction: "Amankan radius 500m, stop kendaraan ke lereng timur",
    supportUnits: "Generator cadangan, tim PLN, komunikasi satelit",
    rationale: "Soil moisture tinggi + indeks kestabilan lereng menurun + akses sempit.",
    confidence: 78,
    escalationProbability: 41,
    areaGrowth: 9,
    spreadRadiusKm: 3.1,
    projectedPopulation: 520,
    evacuationZones: ["Zona Lereng Timur", "Zona Jembatan Cikalong"],
    rainfall: 17,
    windSpeed: 46,
    coordinates: [-6.86, 107.48],
  },
  {
    id: "INC-2032",
    district: "Surabaya Timur",
    type: "Fire",
    severity: "HIGH",
    status: "Active",
    weather: "Wind",
    riskIndex: 82,
    signal: 88,
    citizens: 610,
    eta: "07m",
    summary: "Kebakaran gudang dekat permukiman padat, asap pekat terdeteksi.",
    deployment: "3 mobil pemadam, 1 unit hazmat, 3 ambulans",
    immediateAction: "Buat perimeter asap 400m, pendinginan sisi utara gudang",
    supportUnits: "Ventilator asap, polisi lalu lintas, klinik mobile",
    rationale: "Heat signature naik cepat + material mudah terbakar + angin timur menguat.",
    confidence: 84,
    escalationProbability: 57,
    areaGrowth: 14,
    spreadRadiusKm: 4.9,
    projectedPopulation: 780,
    evacuationZones: ["Zona Industri Barat", "Zona Permukiman N1"],
    rainfall: 2,
    windSpeed: 38,
    coordinates: [-7.28, 112.79],
  },
  {
    id: "INC-2027",
    district: "Yogyakarta Selatan",
    type: "Medical",
    severity: "LOW",
    status: "Resolved",
    weather: "Rain",
    riskIndex: 33,
    signal: 61,
    citizens: 95,
    eta: "13m",
    summary: "Lonjakan panggilan sesak napas di area stadion acara malam.",
    deployment: "2 ambulans, 1 tim triase cepat, 1 pos medis temporer",
    immediateAction: "Buka koridor medis sisi selatan venue, lakukan skrining cepat",
    supportUnits: "Stok oksigen, relawan PMI, tim crowd control",
    rationale: "Kepadatan massa tinggi + kelembaban meningkat + jalur keluar terbatas.",
    confidence: 73,
    escalationProbability: 22,
    areaGrowth: 4,
    spreadRadiusKm: 1.7,
    projectedPopulation: 130,
    evacuationZones: ["Zona Stadion Selatan"],
    rainfall: 8,
    windSpeed: 19,
    coordinates: [-7.85, 110.37],
  },
];

const baseUnits: RescueUnit[] = [
  { id: "AMB-12", type: "Ambulance", status: "En Route", etaMinutes: 6, targetIncidentId: "INC-2041", coordinates: [-6.168, 106.84] },
  { id: "FTR-07", type: "FireTruck", status: "On Site", etaMinutes: 0, targetIncidentId: "INC-2032", coordinates: [-7.285, 112.802] },
  { id: "RST-03", type: "RescueTeam", status: "En Route", etaMinutes: 9, targetIncidentId: "INC-2038", coordinates: [-6.82, 107.42] },
  { id: "HEL-01", type: "Helicopter", status: "Standby", etaMinutes: 12, targetIncidentId: "INC-2041", coordinates: [-6.23, 106.96] },
];

const timeline = [
  { time: "T+00", title: "Signal Fusion", detail: "Laporan warga, CCTV, sensor cuaca, dan radio lapangan disatukan dalam satu model risiko." },
  { time: "T+02", title: "AI Prioritization", detail: "Model menilai urgensi, dampak, akses, cuaca, dan kapasitas unit untuk menentukan prioritas dispatch." },
  { time: "T+04", title: "Command Dispatch", detail: "Rekomendasi taktis + zona evakuasi + routing unit dikirim ke tim lapangan." },
  { time: "T+08", title: "Adaptive Feedback", detail: "Status unit, perubahan cuaca, dan update lapangan menyempurnakan keputusan secara realtime." },
];

const typeColor: Record<IncidentType, string> = { Flood: "#29b0bf", Fire: "#ef6c56", Landslide: "#d8a64a", Medical: "#45c68a" };

const typeIcon: Record<IncidentType, JSX.Element> = {
  Flood: <Waves size={16} />,
  Fire: <Flame size={16} />,
  Landslide: <Mountain size={16} />,
  Medical: <Stethoscope size={16} />,
};

const weatherIcon: Record<WeatherCondition, JSX.Element> = {
  Rain: <CloudRain size={15} />,
  Storm: <CloudLightning size={15} />,
  Wind: <Wind size={15} />,
};

const weatherToneClass: Record<WeatherCondition, string> = { Rain: "weather-rain", Storm: "weather-storm", Wind: "weather-wind" };
const statusToneClass: Record<IncidentStatus, string> = { Active: "badge-active", Monitoring: "badge-monitoring", Resolved: "badge-resolved" };
const severityToneClass: Record<Severity, string> = { HIGH: "tone-high", MEDIUM: "tone-medium", LOW: "tone-low" };
const unitIconMap: Record<UnitType, string> = { Ambulance: "🚑", FireTruck: "🚒", RescueTeam: "🦺", Helicopter: "🚁" };

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hourLabel(): string {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function timestampLabel(): string {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function makeLog(tone: LogTone, event: string): ActivityLog {
  return { id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, time: timestampLabel(), tone, event };
}

function createSeedHistory(baseRisk: number): RiskPoint[] {
  return Array.from({ length: 24 }, (_, index) => {
    const distance = 23 - index;
    const jitter = Math.round(Math.sin(index / 3) * 5 + (Math.random() - 0.5) * 4);
    return { time: `-${distance}h`, value: clamp(baseRisk + jitter, 15, 98) };
  });
}

function degDistance(a: [number, number], b: [number, number]): number {
  const dLat = a[0] - b[0];
  const dLng = a[1] - b[1];
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

function moveTowards(current: [number, number], target: [number, number], factor: number): [number, number] {
  return [current[0] + (target[0] - current[0]) * factor, current[1] + (target[1] - current[1]) * factor];
}
function detectTargetIncident(queryLower: string, incidents: Incident[], selectedIncident: Incident): Incident {
  const idMatch = queryLower.match(/inc-\d+/i)?.[0]?.toUpperCase();
  if (idMatch) {
    const byId = incidents.find((incident) => incident.id === idMatch);
    if (byId) {
      return byId;
    }
  }

  const byDistrict = incidents.find((incident) => queryLower.includes(incident.district.toLowerCase()));
  if (byDistrict) {
    return byDistrict;
  }

  const typeSynonyms: Record<IncidentType, string[]> = {
    Flood: ["flood", "banjir"],
    Fire: ["fire", "kebakaran", "api"],
    Landslide: ["landslide", "longsor"],
    Medical: ["medical", "medis", "kesehatan"],
  };

  for (const [type, aliases] of Object.entries(typeSynonyms) as [IncidentType, string[]][]) {
    if (aliases.some((alias) => queryLower.includes(alias))) {
      const highestByType = [...incidents]
        .filter((incident) => incident.type === type)
        .sort((left, right) => right.riskIndex - left.riskIndex)[0];
      if (highestByType) {
        return highestByType;
      }
    }
  }

  return selectedIncident;
}

function keywordScore(queryLower: string, keywords: string[]): number {
  return keywords.reduce((score, keyword) => score + (queryLower.includes(keyword) ? 1 : 0), 0);
}

function getAiAnswer(query: string, incidents: Incident[], selectedIncident: Incident): string {
  const queryLower = query.toLowerCase();
  const targetIncident = detectTargetIncident(queryLower, incidents, selectedIncident);
  const highestRisk = [...incidents].sort((left, right) => right.riskIndex - left.riskIndex)[0];
  const activePriority =
    [...incidents]
      .filter((incident) => incident.status !== "Resolved")
      .sort((left, right) => right.riskIndex - left.riskIndex)[0] ?? highestRisk;

  const activeCount = incidents.filter((incident) => incident.status === "Active").length;
  const monitoringCount = incidents.filter((incident) => incident.status === "Monitoring").length;
  const resolvedCount = incidents.filter((incident) => incident.status === "Resolved").length;

  const intentScores = {
    highestRisk: keywordScore(queryLower, ["tertinggi", "highest", "paling kritis", "prioritas"]),
    immediateRegion: keywordScore(queryLower, ["wilayah", "region", "daerah", "segera", "langsung"]),
    resourcePlan: keywordScore(queryLower, ["resource", "deployment", "alokasi", "unit", "tim"]),
    statusSummary: keywordScore(queryLower, ["status", "ringkas", "summary", "rekap"]),
    prediction: keywordScore(queryLower, ["prediksi", "probability", "eskalasi", "proyeksi", "30 menit"]),
    reasoning: keywordScore(queryLower, ["kenapa", "alasan", "why", "explain"]),
    weather: keywordScore(queryLower, ["cuaca", "hujan", "angin", "storm", "weather"]),
    incidentDetail: keywordScore(queryLower, ["detail", "insiden", "incident", "info"]),
  };

  const selectedIntent = (Object.keys(intentScores) as (keyof typeof intentScores)[]).reduce(
    (best, current) => (intentScores[current] > intentScores[best] ? current : best),
    "incidentDetail",
  );

  const topScore = intentScores[selectedIntent];

  if (selectedIntent === "highestRisk" && topScore > 0) {
    return `${highestRisk.id} di ${highestRisk.district} paling kritis (Risk ${highestRisk.riskIndex}, ${highestRisk.status}). Eskalasi ${highestRisk.escalationProbability}% dengan spread ${highestRisk.spreadRadiusKm.toFixed(1)} km.`;
  }

  if (selectedIntent === "immediateRegion" && topScore > 0) {
    return `Wilayah prioritas segera: ${activePriority.district} (${activePriority.id}). Aksi awal: ${activePriority.immediateAction}. ETA unit tercepat ${activePriority.eta}.`;
  }

  if (selectedIntent === "resourcePlan" && topScore > 0) {
    return `Deployment untuk ${targetIncident.id}: ${targetIncident.deployment}. Support: ${targetIncident.supportUnits}. Zona evakuasi: ${targetIncident.evacuationZones.join(", ")}.`;
  }

  if (selectedIntent === "prediction" && topScore > 0) {
    return `Prediksi ${targetIncident.id}: eskalasi ${targetIncident.escalationProbability}% dan radius sebaran ${targetIncident.spreadRadiusKm.toFixed(1)} km dalam 30 menit. Proyeksi terdampak ${targetIncident.projectedPopulation.toLocaleString("id-ID")} jiwa.`;
  }

  if (selectedIntent === "weather" && topScore > 0) {
    return `Faktor cuaca ${targetIncident.id}: ${targetIncident.weather}, curah hujan ${targetIncident.rainfall} mm/jam, angin ${targetIncident.windSpeed} km/jam. Kondisi ini memengaruhi rute respon dan spread risiko.`;
  }

  if (selectedIntent === "reasoning" && topScore > 0) {
    return `Penjelasan AI untuk ${targetIncident.id}: ${targetIncident.rationale} (Signal ${targetIncident.signal}, Risk ${targetIncident.riskIndex}, Weather ${targetIncident.weather}).`;
  }

  if (selectedIntent === "statusSummary" && topScore > 0) {
    return `Status sekarang: ${activeCount} Active, ${monitoringCount} Monitoring, ${resolvedCount} Resolved. Fokus utama tetap ${highestRisk.id} di ${highestRisk.district}.`;
  }

  if (selectedIntent === "incidentDetail" && topScore > 0) {
    return `Detail ${targetIncident.id}: ${targetIncident.type} di ${targetIncident.district}, Risk ${targetIncident.riskIndex}, status ${targetIncident.status}, confidence ${targetIncident.confidence}%.`;
  }

  return `Biar akurat, coba tanya lebih spesifik: "risiko tertinggi", "prediksi ${selectedIncident.id}", "cuaca ${selectedIncident.id}", atau "deployment ${selectedIncident.id}".`;
}

export default function Home() {
  const [incidents, setIncidents] = useState<Incident[]>(baseIncidents);
  const [units, setUnits] = useState<RescueUnit[]>(baseUnits);
  const [selectedIncidentId, setSelectedIncidentId] = useState(baseIncidents[0].id);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showReasoning, setShowReasoning] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "init-1",
      role: "assistant",
      text: "AI Command siap. Tanya saya soal prioritas risiko, cuaca, prediksi, atau deployment unit.",
    },
  ]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([
    makeLog("system", "Sistem command center aktif dan sinkron dengan layer cuaca."),
    makeLog("dispatch", "Unit FTR-07 tiba di sektor kebakaran Surabaya Timur."),
    makeLog("risk", "INC-2041 terdeteksi naik ke risk level tinggi."),
  ]);

  const activityLogRef = useRef<HTMLDivElement | null>(null);

  const [riskHistoryByIncident, setRiskHistoryByIncident] = useState<Record<string, RiskPoint[]>>(() => {
    return baseIncidents.reduce<Record<string, RiskPoint[]>>((accumulator, incident) => {
      accumulator[incident.id] = createSeedHistory(incident.riskIndex);
      return accumulator;
    }, {});
  });

  const selectedIncident = useMemo(
    () => incidents.find((incident) => incident.id === selectedIncidentId) ?? incidents[0],
    [incidents, selectedIncidentId],
  );

  const sortedIncidents = useMemo(() => [...incidents].sort((a, b) => b.riskIndex - a.riskIndex), [incidents]);
  const riskTrendData = useMemo(() => riskHistoryByIncident[selectedIncident.id] ?? [], [riskHistoryByIncident, selectedIncident.id]);

  const predictiveTrendData = useMemo(() => {
    const now = selectedIncident.riskIndex;
    const slope = selectedIncident.escalationProbability / 18 + selectedIncident.areaGrowth / 10;
    return Array.from({ length: 7 }, (_, index) => ({
      minute: `+${index * 5}m`,
      risk: clamp(Math.round(now + slope * index - index * 0.8), 10, 100),
    }));
  }, [selectedIncident]);

  const incidentDistribution = useMemo(() => {
    const totals = incidents.reduce<Record<IncidentType, number>>(
      (accumulator, incident) => {
        accumulator[incident.type] += 1;
        return accumulator;
      },
      { Flood: 0, Fire: 0, Landslide: 0, Medical: 0 },
    );

    const totalCount = Math.max(incidents.length, 1);
    return (Object.keys(totals) as IncidentType[]).map((type) => ({
      type,
      value: totals[type],
      percent: Math.round((totals[type] / totalCount) * 100),
      color: typeColor[type],
    }));
  }, [incidents]);

  const mapIncidents = useMemo(
    () =>
      incidents.map((incident) => ({
        id: incident.id,
        label: `${incident.type} Alert`,
        district: incident.district,
        severity: incident.severity,
        status: incident.status,
        riskIndex: incident.riskIndex,
        weather: incident.weather,
        rainfall: incident.rainfall,
        windSpeed: incident.windSpeed,
        coordinates: incident.coordinates,
      })),
    [incidents],
  );

  const mapUnits = useMemo(
    () =>
      units.map((unit) => ({
        ...unit,
        icon: unitIconMap[unit.type],
      })),
    [units],
  );

  const readiness = useMemo(() => {
    const activeCount = incidents.filter((incident) => incident.status === "Active").length;
    return [
      { label: "Unit Rescue", value: clamp(89 - activeCount * 6, 33, 95) },
      { label: "Kesiapan Medis", value: clamp(84 - activeCount * 5, 30, 92) },
      { label: "Akses Logistik", value: clamp(80 - activeCount * 4, 28, 90) },
    ];
  }, [incidents]);

  const averageRainfall = useMemo(
    () => Math.round(incidents.reduce((sum, incident) => sum + incident.rainfall, 0) / Math.max(incidents.length, 1)),
    [incidents],
  );

  const averageWind = useMemo(
    () => Math.round(incidents.reduce((sum, incident) => sum + incident.windSpeed, 0) / Math.max(incidents.length, 1)),
    [incidents],
  );

  const handleSelectIncident = useCallback((incidentId: string) => {
    setSelectedIncidentId(incidentId);
    setShowReasoning(false);
  }, []);
  useEffect(() => {
    if (!activityLogRef.current) {
      return;
    }

    activityLogRef.current.scrollTo({
      top: activityLogRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [activityLogs.length]);

  useEffect(() => {
    const tickTimer = setInterval(() => {
      setIncidents((currentIncidents) => {
        const tickLogs: ActivityLog[] = [];

        const updatedIncidents = currentIncidents.map((incident) => {
          const riskDelta = Math.round((Math.random() - 0.48) * 10);
          const rainfallDelta = Math.round((Math.random() - 0.48) * 4);
          const windDelta = Math.round((Math.random() - 0.45) * 5);

          const nextRisk = clamp(incident.riskIndex + riskDelta, 14, 99);
          const nextRain = clamp(incident.rainfall + rainfallDelta, 0, 30);
          const nextWind = clamp(incident.windSpeed + windDelta, 8, 65);

          const nextWeather: WeatherCondition =
            nextRain >= 18 || nextWind >= 45 ? "Storm" : nextRain >= 8 ? "Rain" : "Wind";
          const nextSeverity: Severity = nextRisk >= 75 ? "HIGH" : nextRisk >= 45 ? "MEDIUM" : "LOW";
          const nextStatus: IncidentStatus = nextRisk >= 70 ? "Active" : nextRisk >= 40 ? "Monitoring" : "Resolved";

          if (Math.abs(riskDelta) >= 7) {
            tickLogs.push(makeLog("risk", `${incident.id} update risk ${incident.riskIndex} -> ${nextRisk}.`));
          }

          if (nextStatus !== incident.status) {
            tickLogs.push(makeLog("status", `${incident.id} berubah status ke ${nextStatus}.`));
          }

          if (nextWeather !== incident.weather) {
            tickLogs.push(makeLog("system", `Layer cuaca ${incident.id}: ${nextWeather} terdeteksi.`));
          }

          return {
            ...incident,
            riskIndex: nextRisk,
            rainfall: nextRain,
            windSpeed: nextWind,
            weather: nextWeather,
            severity: nextSeverity,
            status: nextStatus,
            confidence: clamp(incident.confidence + Math.round((Math.random() - 0.5) * 5), 60, 97),
            escalationProbability: clamp(
              incident.escalationProbability + Math.round((Math.random() - 0.45) * 7),
              8,
              93,
            ),
            areaGrowth: clamp(incident.areaGrowth + Math.round((Math.random() - 0.5) * 4), 2, 35),
            spreadRadiusKm: clamp(
              Number((incident.spreadRadiusKm + (Math.random() - 0.48) * 0.8).toFixed(1)),
              1.1,
              12.8,
            ),
            projectedPopulation: Math.max(
              60,
              incident.projectedPopulation + Math.round((Math.random() - 0.45) * 110),
            ),
          };
        });

        setRiskHistoryByIncident((history) => {
          const nextHistory: Record<string, RiskPoint[]> = { ...history };
          updatedIncidents.forEach((incident) => {
            const previousSeries = history[incident.id] ?? [];
            nextHistory[incident.id] = [...previousSeries.slice(-23), { time: hourLabel(), value: incident.riskIndex }];
          });
          return nextHistory;
        });

        setUnits((currentUnits) => {
          const incidentMap = new Map(updatedIncidents.map((incident) => [incident.id, incident]));

          return currentUnits.map((unit) => {
            const targetIncident = incidentMap.get(unit.targetIncidentId) ?? updatedIncidents[0];
            const distance = degDistance(unit.coordinates, targetIncident.coordinates);
            const speedFactor: Record<UnitType, number> = {
              Ambulance: 0.22,
              FireTruck: 0.16,
              RescueTeam: 0.14,
              Helicopter: 0.28,
            };

            let nextStatus = unit.status;
            let nextCoordinates = unit.coordinates;

            if (unit.status === "Standby" && Math.random() > 0.68) {
              nextStatus = "En Route";
              tickLogs.push(makeLog("dispatch", `${unit.id} berangkat menuju ${targetIncident.id}.`));
            }

            if (nextStatus === "En Route") {
              nextCoordinates = moveTowards(unit.coordinates, targetIncident.coordinates, speedFactor[unit.type]);
              if (distance <= 0.02) {
                nextStatus = "On Site";
                tickLogs.push(makeLog("dispatch", `${unit.id} tiba di lokasi ${targetIncident.id}.`));
              }
            } else if (nextStatus === "On Site" && Math.random() > 0.84) {
              nextStatus = "Standby";
              tickLogs.push(makeLog("dispatch", `${unit.id} kembali standby setelah operasi ${targetIncident.id}.`));
            }

            const distanceKm = distance * 111;
            const speedKph: Record<UnitType, number> = {
              Ambulance: 52,
              FireTruck: 42,
              RescueTeam: 28,
              Helicopter: 115,
            };

            const etaMinutes = nextStatus === "On Site" ? 0 : Math.max(1, Math.round((distanceKm / speedKph[unit.type]) * 60));

            return {
              ...unit,
              coordinates: nextCoordinates,
              status: nextStatus,
              etaMinutes,
            };
          });
        });

        if (tickLogs.length > 0) {
          setActivityLogs((logs) => [...logs, ...tickLogs].slice(-120));
        }

        return updatedIncidents;
      });
    }, 6000);

    return () => clearInterval(tickTimer);
  }, []);

  const handleChatSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = chatInput.trim();
    if (!query) {
      return;
    }

    const answer = getAiAnswer(query, incidents, selectedIncident);

    setChatMessages((messages) => {
      const nextMessages = [
        ...messages,
        { id: `user-${Date.now()}`, role: "user" as const, text: query },
        { id: `assistant-${Date.now() + 1}`, role: "assistant" as const, text: answer },
      ];

      return nextMessages.slice(-14);
    });

    setActivityLogs((logs) => [...logs, makeLog("system", `AI Chat memproses query: "${query}"`)].slice(-120));
    setChatInput("");
  };

  return (
    <div className="eoc-shell">
      <main className="eoc-frame">
        <header className="panel hero-panel">
          <div className="hero-meta">
            <span className="live-badge">
              <Radar size={15} /> Realtime Command Stream
            </span>
            <span className="hero-time">Update simulasi: 6 detik | Heatmap {showHeatmap ? "ON" : "OFF"}</span>
          </div>

          <div className="hero-title-wrap">
            <h1>AI Disaster Command Center</h1>
            <p>
              Command center futuristik dengan intelligence layer cuaca, prediksi AI, tracking unit realtime, heatmap
              risiko, dan activity log operasional.
            </p>
          </div>

          <div className="hero-kpis">
            <div className="kpi-card"><p>Active Incidents</p><strong>{incidents.filter((incident) => incident.status === "Active").length}</strong></div>
            <div className="kpi-card"><p>Avg Rainfall</p><strong>{averageRainfall} mm/h</strong></div>
            <div className="kpi-card"><p>Avg Wind</p><strong>{averageWind} km/h</strong></div>
            <div className="kpi-card"><p>AI Confidence</p><strong>{Math.round(incidents.reduce((sum, item) => sum + item.confidence, 0) / incidents.length)}%</strong></div>
          </div>
        </header>

        <section className="grid-primary">
          <article className="panel incident-panel">
            <div className="panel-head">
              <h2><AlertTriangle size={18} /> Incident Queue</h2>
              <span className="panel-note">Klik kartu atau marker peta untuk sinkronisasi</span>
            </div>

            <div className="incident-list">
              {sortedIncidents.map((incident) => {
                const isSelected = incident.id === selectedIncidentId;
                const isHighActive = incident.severity === "HIGH" && incident.status === "Active";

                return (
                  <button
                    key={incident.id}
                    type="button"
                    onClick={() => handleSelectIncident(incident.id)}
                    className={`incident-card ${isSelected ? "selected" : ""} ${isHighActive ? "high-alert" : ""}`}
                  >
                    <div className="incident-row-top">
                      <div className="incident-title-group">
                        <span className="incident-icon" style={{ color: typeColor[incident.type] }}>{typeIcon[incident.type]}</span>
                        <div>
                          <strong>{incident.type} Alert <span className="incident-id">{incident.id}</span></strong>
                          <p>{incident.district}</p>
                        </div>
                      </div>
                      <div className="badge-group">
                        <span className={`status-badge ${statusToneClass[incident.status]}`}>{incident.status}</span>
                        <span className={`severity-badge ${severityToneClass[incident.severity]}`}>{incident.severity}</span>
                      </div>
                    </div>

                    <div className="incident-weather-row">
                      <span className={`weather-pill ${weatherToneClass[incident.weather]}`}>{weatherIcon[incident.weather]} {incident.weather}</span>
                      <span>{incident.rainfall} mm/h</span>
                      <span>{incident.windSpeed} km/h</span>
                    </div>

                    <p className="incident-summary">{incident.summary}</p>
                    <div className="incident-stats"><span>Risk {incident.riskIndex}</span><span>Signal {incident.signal}</span><span>ETA {incident.eta}</span></div>
                    <div className="risk-progress"><div className="risk-progress-fill" style={{ width: `${incident.riskIndex}%` }} /></div>
                  </button>
                );
              })}
            </div>
          </article>

          <article className="panel map-panel">
            <div className="panel-head">
              <h2><Radar size={18} /> Live Incident Map</h2>
              <button type="button" className={`heatmap-toggle ${showHeatmap ? "on" : ""}`} onClick={() => setShowHeatmap((state) => !state)}>
                Heatmap {showHeatmap ? "ON" : "OFF"}
              </button>
            </div>

            <IncidentMap
              incidents={mapIncidents}
              units={mapUnits}
              selectedIncidentId={selectedIncidentId}
              rainIntensity={selectedIncident.rainfall}
              showHeatmap={showHeatmap}
              onSelectIncident={handleSelectIncident}
            />

            <div className="map-footer">
              <div>
                <p className="map-label">Selected Incident</p>
                <strong>{selectedIncident.id} - {selectedIncident.district}</strong>
                <p>Risk {selectedIncident.riskIndex} | Weather {selectedIncident.weather} | Spread {selectedIncident.spreadRadiusKm.toFixed(1)} km</p>
              </div>

              <div className="map-legend">
                <span><i style={{ background: "#ef5a64" }} /> High</span>
                <span><i style={{ background: "#f0a43a" }} /> Medium</span>
                <span><i style={{ background: "#39c680" }} /> Low</span>
              </div>
            </div>

            <div className="unit-track-grid">
              {units.map((unit) => (
                <div key={unit.id} className={`unit-card status-${unit.status.toLowerCase().replace(" ", "-")}`}>
                  <span className="unit-icon">{unitIconMap[unit.type]}</span>
                  <div>
                    <strong>{unit.id}</strong>
                    <p>{unit.type} | {unit.status}</p>
                    <small>ETA {unit.etaMinutes}m ke {unit.targetIncidentId}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>
        <section className="grid-secondary">
          <div className="stack-col">
            <article key={selectedIncident.id} className="panel ai-panel panel-swap">
              <div className="panel-head">
                <h2><Sparkles size={18} /> AI Command Recommendation</h2>
                <span className="confidence-badge">Confidence {selectedIncident.confidence}%</span>
              </div>

              <div className="weather-metrics-grid">
                <div className="weather-metric-card"><CloudRain size={14} /> Rainfall<strong>{selectedIncident.rainfall} mm/h</strong></div>
                <div className="weather-metric-card"><Wind size={14} /> Wind Speed<strong>{selectedIncident.windSpeed} km/h</strong></div>
                <div className="weather-metric-card"><CloudLightning size={14} /> Weather Status<strong>{selectedIncident.weather}</strong></div>
              </div>

              <div className="prediction-grid">
                <div className="prediction-card"><p>Escalation Probability</p><strong>{selectedIncident.escalationProbability}%</strong></div>
                <div className="prediction-card"><p>Spread Radius (30m)</p><strong>{selectedIncident.spreadRadiusKm.toFixed(1)} km</strong></div>
                <div className="prediction-card"><p>Projected Population</p><strong>{selectedIncident.projectedPopulation.toLocaleString("id-ID")} jiwa</strong></div>
              </div>

              <div className="evac-zone-box">
                <span>Suggested Evacuation Zones</span>
                <p>{selectedIncident.evacuationZones.join(" | ")}</p>
              </div>

              <div className="recommendation-list">
                <div className="recommend-item"><span>Deployment</span><p>{selectedIncident.deployment}</p></div>
                <div className="recommend-item"><span>Aksi 15 Menit Pertama</span><p>{selectedIncident.immediateAction}</p></div>
                <div className="recommend-item"><span>Support Unit</span><p>{selectedIncident.supportUnits}</p></div>
              </div>

              <button type="button" className="explain-button" onClick={() => setShowReasoning((state) => !state)} aria-expanded={showReasoning}>
                <Activity size={16} /> {showReasoning ? "Sembunyikan Penjelasan AI" : "Explain Decision"}
              </button>

              <div className={`reasoning-panel ${showReasoning ? "open" : ""}`}><p>{selectedIncident.rationale}</p></div>
            </article>

            <article className="panel prediction-module panel-swap">
              <div className="panel-head">
                <h2>AI Prediction Module</h2>
                <span className="panel-note">Forecast berbasis kondisi saat ini</span>
              </div>

              <div className="forecast-cards">
                {sortedIncidents.map((incident) => (
                  <div key={incident.id} className="forecast-card">
                    <div><strong>{incident.id}</strong><p>{incident.district}</p></div>
                    <div><span>{incident.escalationProbability}%</span><small>Spread {incident.spreadRadiusKm.toFixed(1)} km</small></div>
                  </div>
                ))}
              </div>

              <div className="mini-chart-wrap">
                <ResponsiveContainer width="100%" height={170}>
                  <AreaChart data={predictiveTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2f4d62" />
                    <XAxis dataKey="minute" stroke="#8ea5b8" tick={{ fill: "#8ea5b8", fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#8ea5b8" tick={{ fill: "#8ea5b8", fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f2233", border: "1px solid #33516a", borderRadius: "10px", color: "#d9e8f3" }} />
                    <Area type="monotone" dataKey="risk" stroke="#50d2df" fill="rgba(62,198,214,0.24)" strokeWidth={2.1} isAnimationActive animationDuration={280} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </article>
          </div>

          <div className="stack-col">
            <article className="panel chat-panel">
              <div className="panel-head">
                <h2><MessageSquareText size={18} /> AI Command Chat</h2>
                <span className="panel-note">Jawaban berbasis data dashboard saat ini</span>
              </div>

              <div className="chat-log">
                {chatMessages.map((message) => (
                  <div key={message.id} className={`chat-message ${message.role === "assistant" ? "assistant" : "user"}`}>
                    <span className="chat-icon">{message.role === "assistant" ? <Bot size={14} /> : "You"}</span>
                    <p>{message.text}</p>
                  </div>
                ))}
              </div>

              <form className="chat-form" onSubmit={handleChatSubmit}>
                <input type="text" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Contoh: prediksi INC-2041 dalam 30 menit" />
                <button type="submit" aria-label="Send command"><SendHorizontal size={15} /></button>
              </form>
            </article>

            <article className="panel log-panel">
              <div className="panel-head">
                <h2>Activity Log</h2>
                <span className="panel-note">Operational feed realtime</span>
              </div>

              <div className="activity-feed" ref={activityLogRef}>
                {activityLogs.map((log) => (
                  <div key={log.id} className={`log-item tone-${log.tone}`}>
                    <span>{log.time}</span>
                    <p>{log.event}</p>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>

        <section className="grid-charts">
          <article className="panel chart-panel">
            <div className="panel-head"><h2>Risk Trend (24 Jam)</h2><span className="panel-note">Trend untuk {selectedIncident.id}</span></div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={riskTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e4a60" />
                  <XAxis dataKey="time" stroke="#8ea5b8" tick={{ fill: "#8ea5b8", fontSize: 11 }} />
                  <YAxis domain={[0, 100]} stroke="#8ea5b8" tick={{ fill: "#8ea5b8", fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#0f2233", border: "1px solid #33516a", borderRadius: "10px", color: "#d9e8f3" }} />
                  <Line type="monotone" dataKey="value" stroke="#3ec6d6" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={280} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="panel chart-panel">
            <div className="panel-head"><h2>Incident Distribution</h2><span className="panel-note">Komposisi tipe insiden realtime</span></div>
            <div className="chart-wrap pie-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={incidentDistribution} dataKey="value" nameKey="type" innerRadius={72} outerRadius={102} paddingAngle={3} label={({ payload }) => `${payload.type} ${payload.percent}%`} labelLine={false} isAnimationActive animationDuration={280}>
                    {incidentDistribution.map((entry) => (<Cell key={entry.type} fill={entry.color} />))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#0f2233", border: "1px solid #33516a", borderRadius: "10px", color: "#d9e8f3" }} />
                  <Legend wrapperStyle={{ color: "#aac0d1", fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>

        <section className="panel timeline-panel">
          <div className="panel-head"><h2>Command Workflow Timeline</h2><span className="panel-note">Pipeline AI sampai tindakan lapangan</span></div>

          <div className="timeline-grid">
            {timeline.map((item) => (
              <div key={item.time} className="timeline-item">
                <span>{item.time}</span>
                <h4>{item.title}</h4>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="readiness-grid">
            {readiness.map((item) => (
              <div key={item.label} className="readiness-card">
                <div><p>{item.label}</p><strong>{item.value}%</strong></div>
                <div className="readiness-bar"><div className="readiness-fill" style={{ width: `${item.value}%` }} /></div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
