"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { dailyTasksQuery } from "@/lib/queries/daily";
import { DashboardSkeleton } from "./dashboard-skeleton";

// "/" shows one of these two. Next puts everything a page imports in the same
// bundle, so each one is loaded on its own to keep the other's code out.
// Keep the import() inside dynamic(): that's how Next knows to announce the
// files in the HTML. Without it they start loading only after everything else.

export const LandingPage = dynamic(() =>
  import("./landing/landing-page").then((m) => m.LandingPage),
);

const LazyDashboard = dynamic(
  () => import("./dashboard-content").then((m) => m.DashboardContent),
  { loading: DashboardSkeleton },
);

let Loaded: React.ComponentType | undefined;

/** Loads the app's code ahead of time, so it can open without going through the skeleton. */
export async function preloadDashboard(): Promise<void> {
  Loaded = (await import("./dashboard-content")).DashboardContent;
}

export function DashboardContent() {
  const queryClient = useQueryClient();

  // Asks for the tasks while the code is still loading, instead of one after the other
  useEffect(() => {
    void queryClient.prefetchQuery(dailyTasksQuery);
  }, [queryClient]);

  return Loaded ? <Loaded /> : <LazyDashboard />;
}
