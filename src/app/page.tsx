import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DaylogIcon } from "./components/daylog-icon";
import { Text } from "./components/text";
import { getOptionalUser } from "@/lib/auth/session";
import { getUserLocalDate } from "@/lib/tasks/generation";
import { formatLongDate } from "@/lib/dates/format";
import { GUEST_TIMEZONE_COOKIE, DEFAULT_TIMEZONE } from "@/lib/guest/constants";
import { NavMenu } from "./components/nav-menu";
import { DashboardContent, LandingPage } from "./components/home-views";
import { copy } from "./components/landing/copy";
import { structuredData, toJsonLd } from "./components/landing/structured-data";
import { hasGuestList } from "@/lib/guest/list";
import { FIELD_LIMITS } from "@/lib/tasks/validation";

export const metadata: Metadata = {
  title: { absolute: copy.meta.title },
  description: copy.meta.description,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const user = await getOptionalUser();
  if (!user && !(await hasGuestList())) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
        />
        <LandingPage titleLimit={FIELD_LIMITS.title} />
      </>
    );
  }

  let timezone = DEFAULT_TIMEZONE;
  if (user) {
    timezone = user.timezone;
  } else {
    const cookieStore = await cookies();
    timezone = cookieStore.get(GUEST_TIMEZONE_COOKIE)?.value ?? DEFAULT_TIMEZONE;
  }
  const today = getUserLocalDate(timezone);

  return (
    <main className="max-w-[42rem] mx-auto py-8 px-6">
      <header className="mb-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <DaylogIcon size={28} />
            <Text variant="display" className="capitalize">daylog</Text>
          </div>
          <time className="text-subtext text-muted mt-1 block" dateTime={today.toISOString()}>
            {formatLongDate(today)}
          </time>
        </div>
        <NavMenu activePath="/" />
      </header>

      <DashboardContent />
    </main>
  );
}
