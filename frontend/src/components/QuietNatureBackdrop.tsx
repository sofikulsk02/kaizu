"use client";

import React from "react";

interface QuietNatureBackdropProps {
  variant?: "login" | "workspace";
}

/**
 * Minimal layered pine-forest, soft clouds, and calm lake SVG backdrop
 * inspired by the "Quiet Place" aesthetic.
 */
export const QuietNatureBackdrop: React.FC<QuietNatureBackdropProps> = ({
  variant = "workspace",
}) => {
  const isLogin = variant === "login";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-0 overflow-hidden select-none transition-opacity duration-300 ${
        isLogin ? "h-[46vh] min-h-[240px] opacity-90" : "h-[30vh] min-h-[160px] opacity-25"
      }`}
    >
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full"
        fill="none"
      >
        {/* Soft puffy horizon clouds */}
        <g fill="var(--surface-primary)" fillOpacity="0.65">
          <ellipse cx="190" cy="210" rx="145" ry="52" />
          <ellipse cx="320" cy="192" rx="115" ry="60" />
          <ellipse cx="470" cy="222" rx="135" ry="48" />
          <ellipse cx="670" cy="205" rx="165" ry="56" />
          <ellipse cx="870" cy="220" rx="150" ry="50" />
          <ellipse cx="1070" cy="194" rx="135" ry="58" />
          <ellipse cx="1260" cy="215" rx="155" ry="52" />
        </g>

        {/* Left pine tree cluster */}
        <g stroke="#29463E" strokeWidth="2.5" strokeLinejoin="round">
          {/* Tree 1 (tall) */}
          <rect x="116" y="238" width="12" height="58" fill="#8D6E63" />
          <path d="M122 58 L70 140 H102 L60 202 H98 L52 256 H192 L146 202 H184 L142 140 H174 Z" fill="#A9C7BA" />
          {/* Tree 2 */}
          <rect x="216" y="246" width="10" height="50" fill="#8D6E63" />
          <path d="M221 96 L178 164 H204 L168 214 H200 L164 258 H278 L242 214 H274 L238 164 H264 Z" fill="#B7D2C6" />
          {/* Tree 3 */}
          <rect x="304" y="254" width="9" height="42" fill="#8D6E63" />
          <path d="M308.5 130 L272 188 H294 L264 232 H292 L262 266 H355 L325 232 H353 L323 188 H345 Z" fill="#9BBCAE" />
          {/* Small pine */}
          <rect x="380" y="264" width="8" height="32" fill="#8D6E63" />
          <path d="M384 176 L356 222 H374 L350 264 H418 L394 222 H412 Z" fill="#B7D2C6" />
        </g>

        {/* Right pine tree cluster */}
        <g stroke="#29463E" strokeWidth="2.5" strokeLinejoin="round">
          {/* Small pine */}
          <rect x="1028" y="262" width="8" height="34" fill="#8D6E63" />
          <path d="M1032 170 L1004 218 H1022 L998 262 H1066 L1042 218 H1060 Z" fill="#B7D2C6" />
          {/* Tree 2 */}
          <rect x="1116" y="246" width="10" height="50" fill="#8D6E63" />
          <path d="M1121 108 L1078 172 H1104 L1068 220 H1100 L1064 260 H1178 L1142 220 H1174 L1138 172 H1164 Z" fill="#9BBCAE" />
          {/* Tree 3 (tall) */}
          <rect x="1228" y="236" width="12" height="60" fill="#8D6E63" />
          <path d="M1234 66 L1182 146 H1214 L1172 206 H1210 L1164 258 H1304 L1258 206 H1296 L1254 146 H1286 Z" fill="#A9C7BA" />
          {/* Tree 4 */}
          <rect x="1334" y="248" width="10" height="48" fill="#8D6E63" />
          <path d="M1339 116 L1298 176 H1322 L1288 224 H1318 L1284 262 H1394 L1360 224 H1390 L1356 176 H1380 Z" fill="#B7D2C6" />
        </g>

        {/* Left & Right Wooden Pier / Earth Banks */}
        <g stroke="#29463E" strokeWidth="2.5">
          {/* Left bank */}
          <rect x="-10" y="286" width="560" height="14" rx="2" fill="#B0937D" />
          <path d="M30 286 Q34 268 40 286 M56 286 Q60 264 66 286 M420 286 Q424 270 430 286 M452 286 Q456 266 462 286" fill="#8AB2A0" />
          {/* Tiny coral flower on left bank */}
          <line x1="258" y1="286" x2="258" y2="270" stroke="#29463E" strokeWidth="2" />
          <circle cx="258" cy="267" r="4.5" fill="#E46458" />

          {/* Right bank */}
          <rect x="890" y="286" width="560" height="14" rx="2" fill="#B0937D" />
          <path d="M936 286 Q940 266 946 286 M970 286 Q974 270 980 286 M1270 286 Q1274 268 1280 286" fill="#8AB2A0" />
          {/* Tiny coral flower on right bank */}
          <line x1="956" y1="286" x2="956" y2="269" stroke="#29463E" strokeWidth="2" />
          <circle cx="956" cy="266" r="4.5" fill="#E46458" />
        </g>

        {/* Cozy tiny sitting character with fishing rod on left pier edge */}
        <g stroke="#29463E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {/* Rod */}
          <line x1="514" y1="274" x2="578" y2="244" />
          <line x1="578" y1="244" x2="578" y2="316" strokeOpacity="0.65" strokeWidth="1.4" />
          {/* Little coral sweater */}
          <rect x="498" y="268" width="16" height="16" rx="4" fill="#E46458" />
          {/* Head */}
          <circle cx="506" cy="259" r="7" fill="#FAFDFC" />
          {/* Tiny bunny ears */}
          <ellipse cx="503" cy="249" rx="2.3" ry="5.5" fill="#FAFDFC" />
          <ellipse cx="509" cy="249" rx="2.3" ry="5.5" fill="#FAFDFC" />
        </g>

        {/* Calm Lakeside Water */}
        <rect x="0" y="300" width="1440" height="60" fill="#B3D0C8" />
        <line x1="0" y1="300" x2="1440" y2="300" stroke="#29463E" strokeWidth="2.5" />

        {/* Subtle water ripples */}
        <g stroke="#F6FAF8" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
          <line x1="180" y1="318" x2="260" y2="318" />
          <line x1="560" y1="316" x2="615" y2="316" />
          <line x1="570" y1="330" x2="598" y2="330" />
          <line x1="760" y1="324" x2="840" y2="324" />
          <line x1="1080" y1="320" x2="1150" y2="320" />
          <line x1="1260" y1="336" x2="1325" y2="336" />
        </g>
      </svg>
    </div>
  );
};
