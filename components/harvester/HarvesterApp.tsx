"use client";

import { AppShell } from "./AppShell";
import { HarvesterProvider, useHarvester } from "./HarvesterContext";
import { StepFilterPages } from "./StepFilterPages";
import { StepLoadSitemap } from "./StepLoadSitemap";
import { StepMapFields } from "./StepMapFields";

function Body() {
  const { step } = useHarvester();
  if (step === 1) return <StepLoadSitemap />;
  if (step === 2) return <StepFilterPages />;
  return <StepMapFields />;
}

export function HarvesterApp() {
  return (
    <HarvesterProvider>
      <AppShell>
        <Body />
      </AppShell>
    </HarvesterProvider>
  );
}
