/**
 * The privacy policy and the terms of use, in English (docs/design.md, 3.6).
 *
 * What they say has to stay true: a change to what the site stores, or to the
 * services that it or a visitor's browser contacts, changes them in every
 * language, and their date in pages/Policy.tsx. Every language says the same,
 * in sections with the same ids, and the Japanese terms are the ones that
 * count.
 *
 * Each body is plain HTML, which pages/Policy.tsx styles.
 */
import {
  BLUESKY_URL,
  HANDLE,
  ISSUES_URL,
  OPERATOR,
  SOURCE_URL,
} from "../contact";

const contact = (
  <>
    <h2 id="contact">Contact</h2>
    <ul>
      <li>
        On Bluesky: <a href={BLUESKY_URL}>@{HANDLE}</a>
      </li>
      <li>
        On GitHub: <a href={ISSUES_URL}>Issues</a>. Everyone can read them, so
        please leave out anything private.
      </li>
    </ul>
  </>
);

/** The privacy policy, at /privacy. */
export const privacy = {
  heading: "Privacy policy",
  body: (
    <>
      <p>
        This page says what Rizume keeps about you, what for, and who can see
        it. You can play without an account, and Rizume never asks for your name
        or your email address. It has no ads. To learn which pages are opened
        and on what kind of devices, it uses an{" "}
        <a href="#services">analytics service without cookies</a>.
      </p>

      <h2 id="operator">Who runs Rizume</h2>
      <p>
        Rizume is operated by {OPERATOR}, an individual. How to{" "}
        <a href="#contact">get in touch</a> is at the end of this page.
      </p>

      <h2 id="stored">What Rizume keeps</h2>
      <h3>When you open the site</h3>
      <ul>
        <li>A random ID that tells your browser from others.</li>
        <li>
          The days on which you came. If a link on another site led you here,
          also the name of that site, such as bsky.app.
        </li>
      </ul>
      <h3>When you play a daily puzzle</h3>
      <ul>
        <li>The puzzles you started, and when.</li>
        <li>
          For each one you solved: your time, how often you used Check and Hint,
          when you finished, and your moves. The moves come with the time
          between them and the breaks you took, and make up the replay.
        </li>
      </ul>
      <p>What you do in free play isn't recorded.</p>
      <h3>When you log in</h3>
      <ul>
        <li>
          With Google: the ID that Google has for your account. Rizume doesn't
          get your name, your email address or your picture.
        </li>
        <li>With Bluesky: your account's ID (DID) and handle.</li>
        <li>When you first and last logged in with each account.</li>
      </ul>
      <p>
        The records of this browser then become those of your account. You enter
        your password on the page of Google or Bluesky, so it never reaches
        Rizume, and Rizume can't read your mail or your messages, or post for
        you.
      </p>
      <h3>When you choose what others see</h3>
      <ul>
        <li>Whether others can see your name, and your replays.</li>
      </ul>

      <h2 id="browser">What your browser keeps</h2>
      <ul>
        <li>
          One cookie, with the random ID above and the day on which it runs out.
          Rizume needs it to keep your records and your login. It lasts 400
          days, and longer if you come back before then.
        </li>
        <li>
          The language and the appearance you picked. These aren't sent to
          Rizume.
        </li>
        <li>The last day on which you came, so that each day counts once.</li>
      </ul>

      <h2 id="use">What it is used for</h2>
      <ul>
        <li>
          Showing you your records and your streak, on every device once you
          have logged in.
        </li>
        <li>Showing everyone's times, and the replays that players share.</li>
        <li>
          Counting how many people come, and how often each puzzle is solved.
        </li>
        <li>
          Learning which pages are opened, from which countries and on what kind
          of devices, and how fast they load.
        </li>
        <li>Finding out how hard puzzles are, to make better ones.</li>
        <li>Finding faults and misuse, and dealing with them.</li>
      </ul>

      <h2 id="others">What others can see</h2>
      <ul>
        <li>
          Your time on each puzzle you solved, and how often you used Check and
          Hint.
        </li>
        <li>
          Your name, only if you log in with Bluesky and choose to show it. Your
          Bluesky handle and icon then stand beside your times, and anyone can
          open a page of your records. Until then, others see you as Anonymous.
          They never learn that you logged in with Google.
        </li>
        <li>Your replays, only if you choose to share them.</li>
      </ul>
      <p>
        You can change your mind about your name and your replays in{" "}
        <a href="/settings">Settings</a> at any time, for past puzzles too.
      </p>

      <h2 id="services">Other services</h2>
      <ul>
        <li>
          <b>Cloudflare, Inc. (United States)</b> hosts the site and its
          database. When you open the site, Cloudflare learns your IP address,
          what kind of browser you use and which addresses you open. The
          operator may look at these logs to find faults. What the operator can
          see of them is gone within 7 days.
        </li>
        <li>
          <b>Cloudflare Web Analytics</b> is a service of the same company. A
          small script from Cloudflare tells it which page you open, the site
          whose link led you there, what kind of device, system and browser you
          use, and how long the page took to load. Cloudflare leaves out what
          follows a question mark in the address, adds your country and counts
          it all up. It uses no cookies and doesn't recognize you when you come
          back, so the operator learns how often a page was opened, but not by
          whom. The operator can see the last 6 months. In the European Economic
          Area, the United Kingdom and Switzerland, pages come without this
          script.
        </li>
        <li>
          <b>Bluesky Social, PBC (United States)</b> has the names and icons of
          players, and your browser loads them from there. Bluesky then learns
          your IP address, what kind of browser you use and which accounts it
          looked up, but not which page of Rizume you have open.
        </li>
        <li>
          When you log in with Bluesky, you go to the page of the server that
          has your account, which is Bluesky's for most people. To make sure of
          the account, Rizume looks up its ID and handle there and in the public
          directory of accounts, plc.directory.
        </li>
        <li>
          <b>Google LLC (United States)</b> comes in only when you log in with
          Google. You pick your account on Google's page, so Google learns that
          you use it on Rizume, your IP address and what kind of browser you
          use. All that Rizume gets from Google is the ID of that account.
        </li>
        <li>
          When you share a result, its text goes only to the app or the site
          that you pick, such as X or Bluesky. Rizume doesn't record that you
          shared it.
        </li>
      </ul>
      <p>
        What these companies do with it is in the privacy policies of{" "}
        <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a>,{" "}
        <a href="https://bsky.social/about/support/privacy-policy">Bluesky</a>{" "}
        and <a href="https://policies.google.com/privacy">Google</a>. Rizume
        gives your data to nobody else, unless the law requires it.
      </p>

      <h2 id="how-long">How long it is kept</h2>
      <p>
        For as long as Rizume exists, or until you ask for it to be deleted. It
        then disappears from backups within 30 days.
      </p>

      <h2 id="your-data">Seeing, correcting and deleting your data</h2>
      <p>
        To see what Rizume has about you, or to have it corrected or deleted,
        please <a href="#contact">get in touch</a>. If you have logged in with
        Bluesky, write from that account, which shows that the data is yours. If
        you have only logged in with Google, the operator will ask you to log in
        once more at a time that you agree on, which shows the same.
      </p>
      <p>
        If you have never logged in, your records carry nothing but the random
        ID, so the operator can't tell which ones are yours. Once you delete
        Rizume's cookie in your browser, nothing links them to you any more.
      </p>
      <h3>In the European Economic Area and the United Kingdom</h3>
      <p>
        Your records and your login are needed to give you the site that you use
        (performance of a contract). Counting visitors, finding faults and
        finding out how hard puzzles are rest on a legitimate interest in
        running the site and making it better, and you can object to them. You
        can also complain to the data protection authority of your country.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        When this policy changes, so does the date at the top. An important
        change, such as a new use of your data, is announced on this page before
        it begins.
      </p>

      {contact}
    </>
  ),
};

/** The terms of use, at /terms. */
export const terms = {
  heading: "Terms of use",
  body: (
    <>
      <p>
        When you use Rizume, these terms are the agreement between you and its
        operator, {OPERATOR}. The <a href="/privacy">privacy policy</a> says
        what Rizume keeps about you.
      </p>

      <h2 id="site">The site</h2>
      <ul>
        <li>
          Rizume is free, and you can play every puzzle without an account.
        </li>
        <li>
          Puzzles and features may change, and the site may be down for a while,
          without notice. If it has to close, the site will say so as early as
          possible.
        </li>
      </ul>

      <h2 id="account">Your account, and what others see</h2>
      <ul>
        <li>
          Log in with a Google or Bluesky account of your own. Looking after
          that account is up to you.
        </li>
        <li>
          Others can see your times. They see your name, your icon and your
          replays only if you choose to show them, and by choosing that, you
          allow Rizume to show them on the site. You can take that back in{" "}
          <a href="/settings">Settings</a> at any time.
        </li>
      </ul>

      <h2 id="rules">What isn't allowed</h2>
      <ul>
        <li>
          Getting in the way of the site, such as by sending it a flood of
          automatic requests.
        </li>
        <li>Using or changing someone else's account or records.</li>
        <li>
          Submitting times that aren't your own, such as those of a program that
          solves the puzzles.
        </li>
        <li>Breaking the law.</li>
      </ul>
      <p>
        Records that come from any of this may be deleted, and whoever does it
        may be kept off the site.
      </p>

      <h2 id="sharing">Sharing</h2>
      <p>
        You are welcome to share pictures of the puzzles, your results and links
        to the site. Its source code is on <a href={SOURCE_URL}>GitHub</a>,
        under the MIT License.{" "}
        <a href="/third-party-notices.txt">The parts that come from others</a>{" "}
        are under licenses of their own.
      </p>

      <h2 id="liability">Warranty and liability</h2>
      <p>
        The operator takes care to keep Rizume working, but can't guarantee that
        it is free of mistakes, that it is always available or that records are
        never lost.
      </p>
      <p>
        If you suffer a loss from using Rizume because the operator was
        negligent, though not grossly negligent, the operator is liable only for
        the loss that would normally follow. This limit doesn't apply to a loss
        that the operator caused on purpose or by gross negligence. Nothing in
        these terms takes away rights that the law gives you.
      </p>

      <h2 id="changes">Changes to these terms</h2>
      <p>
        When these terms are going to change, this page says beforehand what
        changes, and from which day. The new terms apply from that day on.
      </p>
      <p>
        What they say about Google accounts is new. It applies from January 15,
        2027, and to those who log in with Google before then, from their login
        on.
      </p>

      <h2 id="law">Law and language</h2>
      <p>
        The law of Japan applies to these terms. Where the Japanese and the
        English terms differ, the Japanese ones apply.
      </p>

      {contact}
    </>
  ),
};
