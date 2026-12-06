"use client";

import React from "react";
import { DiagramConfig } from "@/data/states";

interface IntersectionSVGProps {
  diagram: DiagramConfig;
  className?: string;
}

type Direction = "north" | "south" | "east" | "west";
type Action = "straight" | "left" | "right" | "u-turn";

/**
 * Australian Left-Hand-Drive (LHD) Procedural Top-Down Road Diagram Renderer.
 * Viewport: 320 x 240, center (160, 120).
 * LHD lanes:
 *   - South approach (heading North): x = 140
 *   - North approach (heading South): x = 180
 *   - West approach (heading East):   y = 100
 *   - East approach (heading West):   y = 140
 */
export function IntersectionSVG({ diagram, className = "" }: IntersectionSVGProps) {
  if (!diagram || diagram.type === "none") return null;

  const renderRoadGeometry = () => {
    switch (diagram.type) {
      case "t-intersection":
        return (
          <g>
            {/* Grass / verge */}
            <rect width="320" height="240" fill="#0F1F1A" rx="12" />
            {/* Continuing horizontal road (top/mid) */}
            <rect x="0" y="76" width="320" height="88" fill="#1E293B" />
            {/* Terminating vertical stem (south) */}
            <rect x="116" y="156" width="88" height="84" fill="#1E293B" />
            {/* Kerb borders */}
            <line x1="0" y1="76" x2="320" y2="76" stroke="#64748B" strokeWidth="3" />
            <line x1="0" y1="164" x2="116" y2="164" stroke="#64748B" strokeWidth="3" />
            <line x1="204" y1="164" x2="320" y2="164" stroke="#64748B" strokeWidth="3" />
            <line x1="116" y1="164" x2="116" y2="240" stroke="#64748B" strokeWidth="3" />
            <line x1="204" y1="164" x2="204" y2="240" stroke="#64748B" strokeWidth="3" />
            {/* Centre dashed lines */}
            <line
              x1="0"
              y1="120"
              x2="320"
              y2="120"
              stroke="#E2E8F0"
              strokeWidth="2"
              strokeDasharray="10 8"
            />
            <line
              x1="160"
              y1="166"
              x2="160"
              y2="240"
              stroke="#E2E8F0"
              strokeWidth="2"
              strokeDasharray="8 8"
            />
            {/* Holding line at terminating road */}
            {diagram.sign === "STOP" ? (
              <line x1="118" y1="164" x2="160" y2="164" stroke="#FFFFFF" strokeWidth="5" />
            ) : (
              <line
                x1="118"
                y1="164"
                x2="160"
                y2="164"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeDasharray="6 4"
              />
            )}
          </g>
        );

      case "four-way":
        return (
          <g>
            <rect width="320" height="240" fill="#0F1F1A" rx="12" />
            {/* Horizontal road */}
            <rect x="0" y="78" width="320" height="84" fill="#1E293B" />
            {/* Vertical road */}
            <rect x="118" y="0" width="84" height="240" fill="#1E293B" />
            {/* Kerbs */}
            <path
              d="M0 78 H118 V0 M202 0 V78 H320 M0 162 H118 V240 M202 240 V162 H320"
              fill="none"
              stroke="#64748B"
              strokeWidth="3"
            />
            {/* Centre dividing lines */}
            <line x1="0" y1="120" x2="112" y2="120" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="8 8" />
            <line x1="208" y1="120" x2="320" y2="120" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="8 8" />
            <line x1="160" y1="0" x2="160" y2="72" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="8 8" />
            <line x1="160" y1="168" x2="160" y2="240" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="8 8" />
            {/* Stop / Give Way lines on south & north */}
            {(diagram.sign === "STOP" || diagram.sign === "TRAFFIC_LIGHT_GREEN" || diagram.sign === "NO_UTURN") && (
              <>
                <line x1="120" y1="164" x2="160" y2="164" stroke="#FFFFFF" strokeWidth="4" />
                <line x1="160" y1="76" x2="200" y2="76" stroke="#FFFFFF" strokeWidth="4" />
              </>
            )}
            {diagram.sign === "GIVE_WAY" && (
              <>
                <line x1="120" y1="164" x2="160" y2="164" stroke="#FFFFFF" strokeWidth="3.5" strokeDasharray="6 4" />
                <line x1="160" y1="76" x2="200" y2="76" stroke="#FFFFFF" strokeWidth="3.5" strokeDasharray="6 4" />
              </>
            )}
          </g>
        );

      case "roundabout":
        return (
          <g>
            <rect width="320" height="240" fill="#0F1F1A" rx="12" />
            {/* Cross approach roads */}
            <rect x="0" y="88" width="320" height="64" fill="#1E293B" />
            <rect x="128" y="0" width="64" height="240" fill="#1E293B" />
            {/* Outer roundabout asphalt ring */}
            <circle cx="160" cy="120" r="64" fill="#1E293B" stroke="#64748B" strokeWidth="3" />
            {/* Dashed circulating lane guide */}
            <circle
              cx="160"
              cy="120"
              r="45"
              fill="none"
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            {/* Central landscaped island */}
            <circle cx="160" cy="120" r="24" fill="#14532D" stroke="#CBD5E1" strokeWidth="3" />
            {/* Clockwise directional arrows inside island */}
            <path
              d="M150 112 A12 12 0 0 1 172 116"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon points="174,119 175,112 168,116" fill="#FACC15" />
            <path
              d="M170 128 A12 12 0 0 1 148 124"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon points="146,121 145,128 152,124" fill="#FACC15" />
            {/* Give way holding dashes on south approach */}
            <line x1="130" y1="184" x2="160" y2="184" stroke="#FFFFFF" strokeWidth="3.5" strokeDasharray="5 4" />
            <line x1="160" y1="184" x2="160" y2="240" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="7 7" />
            <line x1="160" y1="0" x2="160" y2="56" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="7 7" />
            <line x1="0" y1="120" x2="96" y2="120" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="7 7" />
            <line x1="224" y1="120" x2="320" y2="120" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="7 7" />
          </g>
        );

      case "multi-lane":
        return (
          <g>
            <rect width="320" height="240" fill="#0F1F1A" rx="12" />
            {/* Two-lane northbound carriageway + oncoming right carriageway */}
            <rect x="64" y="0" width="192" height="240" fill="#1E293B" />
            {/* Outer kerbs */}
            <line x1="64" y1="0" x2="64" y2="240" stroke="#64748B" strokeWidth="3" />
            <line x1="256" y1="0" x2="256" y2="240" stroke="#64748B" strokeWidth="3" />
            {/* Double continuous centre dividing line separating northbound (left) & southbound (right) */}
            <line x1="190" y1="0" x2="190" y2="240" stroke="#F8FAFC" strokeWidth="2.5" />
            <line x1="196" y1="0" x2="196" y2="240" stroke="#F8FAFC" strokeWidth="2.5" />
            {/* Broken lane line between Left Lane (64..128) and Right Lane (128..190) */}
            <line
              x1="128"
              y1="0"
              x2="128"
              y2="240"
              stroke="#CBD5E1"
              strokeWidth="2"
              strokeDasharray="12 10"
            />
            {/* Lane end taper hint when not school zone */}
            {diagram.sign !== "SCHOOL_ZONE" && (
              <path
                d="M64 85 L124 25"
                stroke="#FACC15"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            )}
            {/* Direction arrows painted on asphalt */}
            <text x="92" y="226" fill="#64748B" fontSize="12" fontWeight="bold">↑</text>
            <text x="155" y="226" fill="#64748B" fontSize="12" fontWeight="bold">↑</text>
            <text x="220" y="26" fill="#64748B" fontSize="12" fontWeight="bold">↓</text>
          </g>
        );

      default:
        return null;
    }
  };

  const renderSign = () => {
    switch (diagram.sign) {
      case "STOP":
        return (
          <g transform="translate(88, 178)">
            <polygon
              points="10,0 22,0 32,10 32,22 22,32 10,32 0,22 0,10"
              fill="#E11D48"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x="16"
              y="19"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="8.5"
              fontWeight="800"
            >
              STOP
            </text>
          </g>
        );
      case "GIVE_WAY":
        return (
          <g transform="translate(86, 178)">
            <polygon
              points="0,0 34,0 17,30"
              fill="#FFFFFF"
              stroke="#E11D48"
              strokeWidth="3"
            />
            <text
              x="17"
              y="11"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="6.5"
              fontWeight="800"
            >
              GIVE
            </text>
            <text
              x="17"
              y="19"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="6.5"
              fontWeight="800"
            >
              WAY
            </text>
          </g>
        );
      case "TRAFFIC_LIGHT_GREEN":
        return (
          <g transform="translate(94, 174)">
            <rect x="0" y="0" width="16" height="36" rx="4" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="8" cy="8" r="3.5" fill="#334155" />
            <circle cx="8" cy="18" r="3.5" fill="#334155" />
            <circle cx="8" cy="28" r="4" fill="#22C55E" />
          </g>
        );
      case "NO_UTURN":
        return (
          <g transform="translate(84, 174)">
            <rect x="0" y="0" width="28" height="34" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
            <circle cx="14" cy="14" r="9" fill="none" stroke="#E11D48" strokeWidth="2.5" />
            <path d="M11 18 V12 A3 3 0 0 1 17 12 V16" fill="none" stroke="#0F172A" strokeWidth="2" />
            <line x1="8" y1="8" x2="20" y2="20" stroke="#E11D48" strokeWidth="2.5" />
            <text x="14" y="30" textAnchor="middle" fill="#0F172A" fontSize="5.5" fontWeight="800">
              NO U
            </text>
          </g>
        );
      case "SCHOOL_ZONE":
        return (
          <g transform="translate(18, 70)">
            <rect x="0" y="0" width="38" height="58" rx="4" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="19" y="12" textAnchor="middle" fill="#0F172A" fontSize="6" fontWeight="900">
              SCHOOL
            </text>
            <circle cx="19" cy="30" r="12" fill="#FFFFFF" stroke="#E11D48" strokeWidth="3" />
            <text x="19" y="34" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="900">
              40
            </text>
            <text x="19" y="51" textAnchor="middle" fill="#0F172A" fontSize="5.5" fontWeight="800">
              ZONE
            </text>
          </g>
        );
      default:
        return null;
    }
  };

  const getCarPose = (
    position: Direction,
    index: number
  ): { x: number; y: number; rot: number } => {
    if (diagram.type === "multi-lane") {
      if (position === "south") return { x: 96, y: 175, rot: 0 };
      if (position === "west") return { x: 158, y: 148, rot: 0 };
      return { x: 96 + index * 60, y: 165, rot: 0 };
    }

    if (diagram.type === "roundabout") {
      switch (position) {
        case "south":
          return { x: 144, y: 205, rot: 0 };
        case "east":
          // Already inside roundabout approaching from Car A's RIGHT (clockwise)
          return { x: 202, y: 136, rot: 210 };
        case "west":
          return { x: 118, y: 102, rot: 30 };
        case "north":
          return { x: 176, y: 36, rot: 180 };
      }
    }

    // Standard Australian LHD T-intersection / 4-way
    switch (position) {
      case "south":
        return { x: 140, y: 196, rot: 0 };
      case "north":
        return { x: 180, y: 44, rot: 180 };
      case "west":
        return { x: 56, y: 100, rot: 90 };
      case "east":
        return { x: 264, y: 140, rot: 270 };
    }
  };

  const getTrajectoryPath = (position: Direction, action: Action): string => {
    if (diagram.type === "multi-lane") {
      if (position === "south" && action === "right") {
        return "M96 155 C96 125, 158 110, 158 60";
      }
      if (position === "west") {
        return "M158 128 L158 45";
      }
      return "M96 155 L96 45";
    }

    if (diagram.type === "roundabout") {
      if (position === "south" && action === "straight") {
        return "M144 186 Q114 148 118 112 Q122 78 144 42";
      }
      if (position === "east") {
        return "M196 150 Q168 172 132 158";
      }
      return "M144 186 Q114 148 118 112";
    }

    // Standard LHD trajectories
    if (position === "south") {
      if (action === "straight") return "M140 176 L140 28";
      if (action === "left") return "M140 176 Q140 140 96 140 L32 140";
      if (action === "right") return "M140 176 Q140 100 205 100 L286 100";
      if (action === "u-turn") return "M140 176 L140 122 C140 100, 180 100, 180 122 L180 185";
    }
    if (position === "north") {
      if (action === "straight") return "M180 64 L180 212";
      if (action === "right") return "M180 64 Q180 140 115 140 L34 140";
      if (action === "left") return "M180 64 Q180 100 225 100 L286 100";
    }
    if (position === "west") {
      if (action === "straight") return "M76 100 L288 100";
      if (action === "right") return "M76 100 Q180 100 180 165 L180 216";
      if (action === "left") return "M76 100 Q140 100 140 60 L140 24";
    }
    if (position === "east") {
      if (action === "straight") return "M244 140 L32 140";
      if (action === "left") return "M244 140 Q180 140 180 185 L180 216";
      if (action === "right") return "M244 140 Q140 140 140 78 L140 24";
    }
    return "";
  };

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2 ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>AU Left-Hand-Drive Diagram</span>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-lplate">
          Keep Left
        </span>
      </div>
      <svg
        viewBox="0 0 320 240"
        className="h-auto w-full max-h-60 rounded-lg"
        role="img"
        aria-label={`Australian road diagram: ${diagram.type}`}
      >
        <defs>
          <marker
            id="arrow-head"
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 7 3.5, 0 7" fill="#F8FAFC" />
          </marker>
        </defs>

        {renderRoadGeometry()}
        {renderSign()}

        {/* Trajectory arrows */}
        {diagram.cars.map((car) => {
          const d = getTrajectoryPath(car.position, car.action);
          if (!d) return null;
          return (
            <path
              key={`path-${car.id}`}
              d={d}
              fill="none"
              stroke={car.color}
              strokeWidth="3"
              strokeDasharray="6 5"
              strokeOpacity="0.88"
              markerEnd="url(#arrow-head)"
            />
          );
        })}

        {/* Vehicles */}
        {diagram.cars.map((car, index) => {
          const pose = getCarPose(car.position, index);
          return (
            <g
              key={car.id}
              transform={`translate(${pose.x}, ${pose.y}) rotate(${pose.rot})`}
            >
              {/* Car drop shadow */}
              <rect
                x="-11"
                y="-17"
                width="24"
                height="36"
                rx="6"
                fill="#000000"
                fillOpacity="0.4"
              />
              {/* Car body */}
              <rect
                x="-12"
                y="-18"
                width="24"
                height="36"
                rx="6"
                fill={car.color}
                stroke="#0F172A"
                strokeWidth="2"
              />
              {/* Windshield (front of car is toward -Y) */}
              <rect
                x="-9"
                y="-11"
                width="18"
                height="7"
                rx="2"
                fill="#0F172A"
                fillOpacity="0.65"
              />
              {/* Headlights */}
              <rect x="-9" y="-18" width="5" height="2.5" rx="1" fill="#FEF08A" />
              <rect x="4" y="-18" width="5" height="2.5" rx="1" fill="#FEF08A" />
              {/* Upright label */}
              <g transform={`rotate(${-pose.rot})`}>
                <circle cx="0" cy="4" r="8" fill="#0F172A" />
                <text
                  x="0"
                  y="7.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10.5"
                  fontWeight="800"
                >
                  {car.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
