"use client";

import { useState } from "react";
import { useDailyTasks } from "@/lib/queries/daily";
import { computeDayStats } from "@/lib/stats/day-stats";
import { useHydrated } from "@/lib/use-hydrated";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DaySummary } from "./day-summary";
import { TaskList } from "./task-list";
import { TaskForm } from "./task-form/task-form";
import { EmptyState } from "./empty-state";
import { AllClearIllustration, NoCompletedIllustration } from "./empty-state-illustrations";

function NewTaskButton() {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 w-full py-3.5 text-subtext text-muted bg-transparent border-0 border-b border-border transition-colors duration-200 hover:text-accent"
      >
        <span className="text-icon leading-none">+</span>
        New task
      </button>
    );
  }

  return (
    <TaskForm
      mode="create"
      defaultTaskType="one-time"
      onSuccess={() => setIsOpen(false)}
      onCancel={() => setIsOpen(false)}
    />
  );
}

export function DashboardContent() {
  const { data, isLoading } = useDailyTasks();
  const hydrated = useHydrated();

  // The server always sends the skeleton. The tasks can arrive before React takes
  // it over, and then they have to wait for it.
  if (!hydrated || isLoading || !data) {
    return <DashboardSkeleton />;
  }

  const pending = data.tasks.filter((t) => t.status === "PENDING");
  const completed = data.tasks.filter((t) => t.status === "COMPLETED");
  const stats = computeDayStats(data.tasks);

  return (
    <>
      <DaySummary stats={stats} />

      <div>
        <TaskList
          title="Pending"
          tasks={pending}
          emptyMessage={
            completed.length > 0 ? (
              <EmptyState
                illustration={<AllClearIllustration />}
                title="All clear!"
                description="You've completed all your tasks for today."
              />
            ) : (
              <EmptyState title="No tasks for today yet." />
            )
          }
        />

        <NewTaskButton />

        <TaskList
          title="Completed"
          tasks={completed}
          emptyMessage={
            <EmptyState
              illustration={<NoCompletedIllustration />}
              title="Nothing completed yet"
              description="Completed tasks will appear here as you check them off."
            />
          }
        />
      </div>
    </>
  );
}
