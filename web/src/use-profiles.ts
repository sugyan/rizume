import { useEffect, useSyncExternalStore } from "react";
import { blueskyAccount, type Me } from "./account";
import {
  fetchProfiles,
  look,
  type Account,
  type Look,
  type Profile,
} from "./bluesky";
import type { Entry } from "./leaderboard";
import { createStore } from "./store";

/** Every profile looked up on this page, by DID, and those asked for. */
const store = createStore<ReadonlyMap<string, Profile>>(new Map());
const asked = new Set<string>();

/**
 * The Bluesky profiles of accounts, by DID, as they arrive. The page asks
 * for each account once.
 */
export function useProfiles(
  dids: readonly string[],
): ReadonlyMap<string, Profile> {
  const key = dids.join(" ");
  useEffect(() => {
    const missing = new Set(
      key.split(" ").filter((did) => did !== "" && !asked.has(did)),
    );
    if (missing.size === 0) return;
    for (const did of missing) asked.add(did);
    void fetchProfiles([...missing]).then((found) =>
      store.set(new Map([...store.get(), ...found])),
    );
  }, [key]);
  return useSyncExternalStore(store.subscribe, store.get);
}

/** What others see of an account whose player shows it. */
export function useLook(account: Account | null): Look {
  const profiles = useProfiles(account === null ? [] : [account.subject]);
  return look(account, profiles);
}

/** What others see of the visitor if the visitor shows their name. */
export function useMyLook(me: Me | null): Look {
  return useLook(me && blueskyAccount(me));
}

/** Finds what others see of the player of a leaderboard's entry. */
export function useLooks(entries: readonly Entry[]): (entry: Entry) => Look {
  const profiles = useProfiles(
    entries.flatMap(({ player }) => (player === null ? [] : [player.subject])),
  );
  return ({ player }) => look(player, profiles);
}
