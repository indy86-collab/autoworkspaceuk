"use client";

import { Analytics } from "@vercel/analytics/next";
import type { BeforeSend } from "@vercel/analytics";

const scrubEventUrl: BeforeSend = (event) =>
  event.type === "event" || /\/browse\/?(?:[?#]|$)/.test(event.url) ? { ...event, url: event.url.split(/[?#]/, 1)[0] } : event;

export function SiteAnalytics() {
  return <Analytics beforeSend={scrubEventUrl} />;
}
