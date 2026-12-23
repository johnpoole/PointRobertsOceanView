// Point Roberts keeps its own clock whoever is looking. The hour on the slider,
// the date in the box and both in a link are the peninsula's, so a link sent to
// Calgary or Berlin opens on the same light it was sent from.

// Washington's zone and not Vancouver's. British Columbia stopped changing its
// clocks in 2026, so from November to March the point is an hour behind it.
export const ZONE = "America/Los_Angeles";

const FIELDS = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
  hour: "numeric", minute: "numeric", second: "numeric",
});

// What the clock and the calendar on the wall there read at a moment. month is 1 to 12.
export function wallClock(when) {
  const at = {};
  for (const { type, value } of FIELDS.formatToParts(when)) at[type] = Number(value);
  return { year: at.year, month: at.month, day: at.day,
           hour: at.hour, minute: at.minute, second: at.second };
}

const asUTC = (w) => Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);

// The moment the wall there reads this. hours may carry a fraction, and day may
// run past either end of its month.
export function momentAt(year, month, day, hours = 0) {
  const want = Date.UTC(year, month - 1, day) + Math.round(hours * 3600000);
  // How far the zone stands off UTC depends on the moment, which is what is
  // being found. The second pass settles it on either side of a clock change.
  let at = want;
  for (let i = 0; i < 2; i++) {
    const whole = Math.floor(at / 1000) * 1000;
    at = want - (asUTC(wallClock(new Date(whole))) - whole);
  }
  return new Date(at);
}
