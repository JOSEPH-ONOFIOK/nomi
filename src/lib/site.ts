// Everything a non-developer may want to change lives here.
// Names, classes and lore marked PLACEHOLDER are suggestions — swap in the real ones.

export const site = {
  name: "Nyro",
  tagline: "Something out there is calling.",
  description:
    "Nyro is the latest BNB mascot: a universe of explorers, lost worlds and strange signals. Join the Explorer List, decode the transmissions and collect what you find.",
  x: "https://x.com/nyronbnb",
  // The official OpenSea collection. Empty string hides every "View on OpenSea" link.
  opensea: "https://opensea.io/collection/nyronbnb",
  // The allowlist's pinned post (like, repost, reply). Empty until it's up: steps 2–3 then
  // fall back to the profile and to "any post tagging us".
  pinnedPost: "https://x.com/nyronbnb/status/2131776188859261234",
  // A notice shown under the nav on every page. Empty string hides it.
  notice: "Nyro on BNB · 3,333 supply · Coming to OpenSea · 13th Dec · 3PM UTC",
  // Explorer List size: the first this-many people to finish every task
  // get a numbered spot (#0001, #0002, …). After that, the waitlist.
  listCap: 500,
  // Once the list is full, the next people to finish every task join the
  // waitlist (W#0001, W#0002, …) instead. After that, registration closes.
  waitlistCap: 1000,
  // The mint, shown beside the spots bar
  mintDate: "13 DEC · 3PM UTC",
  mintPrice: "TBA",
  mintSupply: "3,333",
  mintVenue: "OpenSea on BNB",
  // Check the reply link people paste in step 3 against X: that the post is theirs,
  // replies to the pinned post and tags a friend. (Step 5 has no link: people
  // confirm they posted their card, and the team reviews the posts.)
  // false = only check the link looks like an X post link, and mark it "unchecked"
  // in the admin panel so you can review it by hand. Switch back to true later.
  checkPostLinks: false,
  // The About section: the plain-English pitch under the hero.
  about: {
    // One or two sentences, the honest "what is this".
    lead: "Nyro is the newest mascot on BNB Chain — a community-owned universe of explorers wrapped around a collection of character NFTs.",
    body: "No roadmap full of promises. We ship a real product, grow a real community, and let the collectibles be an optional layer on top — never a paywall. The art, the lore and the signals are the point; owning a Nyro just means you were here first.",
    // The hard facts, shown as a small spec strip. Blank value hides a row.
    facts: [
      { k: "Chain", v: "BNB Chain" },
      { k: "Mint", v: "OpenSea · 13 Dec, 3PM UTC" },
      { k: "Supply", v: "3,333" },
      { k: "Price", v: "TBA" },
    ],
  },
};

// The /story cutscene: a Nyro narrates as the ship flies world to world.
// First chapter introduces Nyro; the rest are the four roadmap stops.
export const story = [
  {
    phase: "00",
    place: "The Signal",
    hue: "#f0b90b",
    lines: [
      "Hey. You caught the signal.",
      "I'm a Nyro — the newest mascot drifting in off BNB Chain.",
      "We're a community of explorers wrapped around a collection of character NFTs. No empty promises, no paywalls. Just a real thing, built in the open.",
      "Strap in. Let me show you where we're headed.",
    ],
  },
  {
    phase: "01",
    place: "Base Camp",
    hue: "#3ef2ff",
    lines: [
      "First stop: Base Camp. This is where it all begins.",
      "We lock in who Nyro is — the universe, the crew, the lore, this very transmission. You're reading chapter one.",
    ],
  },
  {
    phase: "02",
    place: "The Map Room",
    hue: "#ff3df0",
    lines: [
      "Next, the Map Room. We build the experience.",
      "An interactive universe map, a signal-discovery system, explorer profiles, a memory archive — the first playable story.",
    ],
  },
  {
    phase: "03",
    place: "The Gathering",
    hue: "#f0b90b",
    lines: [
      "Then the Gathering. This is where the crew grows.",
      "Exploration events, collaborative discoveries, new worlds, achievements — lore shaped by the explorers themselves.",
    ],
  },
  {
    phase: "04",
    place: "The Vault",
    hue: "#7b5cff",
    lines: [
      "Last stop: the Vault. The collectibles.",
      "Character NFTs with verifiable ownership — an optional layer, never required to explore.",
      "That's the route. Now — want to come with us?",
    ],
  },
] as const;

/** "#0042" */
export const spotLabel = (n: number) => `#${String(n).padStart(4, "0")}`;
export const waitLabel = (n: number) => `W#${String(n).padStart(4, "0")}`;

// Derived from site.x: "@yourhandle", or "" while the X account isn't set
export const X_HANDLE = (() => {
  const m = /(?:x|twitter)\.com\/(\w{1,15})/i.exec(site.x);
  return m ? `@${m[1]}` : "";
})();
// Without our X account the tasks have nothing to point at, so the list stays shut (except in local dev)
export const listOpen = (auth: "x" | "dev" | "off") => auth !== "off" && (!!X_HANDLE || auth === "dev");
export const PINNED_ID = /\/status(?:es)?\/(\d+)/.exec(site.pinnedPost)?.[1] ?? "";

// The first transmission. The receiver locks when tuned to `frequency`.
export const transmission = {
  id: "001",
  frequency: 404.0, // MHz, nod to the "NOMI 404" sticky note
  range: [100, 999] as const,
  // PLACEHOLDER lore
  lines: [
    "TRANSMISSION 001 // ORIGIN: UNKNOWN",
    "...if anyone receives this, we made it past the Veil.",
    "The other crews went dark three cycles ago.",
    "We found an old map. The planets on it should not exist.",
    "We are going to find out who drew it.",
    "Keep listening.  — N.",
  ],
};

export type Nomi = {
  img: string;
  name: string;
  cls: string;
  line: string;
  accent: string;
  spotted: string; // where the explorer was first spotted (journal note)
};

// PLACEHOLDER names/classes — the art is real, the names are suggestions.
export const nomis: Nomi[] = [
  { img: "/art/n-shades.png", name: "Glitch", spotted: "near the old relay tower", cls: "Signal Runner", line: "Sees frequencies nobody else can. Never takes the shades off.", accent: "#b6ff00" },
  { img: "/art/n-tired.png", name: "Unit 404", spotted: "asleep in the archive, again", cls: "Archivist", line: "Logs every discovery. Tired. Going again anyway.", accent: "#ff8a3d" },
  { img: "/art/n-cyber.png", name: "Vex", spotted: "3km past the tree line", cls: "Scout", line: "Goes first into the dark. Comes back with coordinates.", accent: "#3ef2ff" },
  { img: "/art/n-nerd.png", name: "Pip", spotted: "arguing with a star chart", cls: "Theorist", line: "Has a theory about the map. Has a theory about everything.", accent: "#ff6b5e" },
  { img: "/art/n-shift.png", name: "Gus", spotted: "behind the diner counter", cls: "Outpost Crew", line: "Runs the only diner past the Veil. Hears all the rumours.", accent: "#e2302a" },
];

export const roadmap = [
  { phase: "01", place: "Base Camp", title: "Establish the identity", items: ["Nyro universe & lore", "Character classes & traits", "Brand identity", "This website", "The first transmission"], now: true },
  { phase: "02", place: "The Map Room", title: "Build the experience", items: ["Interactive universe map", "Signal discovery system", "Explorer profiles", "Memory archive", "First playable story"] },
  { phase: "03", place: "The Gathering", title: "Community & expansion", items: ["Exploration events", "Collaborative discoveries", "New characters & worlds", "Achievements", "Moderated lore contributions"] },
  { phase: "04", place: "The Vault", title: "Digital collectibles", items: ["Character collectibles", "Verifiable ownership", "An optional layer — never required to explore"] },
];

export const principles = [
  { t: "No fake utility.", d: "Everything we introduce has an actual purpose." },
  { t: "No artificial hype.", d: "We build something worth talking about." },
  { t: "Technology before speculation.", d: "A working product and real explorers come first." },
];
