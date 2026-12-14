"use client";

import { track } from "@vercel/analytics";
import type { ComponentProps, MouseEvent } from "react";

type ContactAction = "call" | "email" | "booking_link" | "website";

type Props = Pick<ComponentProps<"a">, "children" | "className" | "href" | "rel" | "target"> & {
  listingSlug: string;
  action: ContactAction;
};

export function ListingContactLink({ listingSlug, action, ...props }: Props) {
  function recordClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented) return;
    track("listing_contact_click", { listing_slug: listingSlug, action });
  }

  return (
    <a
      {...props}
      onClick={recordClick}
      onAuxClick={(event) => {
        if (event.button === 1) recordClick(event);
      }}
    />
  );
}
