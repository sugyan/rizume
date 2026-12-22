/**
 * Bluesky profiles, for the names and icons of players who show them
 * (docs/design.md, 6.7). The page asks Bluesky's public API, which needs no
 * login, so the site keeps no copy of an icon that its owner may change.
 */

/** What a page shows of an account's profile. */
export interface Profile {
  /** The account's handle now, or null while it doesn't verify. */
  handle: string | null;
  /**
   * The icon's addresses, to try in this order. None if the account has no
   * icon, or has a label (`labels`, below).
   */
  icons: string[];
  /** Whether the account asks apps to show it to logged-in people only. */
  loggedInOnly: boolean;
}

const GET_PROFILES =
  "https://public.api.bsky.app/xrpc/app.bsky.actor.getProfiles";
/** The most accounts one request can name. */
const BATCH = 25;

/** An account, as the API describes it: only what is read here. */
interface ProfileView {
  did: string;
  handle: string;
  avatar?: string;
  /**
   * Labels from the account's owner, who can ask apps not to show it to
   * people who aren't logged in, and from Bluesky's moderators, such as for
   * an adult icon. A leaderboard is public, so any label hides the icon.
   */
  labels?: { val: string }[];
}

/**
 * Looks up accounts by DID. Leaves out those that Bluesky doesn't know or
 * didn't answer for: a page can do without a profile.
 */
export async function fetchProfiles(
  dids: readonly string[],
): Promise<Map<string, Profile>> {
  const batches: (readonly string[])[] = [];
  for (let i = 0; i < dids.length; i += BATCH) {
    batches.push(dids.slice(i, i + BATCH));
  }
  const answers = await Promise.all(
    batches.map((batch) => fetchBatch(batch).catch(() => [])),
  );
  return new Map(answers.flat());
}

async function fetchBatch(
  dids: readonly string[],
): Promise<[did: string, Profile][]> {
  const query = new URLSearchParams(dids.map((did) => ["actors", did]));
  const response = await fetch(`${GET_PROFILES}?${query}`, {
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { profiles } = (await response.json()) as { profiles: ProfileView[] };
  return profiles.map((view) => [view.did, profile(view)]);
}

function profile({ handle, avatar, labels = [] }: ProfileView): Profile {
  return {
    // What Bluesky puts in place of a handle that doesn't verify.
    handle: handle === "handle.invalid" ? null : handle,
    icons:
      avatar === undefined || labels.length > 0
        ? []
        : [smallIcon(avatar), avatar],
    loggedInOnly: labels.some(({ val }) => val === "!no-unauthenticated"),
  };
}

/**
 * The small copy of an icon. The API names one that is 1,000 pixels wide.
 * Bluesky's own app makes the same change to the address, but no document
 * promises it, so the large one stays as a second choice.
 */
function smallIcon(avatar: string): string {
  return avatar.replace("/img/avatar/", "/img/avatar_thumbnail/");
}

/** An account to look up, as a login of its player has it. */
export interface Account {
  /** Its DID. */
  subject: string;
  /** Its handle, as verified at the last login. */
  handle: string | null;
}

/** What others see of a player. */
export interface Look {
  /** Their handle, or null for Anonymous. */
  handle: string | null;
  /** Their icon's addresses, as in `Profile`. */
  icons: readonly string[];
}

/**
 * What others see of an account whose player shows it: its handle and icon
 * now, or the handle verified at its last login while Bluesky doesn't answer.
 */
export function look(
  account: Account | null,
  profiles: ReadonlyMap<string, Profile>,
): Look {
  const profile = account === null ? undefined : profiles.get(account.subject);
  const handle = profile?.handle ?? account?.handle ?? null;
  // An icon says who a player is as much as a name does, so it never stands
  // beside Anonymous.
  if (handle === null) return { handle, icons: [] };
  return { handle, icons: profile?.icons ?? [] };
}
