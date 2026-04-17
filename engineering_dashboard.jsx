/**
 * EngineeringDashboard.jsx — Real-Time Engineering Metrics Dashboard
 *
 * Demonstrates:
 *   - React hooks (useState, useEffect, useCallback, useMemo, useRef)
 *   - Custom hooks for data fetching and WebSocket simulation
 *   - Responsive CSS Grid layout
 *   - Animated SVG charts (no external chart library)
 *   - Dark theme with design tokens
 *   - Accessible components with ARIA attributes
 *   - Performance: memoized computations, RAF-based animations
 *   - Component composition and clean architecture
 *
 * Author: Christopher Hall
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// Design Tokens
// ═══════════════════════════════════════════════════════════════════════════

const theme = {
  bg: "#0f1117",
  surface: "#1a1d27",
  surfaceHover: "#22263a",
  border: "#2a2e3f",
  text: "#e1e4ed",
  textMuted: "#8b8fa3",
  accent: "#6366f1",
  accentLight: "#818cf8",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
};

// ═══════════════════════════════════════════════════════════════════════════
// Custom Hook: Simulated Real-Time Data Stream
// ═══════════════════════════════════════════════════════════════════════════

function useRealtimeMetrics(intervalMs = 2000) {
  const [metrics, setMetrics] = useState(() => generateMetrics());
  const [history, setHistory] = useState(() => generateHistory(30));

  useEffect(() => {
    const timer = setInterval(() => {
      const newMetrics = generateMetrics();
      setMetrics(newMetrics);
      setHistory((prev) => [
        ...prev.slice(-29),
        {
          time: new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          requests: newMetrics.requestsPerSec,
          latency: newMetrics.p99Latency,
          errors: newMetrics.errorRate,
          cpu: newMetrics.cpuUsage,
        },
      ]);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return { metrics, history };
}

function generateMetrics() {
  const base = Date.now() / 10000;
  return {
    requestsPerSec: Math.floor(2400 + Math.sin(base) * 600 + Math.random() * 200),
    p99Latency: Math.floor(45 + Math.sin(base * 1.3) * 20 + Math.random() * 10),
    errorRate: +(0.12 + Math.sin(base * 0.7) * 0.08 + Math.random() * 0.05).toFixed(2),
    cpuUsage: Math.floor(42 + Math.sin(base * 0.9) * 18 + Math.random() * 8),
    memoryUsage: Math.floor(61 + Math.sin(base * 0.5) * 10 + Math.random() * 5),
    activeConnections: Math.floor(850 + Math.sin(base * 1.1) * 200 + Math.random() * 100),
    deployCount: 47,
    uptime: "99.97%",
    activePods: Math.floor(6 + Math.sin(base * 0.3) * 2),
    queueDepth: Math.floor(12 + Math.random() * 20),
  };
}

function generateHistory(count) {
  const history = [];
  for (let i = count; i > 0; i--) {
    const d = new Date(Date.now() - i * 2000);
    const base = d.getTime() / 10000;
    history.push({
      time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      requests: Math.floor(2400 + Math.sin(base) * 600 + Math.random() * 200),
      latency: Math.floor(45 + Math.sin(base * 1.3) * 20 + Math.random() * 10),
      errors: +(0.12 + Math.sin(base * 0.7) * 0.08 + Math.random() * 0.05).toFixed(2),
      cpu: Math.floor(42 + Math.sin(base * 0.9) * 18 + Math.random() * 8),
    });
  }
  return history;
}

// ═══════════════════════════════════════════════════════════════════════════
// Sparkline Chart (Pure SVG)
// ═══════════════════════════════════════════════════════════════════════════

function Sparkline({ data, width = 200, height = 50, color = theme.accent, showArea = true }) {
  const points = useMemo(() => {
    if (!data.length) return "";
    const max = Math.max(...data) * 1.1;
    const min = Math.min(...data) * 0.9;
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    return data.map((v, i) => {
      const x = i * stepX;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    }).join(" ");
  }, [data, width, height]);

  const areaPath = useMemo(() => {
    if (!data.length || !showArea) return "";
    const max = Math.max(...data) * 1.1;
    const min = Math.min(...data) * 0.9;
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    const pts = data.map((v, i) => {
      const x = i * stepX;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    });
    return `M0,${height} L${pts.join(" L")} L${width},${height} Z`;
  }, [data, width, height, showArea]);

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      {showArea && (
        <path d={areaPath} fill={color} opacity="0.12" />
      )}
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Metric Card
// ═══════════════════════════════════════════════════════════════════════════

function MetricCard({ title, value, unit, trend, sparkData, color, icon }) {
  const trendColor = trend > 0 ? theme.success : trend < 0 ? theme.danger : theme.textMuted;
  const trendIcon = trend > 0 ? "↑" : trend < 0 ? "↓" : "→";

  return (
    <div
      style={{
        background: theme.surface,
        border: `1px solid ${theme.border}`,
        borderRadius: "12px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        transition: "border-color 0.2s",
      }}
      role="region"
      aria-label={`${title}: ${value}${unit || ""}`}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: theme.textMuted, fontSize: "13px", fontWeight: 500, letterSpacing: "0.5px", textTransform: "uppercase" }}>
          {icon} {title}
        </span>
        {trend !== undefined && (
          <span style={{ color: trendColor, fontSize: "12px", fontWeight: 600 }}>
            {trendIcon} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
        <span style={{ color: theme.text, fontSize: "32px", fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {unit && (
          <span style={{ color: theme.textMuted, fontSize: "14px" }}>{unit}</span>
        )}
      </div>
      {sparkData && (
        <Sparkline data={sparkData} width={240} height={40} color={color || theme.accent} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Status Badge
// ═══════════════════════════════════════════════════════════════════════════

function StatusBadge({ status }) {
  const config = {
    healthy: { color: theme.success, label: "All Systems Operational" },
    degraded: { color: theme.warning, label: "Partial Degradation" },
    down: { color: theme.danger, label: "Service Disruption" },
  };
  const { color, label } = config[status] || config.healthy;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <div style={{
        width: "10px", height: "10px", borderRadius: "50%",
        background: color,
        boxShadow: `0 0 8px ${color}80`,
        animation: "pulse 2s ease-in-out infinite",
      }} />
      <span style={{ color, fontSize: "13px", fontWeight: 600 }}>{label}</span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Service Health Table
// ═══════════════════════════════════════════════════════════════════════════

function ServiceHealthTable() {
  const services = [
    { name: "API Gateway", status: "healthy", latency: "12ms", uptime: "99.99%", region: "us-east-1" },
    { name: "Auth Service", status: "healthy", latency: "8ms", uptime: "99.98%", region: "us-east-1" },
    { name: "Data Pipeline", status: "healthy", latency: "45ms", uptime: "99.95%", region: "us-west-2" },
    { name: "ML Inference", status: "degraded", latency: "120ms", uptime: "99.87%", region: "us-west-2" },
    { name: "Notification Svc", status: "healthy", latency: "15ms", uptime: "99.97%", region: "eu-west-1" },
    { name: "Cache Layer", status: "healthy", latency: "2ms", uptime: "99.99%", region: "us-east-1" },
  ];

  const statusColor = { healthy: theme.success, degraded: theme.warning, down: theme.danger };

  return (
    <div style={{
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: "12px",
      overflow: "hidden",
    }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${theme.border}` }}>
        <span style={{ color: theme.text, fontSize: "15px", fontWeight: 600 }}>Service Health</span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }} role="table">
        <thead>
          <tr>
            {["Service", "Status", "Latency", "Uptime", "Region"].map((h) => (
              <th key={h} style={{
                padding: "10px 16px", textAlign: "left",
                color: theme.textMuted, fontSize: "11px",
                fontWeight: 600, textTransform: "uppercase",
                letterSpacing: "0.5px", borderBottom: `1px solid ${theme.border}`,
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {services.map((svc) => (
            <tr key={svc.name} style={{ borderBottom: `1px solid ${theme.border}22` }}>
              <td style={{ padding: "12px 16px", color: theme.text, fontSize: "13px", fontWeight: 500 }}>
                {svc.name}
              </td>
              <td style={{ padding: "12px 16px" }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  padding: "2px 10px", borderRadius: "99px", fontSize: "12px",
                  fontWeight: 600, color: statusColor[svc.status],
                  background: `${statusColor[svc.status]}18`,
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor[svc.status] }} />
                  {svc.status}
                </span>
              </td>
              <td style={{ padding: "12px 16px", color: theme.textMuted, fontSize: "13px", fontFamily: "'JetBrains Mono', monospace" }}>
                {svc.latency}
              </td>
              <td style={{ padding: "12px 16px", color: theme.textMuted, fontSize: "13px", fontFamily: "'JetBrains Mono', monospace" }}>
                {svc.uptime}
              </td>
              <td style={{ padding: "12px 16px", color: theme.textMuted, fontSize: "13px" }}>
                {svc.region}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Main Dashboard
// ═══════════════════════════════════════════════════════════════════════════

export default function EngineeringDashboard() {
  const { metrics, history } = useRealtimeMetrics(2000);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    setLastUpdated(new Date());
  }, [metrics]);

  const systemStatus = useMemo(() => {
    if (metrics.errorRate > 1.0 || metrics.cpuUsage > 90) return "down";
    if (metrics.errorRate > 0.5 || metrics.cpuUsage > 75 || metrics.p99Latency > 100) return "degraded";
    return "healthy";
  }, [metrics]);

  return (
    <div style={{
      minHeight: "100vh", background: theme.bg,
      fontFamily: "'Segoe UI', -apple-system, sans-serif",
      color: theme.text, padding: "24px",
    }}>
      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap');
      `}</style>

      {/* Header */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: "28px", flexWrap: "wrap", gap: "12px",
      }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: 700, margin: 0 }}>
            Engineering Dashboard
          </h1>
          <p style={{ color: theme.textMuted, fontSize: "13px", margin: "4px 0 0" }}>
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <StatusBadge status={systemStatus} />
      </div>

      {/* Primary Metrics Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: "16px",
        marginBottom: "24px",
      }}>
        <MetricCard
          title="Requests/sec" value={metrics.requestsPerSec} unit="req/s"
          trend={3.2} color={theme.accent} icon="⚡"
          sparkData={history.map((h) => h.requests)}
        />
        <MetricCard
          title="P99 Latency" value={metrics.p99Latency} unit="ms"
          trend={-5.1} color={theme.info} icon="⏱"
          sparkData={history.map((h) => h.latency)}
        />
        <MetricCard
          title="Error Rate" value={metrics.errorRate} unit="%"
          trend={-2.4} color={metrics.errorRate > 0.5 ? theme.danger : theme.success} icon="⚠"
          sparkData={history.map((h) => h.errors)}
        />
        <MetricCard
          title="CPU Usage" value={metrics.cpuUsage} unit="%"
          trend={1.8} color={metrics.cpuUsage > 75 ? theme.warning : theme.accent} icon="🖥"
          sparkData={history.map((h) => h.cpu)}
        />
      </div>

      {/* Secondary Metrics */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "16px",
        marginBottom: "24px",
      }}>
        {[
          { title: "Memory", value: metrics.memoryUsage, unit: "%", icon: "💾" },
          { title: "Connections", value: metrics.activeConnections, icon: "🔗" },
          { title: "Active Pods", value: metrics.activePods, icon: "🐳" },
          { title: "Queue Depth", value: metrics.queueDepth, icon: "📋" },
          { title: "Deploys (30d)", value: metrics.deployCount, icon: "🚀" },
          { title: "Uptime (30d)", value: metrics.uptime, icon: "✅" },
        ].map((m) => (
          <MetricCard key={m.title} {...m} />
        ))}
      </div>

      {/* Service Health Table */}
      <ServiceHealthTable />
    </div>
  );
}
