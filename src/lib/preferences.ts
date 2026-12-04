/**
 * Display preferences: colour theme and which colour means "up".
 * They live in cookies (readable by the server later) and are mirrored onto <html> as
 * data-theme / data-updown, which globals.css turns into the colour tokens.
 */
export const THEMES = ["dark", "light", "gold"] as const;
export type Theme = (typeof THEMES)[number];

export const UP_DOWN_SCHEMES = ["green-up", "red-up"] as const;
export type UpDownScheme = (typeof UP_DOWN_SCHEMES)[number];

export const PREFERENCES = {
  theme: { cookie: "yj-theme", attribute: "theme", values: THEMES, fallback: "dark" },
  upDown: { cookie: "yj-updown", attribute: "updown", values: UP_DOWN_SCHEMES, fallback: "green-up" },
} as const;

export type PreferenceName = keyof typeof PREFERENCES;
export type PreferenceValue<N extends PreferenceName> = (typeof PREFERENCES)[N]["values"][number];

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Applies a preference to the page right away and remembers it for later visits. */
export function savePreference<N extends PreferenceName>(name: N, value: PreferenceValue<N>): void {
  const { cookie, attribute } = PREFERENCES[name];
  document.documentElement.dataset[attribute] = value;
  document.cookie = `${cookie}=${value}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
}

export function readPreference<N extends PreferenceName>(name: N): PreferenceValue<N> {
  const { attribute, values, fallback } = PREFERENCES[name];
  const current = document.documentElement.dataset[attribute];
  return (values as readonly string[]).includes(current ?? "") ? (current as PreferenceValue<N>) : fallback;
}

/**
 * Inline <head> script: applies saved preferences before the first paint, so a light-theme
 * reader never sees a flash of the default dark theme.
 */
export const PREFERENCES_SCRIPT = `(function(){try{var d=document.documentElement,c=document.cookie,m;${Object.values(
  PREFERENCES,
)
  .map(
    ({ cookie, attribute, values }) =>
      `m=c.match(/(?:^|; )${cookie}=(${values.join("|")})(?:;|$)/);if(m)d.dataset.${attribute}=m[1];`,
  )
  .join("")}}catch(e){}})();`;
