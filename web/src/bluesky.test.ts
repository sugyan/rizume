import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchProfiles, look, type Profile } from "./bluesky";

const ALICE = "did:plc:aliceaaaaaaaaaaaaaaaaaaa";
const AVATAR = `https://cdn.bsky.app/img/avatar/plain/${ALICE}/icon`;
const THUMBNAIL = `https://cdn.bsky.app/img/avatar_thumbnail/plain/${ALICE}/icon`;

/**
 * Answers for the accounts of `views`, by DID, as Bluesky does, and refuses a
 * request that names `broken`.
 */
function bluesky(
  views: Record<string, object> = {},
  { broken }: { broken?: string } = {},
) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const actors = new URL(String(input)).searchParams.getAll("actors");
    if (broken !== undefined && actors.includes(broken)) {
      return new Response("{}", { status: 502 });
    }
    const profiles = actors
      .filter((did) => did in views)
      .map((did) => ({ did, ...views[did] }));
    return new Response(JSON.stringify({ profiles }));
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function profileOf(view: object): Promise<Profile | undefined> {
  bluesky({ [ALICE]: view });
  return (await fetchProfiles([ALICE])).get(ALICE);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchProfiles", () => {
  it("finds an account's handle and icon, the small one first", async () => {
    expect(
      await profileOf({ handle: "alice.test", avatar: AVATAR, labels: [] }),
    ).toEqual({
      handle: "alice.test",
      icons: [THUMBNAIL, AVATAR],
      loggedInOnly: false,
    });
  });

  it("has no icon for an account without one", async () => {
    expect((await profileOf({ handle: "alice.test" }))?.icons).toEqual([]);
  });

  it("leaves out the icon of an account with any label", async () => {
    const labeled = (val: string) =>
      profileOf({ handle: "alice.test", avatar: AVATAR, labels: [{ val }] });
    expect(await labeled("!no-unauthenticated")).toEqual({
      handle: "alice.test",
      icons: [],
      loggedInOnly: true,
    });
    expect(await labeled("porn")).toEqual({
      handle: "alice.test",
      icons: [],
      loggedInOnly: false,
    });
  });

  it("has no handle for one that doesn't verify", async () => {
    expect((await profileOf({ handle: "handle.invalid" }))?.handle).toBeNull();
  });

  it("asks for 25 accounts at a time, and does without those it can't get", async () => {
    const dids = Array.from({ length: 60 }, (_, i) => `did:plc:${i}`);
    const fetch = bluesky(
      Object.fromEntries(dids.map((did) => [did, { handle: "a.test" }])),
      { broken: "did:plc:30" },
    );
    const profiles = await fetchProfiles([...dids, ALICE]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect([...profiles.keys()]).toEqual([
      ...dids.slice(0, 25),
      ...dids.slice(50),
    ]);
  });

  it("asks nothing for nobody", async () => {
    const fetch = bluesky();
    expect((await fetchProfiles([])).size).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("look", () => {
  const account = { subject: ALICE, handle: "old.test" };
  const known = (profile: Partial<Profile>) =>
    new Map([
      [ALICE, { handle: null, icons: [], loggedInOnly: false, ...profile }],
    ]);

  it("shows the handle and icon that the account has now", () => {
    expect(
      look(account, known({ handle: "new.test", icons: [AVATAR] })),
    ).toEqual({ handle: "new.test", icons: [AVATAR] });
  });

  it("shows the handle of the last login until Bluesky answers", () => {
    expect(look(account, new Map())).toEqual({ handle: "old.test", icons: [] });
  });

  it("is Anonymous, without an icon, when there is no handle or no account", () => {
    const anonymous = { handle: null, icons: [] };
    expect(
      look({ ...account, handle: null }, known({ icons: [AVATAR] })),
    ).toEqual(anonymous);
    expect(look(null, known({ handle: "new.test" }))).toEqual(anonymous);
  });
});
