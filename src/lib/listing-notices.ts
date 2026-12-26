// Dated operator notices are separate from permanent listing restrictions.
const notices: Record<string, { through: string; message: string }> = {
  "vdr-auto-dundee": {
    through: "2027-01-10",
    message: "Operator announces reopening on 11 January 2027 after its holiday closure. Confirm availability before travelling.",
  },
};
export function activeListingNotice(slug: string, now = new Date()): string | null {
  const notice = notices[slug];
  return notice && now.toISOString().slice(0, 10) <= notice.through ? notice.message : null;
}
