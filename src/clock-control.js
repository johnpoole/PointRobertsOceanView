// The two controls that move the scene clock, and what a past day costs.
//
// clock.js owns the offset itself and everything that reads it. This owns the
// hour and the day the reader chooses, the labels, and the rule about what
// cannot be shown once the page is standing on a day that has gone.
//
// They are kept apart because the slider is ±12 hours and a date three months
// back is two thousand of them, which would peg the thumb at one end and never
// come off it. The two add up.

import { setOffsetHours, sceneNow } from "./clock.js";
import { momentAt, wallClock } from "./peninsula-time.js";

// What cannot be rewound. The club's sheet shows today and nothing else. Ships
// and aircraft are replayed from what the server has written down.
export const GONE_ON_A_PAST_DAY =
  "No golfers on a past day. The ships and aircraft go back to 13 September 2026.";

// The record has holes. Ships and aircraft are written down only while their
// feeds are delivering, and the aircraft went unwritten for weeks at a time in
// the autumn of 2026. A hole draws an empty sea or sky, and so does an empty one.
export function notRecorded(ships, aircraft) {
  if (ships && aircraft) return "No ships or aircraft were recorded at this hour.";
  if (ships) return "No ships were recorded at this hour.";
  if (aircraft) return "No aircraft were recorded at this hour.";
  return "";
}

// What the note under the scene says, or nothing. unrecorded is the sentence
// notRecorded gave, or the empty string.
export function noteFor(past, unrecorded) {
  return [past ? GONE_ON_A_PAST_DAY : "", unrecorded]
    .filter(Boolean).join(" ");
}

// Midnight to midnight on the calendar, so dragging the sun across midnight
// does not quietly change the day under the date box.
export function daysBetween(then, now) {
  const day = (when) => {
    const w = wallClock(when);
    return Date.UTC(w.year, w.month - 1, w.day) / 86400000;
  };
  return day(then) - day(now);
}

// Where the two controls put the scene. The days are days on the calendar and not
// twenty-four hours each, so the hour on the slider is the hour in the scene on
// the far side of a clock change too.
export function sceneMoment(hourShift, dayShift, now = new Date()) {
  const slider = new Date(now.getTime() + hourShift * 3600000);
  if (!dayShift) return slider;
  const w = wallClock(slider);
  return momentAt(w.year, w.month, w.day + dayShift,
    w.hour + w.minute / 60 + (w.second + slider.getMilliseconds() / 1000) / 3600);
}

// Which day the scene stands on against today: 0 today, -1 yesterday. Both
// controls count. The slider is twelve hours either way, so before noon it
// reaches back into last night on its own, and that is a past day as much as
// one picked in the date box is.
export function sceneDay(hourShift, dayShift, now = new Date()) {
  return daysBetween(sceneMoment(hourShift, dayShift, now), now);
}

// What the two controls hold once a date has been picked, so that the scene
// stands on that date at the hour the slider already shows.
//
// The days are counted from where the slider alone has the clock, not from now.
// Counted from now, a slider that had carried the hour over midnight left every
// picked date a day off, and the box wrote back a different date from the one
// just chosen.
//
// Nothing goes forward, so a date ahead of where the slider has the clock has
// no day shift that reaches it. That is today, picked while the slider is back
// in last night. The one way to stand on today from there is to let go of the
// hours, which is what "now" does.
export function shiftsForDate(picked, hourShift, now = new Date()) {
  const slider = new Date(now.getTime() + hourShift * 3600000);
  const days = daysBetween(picked, slider);
  if (days > 0) return { hourShift: 0, dayShift: 0 };
  return { hourShift, dayShift: days };
}

export function asDateValue(when) {
  const w = wallClock(when);
  return `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
}

// What the label beside the slider reads. "now" when the page is standing on
// the real clock; the hour and how far it has been dragged when only the hour
// has moved; and just the hour once a day has been chosen, because "14:20
// (-1823h)" tells nobody anything.
export function clockLabel(when, hourShift, dayShift) {
  const w = wallClock(when);
  const hhmm = `${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
  if (hourShift === 0 && dayShift === 0) return "now";
  if (dayShift !== 0) return hhmm;
  const mins = Math.round(hourShift * 60);
  const away = Math.abs(mins);
  return `${hhmm} (${mins > 0 ? "+" : "-"}${Math.floor(away / 60)}h`
    + `${String(away % 60).padStart(2, "0")})`;
}

// #hour=14 opens at two in the afternoon, as an offset from now, so the slider
// and the link say the same thing and a share carries it.
export function hourFromHash(hash, now = new Date()) {
  const m = /(?:^#|&)hour=(-?\d+(?:\.\d+)?)/.exec(String(hash || ""));
  if (!m) return null;
  const want = Number(m[1]);
  if (!Number.isFinite(want) || want < 0 || want >= 24) return null;
  // Not rounded to the slider's minute: hour=14 should put the sun at two
  // o'clock, not six minutes short of it. The thumb snaps, the clock does not.
  const w = wallClock(now);
  return want - (w.hour + w.minute / 60);
}

// #day=2026-11-19 opens on that date, as whole days back from today. With
// #hour= beside it the scene stands on that date at that hour, because the hour
// alone always lands on today.
//
// A day that is not a date on the calendar, or one that has not come yet, is
// refused: nothing here goes forward.
export function dayFromHash(hash, now = new Date()) {
  const m = /(?:^#|&)day=(\d{4})-(\d{2})-(\d{2})(?:&|$)/.exec(String(hash || ""));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = momentAt(y, mo, d);
  // The 31st of February comes back as the 3rd of March.
  const back = wallClock(day);
  if (back.year !== y || back.month !== mo || back.day !== d) return null;
  const days = daysBetween(day, now);
  return days > 0 ? null : days;
}

export class ClockControl {
  // onChange runs after every move, for everything that reads the clock.
  constructor({ onChange }) {
    this.range = document.getElementById("clock-range");
    this.value = document.getElementById("clock-value");
    this.date = document.getElementById("clock-date");
    this.note = document.getElementById("past-note");
    this.onChange = onChange;

    this.hourShift = 0;    // what the slider holds, in hours
    this.dayShift = 0;     // whole days back. Never above zero.
    this.unrecorded = "";  // what was not written down at the hour the clock is back at

    this.range.addEventListener("input",
      () => this.setHour(Number(this.range.value) / 60));
    this.date.addEventListener("change", () => {
      // A box that has been emptied is asking for today.
      const [y, m, d] = (this.date.value || asDateValue(new Date())).split("-").map(Number);
      this.pickDate(momentAt(y, m, d));
    });
    document.getElementById("clock-now").addEventListener("click", () => {
      this.dayShift = 0;
      this.setHour(0);
    });
  }

  // Whether the scene stands on a day before today, by either control.
  get past() {
    return sceneDay(this.hourShift, this.dayShift) < 0;
  }

  // The hour within the day. Everything that moves the sun comes through here:
  // the slider, the novel's route, and #hour= in a link.
  setHour(hours) {
    this.hourShift = hours;
    this.apply();
  }

  // Told from outside, because only the record knows, and it is fetched after
  // the clock has moved.
  setUnrecorded(unrecorded) {
    if (unrecorded === this.unrecorded) return;
    this.unrecorded = unrecorded;
    this.showNote();
  }

  showNote() {
    const text = noteFor(this.past, this.unrecorded);
    this.note.textContent = text;
    this.note.classList.toggle("hidden", !text);
  }

  // Both at once, for a link that names a day and an hour.
  setShifts(hours, days) {
    this.dayShift = days;
    this.setHour(hours);
  }

  // Stand the scene on a calendar date, at the hour the slider shows. Nothing
  // forward: a past day can be looked up and a future one cannot.
  pickDate(picked) {
    const to = shiftsForDate(picked, this.hourShift);
    this.hourShift = to.hourShift;
    this.dayShift = to.dayShift;
    this.apply();
  }

  // How far back the date may go. The oldest month anything on this page can
  // say a true thing about is the oldest the crossing figures reach.
  setOldest(month) {
    this.date.max = asDateValue(new Date());
    if (month) this.date.min = `${month}-01`;
  }

  apply() {
    const now = new Date();
    setOffsetHours(this.dayShift
      ? (sceneMoment(this.hourShift, this.dayShift, now) - now) / 3600000 : this.hourShift);
    // The slider counts minutes. #hour= lands on any offset at all, so the
    // thumb snaps to the nearest minute and the clock does not.
    this.range.value = String(Math.round(this.hourShift * 60));
    const when = sceneNow();
    this.value.textContent = clockLabel(when, this.hourShift, this.dayShift);
    this.date.value = asDateValue(when);

    this.showNote();
    this.onChange();
  }
}
