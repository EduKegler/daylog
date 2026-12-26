"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createTaskAction } from "@/app/actions";
import { dailyTasksQuery } from "@/lib/queries/daily";
import { GUEST_DAILY_LIMIT_ERROR } from "@/lib/guest/constants";
import type { ActionResult } from "@/lib/tasks/actions";
import { preloadDashboard } from "../home-views";
import { copy } from "./copy";
import { dayKey } from "./dates";
import { handOver } from "./hand-over";

const { form: text } = copy;

type State = { title: string; error?: string };

/**
 * The field for the first task. When the task is saved the server answers "/"
 * with the app instead of this page, so there's nothing to switch here.
 */
export function TaskStarter({ maxLength, note }: { maxLength: number; note?: string }) {
  const id = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);

  const [state, submit, isPending] = useActionState<State, FormData>(start, { title: "" });
  const [dismissed, setDismissed] = useState<State>();
  const error = state === dismissed ? undefined : state.error;

  useEffect(() => {
    if (state.error) input.current?.focus();
  }, [state]);

  async function start(_previous: State, formData: FormData): Promise<State> {
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return { title, error: text.errors.empty };
    if (!navigator.cookieEnabled) return { title, error: text.errors.cookies };

    const task = new FormData();
    task.set("title", title);
    task.set("scheduledDate", dayKey());
    const result = await createTaskAction(task).catch(() => null);
    if (!result?.success) return { title, error: explain(result) };

    // Everything the app needs to open with the task already on the list. React
    // holds the new page until this action ends.
    router.refresh();
    await queryClient.prefetchQuery({ ...dailyTasksQuery, staleTime: 0 });
    await handOver({ input: input.current!, title, announcement: text.added(title) });

    // Only shows if this page is still here
    return { title, error: text.errors.notOpened };
  }

  return (
    <form action={submit} noValidate className="mt-8 min-[60rem]:mt-11">
      <div className="flex items-center gap-3 border-b-2 border-stone-900 transition-colors duration-200 focus-within:border-accent max-[22rem]:gap-1.5">
        <span className="flex-none text-2xl leading-none text-accent" aria-hidden="true">
          +
        </span>
        <label htmlFor={`${id}-title`} className="sr-only">
          {text.label}
        </label>
        <input
          ref={input}
          id={`${id}-title`}
          name="title"
          type="text"
          maxLength={maxLength}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={text.placeholder}
          defaultValue={state.title}
          readOnly={isPending}
          onFocus={() => void preloadDashboard().catch(() => {})}
          onInput={() => setDismissed(state)}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-error ${id}-note` : `${id}-error`}
          className="min-w-0 flex-1 border-0 bg-transparent py-3.5 text-xl leading-[1.4] outline-none placeholder:text-stone-600 max-[22rem]:text-base min-[60rem]:py-4 min-[60rem]:text-2xl min-[60rem]:leading-[1.4]"
        />
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 flex-none rounded-md bg-accent px-5 text-subtext font-medium text-white transition-colors duration-200 hover:bg-accent-hover disabled:opacity-50 max-[22rem]:px-2.5"
        >
          {text.submit}
        </button>
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2.5 text-subtext text-red-700 empty:hidden">
        {error}
      </p>
      {note && (
        <p id={`${id}-note`} className="mt-3.5 max-w-[33rem] text-subtext text-pretty text-stone-600 min-[60rem]:max-w-none">
          {note}
        </p>
      )}
    </form>
  );
}

function explain(result: ActionResult | null): string {
  if (result?.errors?._form === GUEST_DAILY_LIMIT_ERROR) return text.errors.limit;
  return result?.errors?.title ?? text.errors.failed;
}
