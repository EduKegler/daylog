import { prefersReducedMotion } from "./motion";

type Options = {
  input: HTMLInputElement;
  title: string;
  announcement: string;
};

/**
 * Shows the page giving way to the app: the mark, the name and the task that
 * was typed travel to their place there. The transition's timing is in
 * globals.css.
 *
 * Resolves when the app may replace the page. With a transition, that's once
 * the browser has taken its picture of the page.
 */
export function handOver({ input, title, announcement }: Options): Promise<void> {
  const announce = prepareAnnouncement(announcement);
  const appIsHere = () => !input.isConnected && document.querySelector(FIRST_LIST) !== null;

  if (prefersReducedMotion() || !document.startViewTransition) {
    void until(appIsHere).then(announce);
    return Promise.resolve();
  }

  const named: (HTMLElement | SVGElement)[] = [];
  function name(element: HTMLElement | SVGElement | null | undefined, as: string) {
    if (!element) return;
    element.style.viewTransitionName = as;
    named.push(element);
  }

  name(document.querySelector<SVGElement>("[data-hand-over=mark]"), "mark");
  name(document.querySelector<HTMLElement>("[data-hand-over=name]"), "name");
  const typed = drawTypedText(input, title);
  if (typed.fits) name(typed.text, "first-task");

  return new Promise((mayReplace) => {
    const transition = document.startViewTransition(async () => {
      mayReplace();
      if (!(await until(appIsHere))) return;
      window.scrollTo(0, 0);
      name(document.querySelector<SVGElement>("main header svg"), "mark");
      name(document.querySelector<HTMLElement>("main header h1"), "name");
      if (typed.fits) name(findTask(title), "first-task");
    });

    // The browser skips the animation in a hidden tab. The app opens anyway.
    transition.ready.catch(() => {});
    void transition.finished.then(() => {
      for (const element of named) element.style.viewTransitionName = "";
      typed.undo();
      void until(appIsHere).then(announce);
    });
  });
}

const FIRST_LIST = "main section h2";

/** Browsers give up on a transition after 4 seconds, so this stops before that. */
async function until(check: () => boolean): Promise<boolean> {
  const deadline = Date.now() + 3000;
  while (!check() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  return check();
}

/**
 * The text of an input can't travel on its own, so a plain copy takes the
 * input's place. A title too long for one line fades with the page instead.
 */
function drawTypedText(input: HTMLInputElement, title: string) {
  const box = document.createElement("div");
  box.className = `${input.className} overflow-hidden whitespace-nowrap`;
  const text = document.createElement("span");
  text.className = "inline-block";
  text.textContent = title;
  box.append(text);
  input.before(box);
  input.hidden = true;

  return {
    text,
    fits: text.offsetWidth <= box.clientWidth,
    undo() {
      box.remove();
      input.hidden = false;
    },
  };
}

function findTask(title: string): HTMLElement | undefined {
  const spans = document.querySelectorAll<HTMLElement>("main section span");
  return [...spans].find((span) => span.textContent === title);
}

/** Moves focus to the first list in the app and tells screen readers what happened. */
function prepareAnnouncement(text: string) {
  // In the page before it has text, so that adding the text gets announced
  const status = document.createElement("p");
  status.role = "status";
  status.className = "sr-only";
  document.body.append(status);

  return (appIsHere: boolean) => {
    if (!appIsHere) return status.remove();
    const heading = document.querySelector<HTMLElement>(FIRST_LIST)!;
    heading.tabIndex = -1;
    heading.style.outline = "none";
    heading.focus({ preventScroll: true });
    status.textContent = text;
    setTimeout(() => status.remove(), 5000);
  };
}
