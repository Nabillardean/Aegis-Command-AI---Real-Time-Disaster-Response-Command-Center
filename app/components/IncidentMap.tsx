"use client";

import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";

type Severity = "HIGH" | "MEDIUM" | "LOW";
type IncidentStatus = "Active" | "Monitoring" | "Resolved";
type WeatherCondition = "Rain" | "Storm" | "Wind";
type UnitType = "Ambulance" | "FireTruck" | "RescueTeam" | "Helicopter";
type UnitStatus = "En Route" | "On Site" | "Standby";

type MapIncident = {
  id: string;
  label: string;
  district: string;
  severity: Severity;
  status: IncidentStatus;
  riskIndex: number;
  weather: WeatherCondition;
  rainfall: number;
  windSpeed: number;
  coordinates: [number, number];
};

type MapUnit = {
  id: string;
  type: UnitType;
  status: UnitStatus;
  etaMinutes: number;
  targetIncidentId: string;
  icon: string;
  coordinates: [number, number];
};

type IncidentMapProps = {
  incidents: MapIncident[];
  units: MapUnit[];
  selectedIncidentId: string;
  rainIntensity: number;
  showHeatmap: boolean;
  onSelectIncident: (incidentId: string) => void;
};

const markerColorBySeverity: Record<Severity, string> = {
  HIGH: "#ef5a64",
  MEDIUM: "#f0a43a",
  LOW: "#39c680",
};

const heatColorBySeverity: Record<Severity, string> = {
  HIGH: "#ef5a64",
  MEDIUM: "#f0c33a",
  LOW: "#50d687",
};

const unitToneClass: Record<UnitStatus, string> = {
  "En Route": "enroute",
  "On Site": "onsite",
  Standby: "standby",
};

function rainClassFromIntensity(rainIntensity: number): string {
  if (rainIntensity >= 18) {
    return "rain-high";
  }
  if (rainIntensity >= 8) {
    return "rain-medium";
  }
  return "rain-low";
}

export default function IncidentMap({
  incidents,
  units,
  selectedIncidentId,
  rainIntensity,
  showHeatmap,
  onSelectIncident,
}: IncidentMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerLayerRef = useRef<LayerGroup | null>(null);
  const heatLayerRef = useRef<LayerGroup | null>(null);
  const unitLayerRef = useRef<LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;

    const initMap = async () => {
      if (!containerRef.current || mapRef.current) {
        return;
      }

      const L = await import("leaflet");
      if (!mounted || !containerRef.current) {
        return;
      }

      const map = L.map(containerRef.current, {
        center: [-2.5489, 118.0149],
        zoom: 5,
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        subdomains: "abcd",
      }).addTo(map);

      heatLayerRef.current = L.layerGroup().addTo(map);
      markerLayerRef.current = L.layerGroup().addTo(map);
      unitLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    };

    initMap();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerLayerRef.current = null;
        heatLayerRef.current = null;
        unitLayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const syncHeatmap = async () => {
      if (!heatLayerRef.current) {
        return;
      }

      const L = await import("leaflet");
      heatLayerRef.current.clearLayers();

      if (!showHeatmap) {
        return;
      }

      incidents.forEach((incident) => {
        const radius = Math.max(14000, incident.riskIndex * 850);
        const circle = L.circle(incident.coordinates, {
          radius,
          color: heatColorBySeverity[incident.severity],
          weight: 0,
          fillColor: heatColorBySeverity[incident.severity],
          fillOpacity: incident.severity === "HIGH" ? 0.24 : incident.severity === "MEDIUM" ? 0.17 : 0.12,
          className: `risk-heat-zone heat-${incident.severity.toLowerCase()}`,
          interactive: false,
        });

        circle.addTo(heatLayerRef.current!);
      });
    };

    syncHeatmap();
  }, [incidents, showHeatmap]);

  useEffect(() => {
    const syncIncidentMarkers = async () => {
      if (!markerLayerRef.current) {
        return;
      }

      const L = await import("leaflet");
      markerLayerRef.current.clearLayers();

      incidents.forEach((incident) => {
        const isSelected = incident.id === selectedIncidentId;

        const marker = L.circleMarker(incident.coordinates, {
          radius: isSelected ? 10 : 7,
          color: isSelected ? "#dcecf8" : markerColorBySeverity[incident.severity],
          weight: isSelected ? 2.6 : 1.8,
          fillColor: markerColorBySeverity[incident.severity],
          fillOpacity: isSelected ? 0.9 : 0.74,
          opacity: 0.95,
          className: isSelected ? "incident-marker selected" : "incident-marker",
        });

        marker.bindTooltip(
          `<strong>${incident.label}</strong><br/>${incident.district}<br/>Risk ${incident.riskIndex} | ${incident.status}<br/>${incident.weather} • ${incident.rainfall} mm/h • ${incident.windSpeed} km/h`,
          { direction: "top", offset: [0, -8], opacity: 0.94 },
        );

        marker.on("click", () => onSelectIncident(incident.id));
        marker.addTo(markerLayerRef.current!);
      });
    };

    syncIncidentMarkers();
  }, [incidents, selectedIncidentId, onSelectIncident]);

  useEffect(() => {
    const syncUnitMarkers = async () => {
      if (!unitLayerRef.current) {
        return;
      }

      const L = await import("leaflet");
      unitLayerRef.current.clearLayers();

      units.forEach((unit) => {
        const isFocused = unit.targetIncidentId === selectedIncidentId;
        const icon = L.divIcon({
          className: "unit-marker-wrapper",
          html: `<div class="unit-marker ${unitToneClass[unit.status]} ${isFocused ? "focused" : ""}"><span>${unit.icon}</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker(unit.coordinates, { icon });
        marker.bindTooltip(
          `<strong>${unit.id}</strong><br/>${unit.type}<br/>${unit.status} | ETA ${unit.etaMinutes}m<br/>Target ${unit.targetIncidentId}`,
          { direction: "top", offset: [0, -10], opacity: 0.94 },
        );

        marker.on("click", () => onSelectIncident(unit.targetIncidentId));
        marker.addTo(unitLayerRef.current!);
      });
    };

    syncUnitMarkers();
  }, [units, selectedIncidentId, onSelectIncident]);

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    const selected = incidents.find((incident) => incident.id === selectedIncidentId);
    if (!selected) {
      return;
    }

    mapRef.current.flyTo(selected.coordinates, Math.max(mapRef.current.getZoom(), 6), {
      animate: true,
      duration: 0.35,
    });
  }, [incidents, selectedIncidentId]);

  const rainClass = rainClassFromIntensity(rainIntensity);

  return (
    <div className="map-shell">
      <div className={`map-rain-overlay ${rainClass}`} />
      <div className="map-radar-overlay">
        <div className="radar-sweep" />
      </div>
      <div className="map-canvas" ref={containerRef} />
    </div>
  );
}
