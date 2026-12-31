import { PublicCTA, PublicPage } from '@/components/layout/PublicPage';
import { usePageMeta } from '@/hooks/usePageMeta';

const TITLE = 'About Stack Tracker – Poker Homegame Manager';
const DESCRIPTION = 'Stack Tracker is a free, independent web app for tracking home poker games. Built by a home-game host, for home-game hosts.';
const CANONICAL = 'https://www.stack-tracker.com/about';

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  url: CANONICAL,
  name: TITLE,
  description: DESCRIPTION,
  isPartOf: {
    '@type': 'WebSite',
    name: 'Stack Tracker',
    url: 'https://www.stack-tracker.com/',
  },
};

export function AboutPage() {
  usePageMeta({
    title: TITLE,
    description: DESCRIPTION,
    canonical: CANONICAL,
    jsonLd: JSON_LD,
  });

  return (
    <PublicPage
      title="Built for the people running the game."
      narrow
    >
          <div className="space-y-5 text-base leading-relaxed text-foreground/90">
            <p>
              Stack Tracker started where most home-game tools start — with a
              spreadsheet, a WhatsApp thread, and someone always saying
              "wait, I think you're wrong about who owes who". After enough
              Sunday-morning re-counts, that was reason enough to build
              something better.
            </p>

            <p>
              The result is Stack Tracker: a free web app for managing private
              poker homegames. You log every session — buy-ins, rebuys, final
              cash-outs — and Stack Tracker handles the bookkeeping. Settlements
              are calculated automatically with the smallest possible number
              of transfers. Lifetime stats, leaderboards and badges are
              tracked for every player across every session. It works on
              your phone as a Progressive Web App, no install required.
            </p>

            <h2 className="font-display pt-6 text-2xl font-semibold">What we believe</h2>

            <ul className="space-y-4 list-none pl-0">
              <li>
                <span>
                  <strong>Home-game tools should be free.</strong> No ads, no
                  paywalls, no upsells. Stack Tracker is funded out of pocket
                  and that's the plan.
                </span>
              </li>
              <li>
                <span>
                  <strong>Your homegame is private.</strong> Every game is
                  invite-only. Members of one game can't see the sessions,
                  standings, or stats of any other game. Your data isn't sold,
                  shared, or used for anything except running your homegame.
                </span>
              </li>
              <li>
                <span>
                  <strong>The game is the point.</strong> Stack Tracker is
                  designed to be the thing you open for ninety seconds at the
                  end of the night, not a piece of software that demands your
                  attention.
                </span>
              </li>
            </ul>

            <h2 className="font-display pt-6 text-2xl font-semibold">Get in touch</h2>
            <p>
              Have feedback, found a bug, or want a feature? Reach out — every
              message gets read. The fastest way to influence the roadmap is
              still telling us what's broken or missing for your game.
            </p>
          </div>

          <div className="mt-14">
            <PublicCTA title="Try it for your next session" body="Free forever. Setup takes under a minute." action="Get started, it's free" />
          </div>
    </PublicPage>
  );
}
