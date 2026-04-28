"use client";

import * as React from "react";
import { useHarvester } from "./HarvesterContext";

const STEPS = [
  { n: 1, label: "Load sitemap" },
  { n: 2, label: "Filter pages" },
  { n: 3, label: "Map fields" },
  { n: 4, label: "Verify" },
  { n: 5, label: "Harvest" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { step } = useHarvester();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", fontFamily: "'DM Sans', system-ui, sans-serif", background: "#f5f5f3", color: "#1a1a18" }}>

      {/* ── Light top nav — white with bottom border ── */}
      <header style={{
        background: "#ffffff",
        borderBottom: "1px solid #e0e0da",
        height: 48,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        flexShrink: 0,
      }}>

        {/* Logo — left */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* 2×2 grid icon */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2, width: 22, height: 22, padding: 3, background: "#1d4ed8", borderRadius: 5 }}>
            <span style={{ background: "#fff", borderRadius: 1, display: "block" }} />
            <span style={{ background: "rgba(255,255,255,0.55)", borderRadius: 1, display: "block" }} />
            <span style={{ background: "rgba(255,255,255,0.55)", borderRadius: 1, display: "block" }} />
            <span style={{ background: "rgba(255,255,255,0.25)", borderRadius: 1, display: "block" }} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1a18", letterSpacing: "-0.01em" }}>Content Studio</span>
          <span style={{ fontSize: 12, fontWeight: 400, color: "#9f9f97" }}>Harvester</span>
        </div>

        {/* Stepper — right */}
        <nav aria-label="Workflow steps" style={{ display: "flex", alignItems: "center" }}>
          {STEPS.map((s, idx) => {
            const active = step === s.n;
            const done   = step > s.n;

            return (
              <React.Fragment key={s.n}>
                {/* Connector line between steps */}
                {idx > 0 && (
                  <div style={{ width: 28, height: 1, background: "#e0e0da", margin: "0 0px" }} aria-hidden />
                )}

                {/* Step pill */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "3px 8px",
                  borderRadius: 20,
                  background: active ? "#eff4ff" : "transparent",
                }}>
                  {/* Circle indicator */}
                  <div style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    fontWeight: 700,
                    flexShrink: 0,
                    background: active ? "#1d4ed8" : done ? "#16a34a" : "transparent",
                    border: active || done ? "none" : "1.5px solid #c8c8c2",
                    color: active || done ? "#fff" : "#9f9f97",
                  }}>
                    {done ? "✓" : s.n}
                  </div>

                  {/* Label — only show for active + adjacent steps, hide on small labels */}
                  <span style={{
                    fontSize: 12,
                    fontWeight: active ? 600 : 400,
                    color: active ? "#1d4ed8" : done ? "#6b6b65" : "#9f9f97",
                    whiteSpace: "nowrap",
                  }}>
                    {s.label}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </nav>
      </header>

      {/* ── Page content ── */}
      <main style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "32px 32px 56px" }}>
        {children}
      </main>
    </div>
  );
}
