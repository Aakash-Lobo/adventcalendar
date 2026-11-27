/**
 * Default English interface text. Creators may override any key through
 * `text:` in calendar.yaml; unknown keys are rejected by validation.
 * `{placeholders}` are filled in by the interface.
 */
export const DEFAULT_UI_TEXT = {
  passwordLabel: "Password",
  signIn: "Open the calendar",
  signInError: "That didn't work. Please try again.",
  skipIntro: "Skip intro",
  openToday: "Open today",
  openedProgress: "{opened} of {total} opened",
  nextUnlock: "Next door opens in {countdown}",
  seasonComplete: "Every door is open. Merry Christmas.",
  beforeSeason: "The calendar opens in {countdown}",
  lockedDay: "Day {day} opens on {date}",
  waitForGift: "This gift is still being wrapped. Please wait just a little longer.",
  backToCalendar: "Back to calendar",
  hint: "Hint",
  skipToMessage: "Skip to message",
  replay: "Play again",
  notSaved: "Not saved yet",
  retry: "Try again",
  loading: "Opening…",
  connectionLost: "Can't reach the calendar right now. Trying again…",
  sessionExpired: "Your session has ended.",
  signInAgain: "Sign in again",
  noDays: "No days have been set up yet.",
  dayLabel: "Day {day}",
  stateLocked: "locked",
  stateWaiting: "not ready yet",
  stateAvailable: "ready to open",
  stateOpened: "opened",
  signOut: "Sign out",
  signOutEverywhere: "Sign out everywhere",
  music: "Music",
  soundEffects: "Sound effects",
  muteAll: "Mute all",
} as const;

export type UiTextKey = keyof typeof DEFAULT_UI_TEXT;
export const UI_TEXT_KEYS = Object.keys(DEFAULT_UI_TEXT) as UiTextKey[];
