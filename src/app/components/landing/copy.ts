import { GUEST_QUOTAS, GUEST_SESSION_TTL_DAYS } from "@/lib/guest/constants";

/** Every word on the landing page, in the order it appears. Edit it here. */
export const copy = {
  meta: {
    title: "Daylog: daily task list with recurring tasks and history",
    description:
      "Write down today's tasks and look back at past days. Recurring tasks come back on their own. It's free, and you can start without an account.",
  },

  name: "Daylog",
  signIn: "Sign in",

  // The label under the date, from the top of the page to the end
  stages: {
    start: "Today",
    morning: "Morning",
    evening: "Evening",
    nextMorning: "The next morning",
    threeDaysLater: "Three days later",
    end: "Today",
  },

  hero: {
    title: "A daily task list that remembers your days.",
    lede: "Write down what you need to do today. Recurring tasks come back on their own, and you can look back at past days.",
    note: `It's free, and you don't need an account. Without one, your list is tied to this browser and expires ${GUEST_SESSION_TTL_DAYS} days after you add your first task.`,
  },

  form: {
    label: "New task for today",
    placeholder: "What do you need to do?",
    submit: "Add",
    added: (title: string) => `Task added: ${title}. This is your list for today.`,
    errors: {
      empty: "Type a task first.",
      failed: "Your task wasn't added. Try again in a moment.",
      limit: `That's ${GUEST_QUOTAS.dailyTasksPerDay} tasks in a day, the most you can add without an account. Sign in to add more.`,
      cookies: "Your browser is blocking cookies, and Daylog needs one to find your list again.",
      notOpened: "Your task was added, but the list didn't open. Reload the page to see it.",
    },
  },

  day: {
    title: "Check things off as the day goes on.",
    text: "A task moves from Pending to Completed when you check it off. Some days one of them stays unchecked. It's usually the dentist.",
    caption: "An example day",
  },

  nextMorning: {
    title: "The next morning, your list is already started.",
    text: "Recurring tasks come back unchecked on the days they're due. They can repeat every day, on weekdays, on the days of the week you pick or on dates of the month. Anything else you left undone moves to today, marked with the date it came from.",
    caption: "The same example, one day later",
  },

  history: {
    // The weekday goes between the two. `fallback` is what shows without JavaScript.
    title: { before: "What did I do on ", fallback: "that day", after: "?" },
    text: "Open a day in History to see which tasks you finished and which you didn't.",
    caption: "History in the same example, three days later",
  },

  end: { title: "And today?" },

  // The words of the app's own lists. Change them only if the app changes.
  list: {
    pending: "Pending",
    completed: "Completed",
  },

  // Dates that show without JavaScript, when the visitor's day isn't known
  days: {
    twoDaysAfter: "Yesterday",
    oneDayAfter: "Two days ago",
    exampleDay: "Three days ago",
  },

  // Only screen readers get these, except the two dates in `carriedFrom` and `originallyOn`
  labels: {
    complete: "Complete task:",
    uncheck: "Uncheck task:",
    recurring: "Recurring task",
    done: "Done:",
    missed: "Not done:",
    moved: "Moved to the next day:",
    carriedFrom: { label: "Carried over from", fallback: "yesterday" },
    originallyOn: { label: "Originally on", fallback: "the day before" },
  },

  tasks: {
    dog: "Walk the dog",
    lease: "Send Marta the lease",
    guitar: "Practice guitar, 20 minutes",
    dentist: "Book the dentist",
    dinner: "Cook for Theo and Ines",
    tap: "Fix the kitchen tap",
    dad: "Call Dad back",
  },
} as const;
