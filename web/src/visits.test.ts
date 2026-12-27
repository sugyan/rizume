import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isCrawler,
  recordStart,
  recordVisit,
  referringHost,
  VISIT_DELAY_MS,
} from "./visits";

describe("isCrawler", () => {
  it.each([
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36",
  ])("knows %s", (userAgent) => {
    expect(isCrawler(userAgent)).toBe(true);
  });

  it.each([
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; Android 9; CUBOT X19) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0",
  ])("takes %s for a browser", (userAgent) => {
    expect(isCrawler(userAgent)).toBe(false);
  });
});

describe("referringHost", () => {
  it.each([
    ["https://go.bsky.app/", "go.bsky.app"],
    ["https://www.google.com/search?q=puzzle", "www.google.com"],
    ["https://例え.example/", "xn--r8jz45g.example"],
    ["android-app://com.google.android.gm/", "com.google.android.gm"],
    // This site's own pages, and nothing to go by.
    ["https://rizume.example/skyscrapers", null],
    ["about:blank", null],
    ["", null],
  ])("of %j is %j", (referrer, host) => {
    expect(referringHost(referrer, "rizume.example")).toBe(host);
  });
});

/** The page and the browser, as far as the visit needs them. */
function openPage({
  referrer = "",
  storage = new Map<string, string>(),
  cookieEnabled = true,
  webdriver = false,
} = {}) {
  const listeners = new Set<() => void>();
  const document = {
    referrer,
    visibilityState: "visible",
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  };
  vi.stubGlobal("document", document);
  vi.stubGlobal("location", { hostname: "rizume.example" });
  vi.stubGlobal("navigator", {
    cookieEnabled,
    webdriver,
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0)",
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  recordVisit();
  return {
    storage,
    show: (visibilityState: string) => {
      document.visibilityState = visibilityState;
      for (const listener of [...listeners]) listener();
    },
  };
}

describe("recordVisit", () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }));
  /** What was sent, and where. */
  const sent = () =>
    fetch.mock.calls.map((call) => {
      const [path, init] = call as unknown as [string, RequestInit];
      return [path, JSON.parse(init.body as string)];
    });

  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse("2026-12-27T12:00:00Z") });
    vi.stubGlobal("fetch", fetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetch.mockClear();
  });

  it("comes after the page's first requests", async () => {
    openPage({ referrer: "https://go.bsky.app/" });
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS - 1);
    expect(sent()).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(sent()).toEqual([["/api/visits", { referrer: "go.bsky.app" }]]);
  });

  it("happens once when the visitor leaves sooner", async () => {
    const page = openPage({ referrer: "https://go.bsky.app/" });
    page.show("visible");
    expect(sent()).toEqual([]);
    page.show("hidden");
    page.show("hidden");
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    expect(sent()).toEqual([["/api/visits", { referrer: "go.bsky.app" }]]);
  });

  it("happens on the first page of each day", async () => {
    const { storage } = openPage();
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    openPage({ storage });
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    expect(sent()).toHaveLength(1);

    vi.setSystemTime(Date.parse("2026-12-28T00:00:00Z"));
    openPage({ storage });
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    expect(sent()).toHaveLength(2);
  });

  it("is left to the next page when the Worker fails", async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 500 }));
    const { storage } = openPage();
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    openPage({ storage });
    await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
    expect(sent()).toHaveLength(2);
  });

  it.each([{ cookieEnabled: false }, { webdriver: true }])(
    "doesn't happen with %j",
    async (browser) => {
      const page = openPage(browser);
      page.show("hidden");
      await vi.advanceTimersByTimeAsync(VISIT_DELAY_MS);
      expect(sent()).toEqual([]);
    },
  );
});

describe("recordStart", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends the puzzle, and nobody hears if that fails", async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.stubGlobal("fetch", fetch);
    recordStart("2026-12-27", "guchopa-2", "advanced");
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(fetch).toHaveBeenCalledWith(
      "/api/starts",
      expect.objectContaining({
        method: "POST",
        body: '{"date":"2026-12-27","genre":"guchopa-2","tier":"advanced"}',
        keepalive: true,
      }),
    );
  });
});
