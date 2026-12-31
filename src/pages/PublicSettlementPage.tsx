import { Link } from 'react-router-dom';
import { PublicSettlementCalculator } from '@/components/calculator/PublicSettlementCalculator';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PublicCTA, PublicPage } from '@/components/layout/PublicPage';

const TITLE = 'Poker Settlement Calculator – Free, No Signup | Stack Tracker';
const DESCRIPTION = 'Free poker settlement calculator. Enter each player\'s buy-ins and cash-outs and get the minimum number of payments to settle your home game. No signup required.';
const CANONICAL = 'https://www.stack-tracker.com/poker-settlement-calculator';

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Poker Settlement Calculator',
  url: CANONICAL,
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Web',
  description: DESCRIPTION,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  isPartOf: {
    '@type': 'WebSite',
    name: 'Stack Tracker',
    url: 'https://www.stack-tracker.com/',
  },
};

export function PublicSettlementPage() {
  usePageMeta({
    title: TITLE,
    description: DESCRIPTION,
    canonical: CANONICAL,
    jsonLd: JSON_LD,
  });

  return (
    <PublicPage
      title="Poker settlement calculator"
      lede="Enter every player's buy-ins and cash-outs and get the fewest payments that settle your home game. No account, no install, free."
      narrow
    >
          <PublicSettlementCalculator />

          <section className="mt-16 space-y-10">
            <div>
              <h2 className="font-display mb-3 text-2xl font-semibold">
                How the settlement calculator works
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Settling up after a home poker game is a small graph
                optimisation problem. Each player has a net result — they're
                either up money (a winner) or down money (a loser). The total
                amount the losers owe is exactly the total amount the winners
                are due. The question is: what is the smallest set of payments
                that makes everyone whole?
              </p>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Stack Tracker pairs the biggest loser with the biggest winner,
                transfers as much as possible between them, and repeats. For
                a six-player game that usually means 2–3 payments instead of
                everyone paying everyone else.
              </p>
            </div>

            <div>
              <h2 className="font-display mb-3 text-2xl font-semibold">
                Why does this matter?
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                In a typical home game, six players each settling
                individually would mean up to fifteen separate payments. With
                an optimised settlement, the same night usually closes out in
                two or three. Fewer transfers = less chance of someone forgetting
                to pay, fewer Venmo round-trips, and no awkward "wait, I owe
                you how much?" the next morning.
              </p>
            </div>

            <div>
              <h2 className="font-display mb-3 text-2xl font-semibold">Frequently asked questions</h2>
              <div className="space-y-5">
                <div>
                  <h3 className="font-semibold mb-1">
                    Do the buy-ins and cash-outs need to add up exactly?
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Yes — for a clean settlement the total buy-ins should equal
                    the total cash-outs. If they don't, the calculator shows a
                    warning so you can find the missing chips before settling.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">
                    Does this work for tournaments and cash games?
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Both. For tournaments, the buy-in is the entry fee and the
                    cash-out is the prize (or zero if they busted). For cash
                    games, total all rebuys into the buy-in and use the final
                    chip stack value as the cash-out.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Is my data saved anywhere?</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    No. This calculator runs entirely in your browser. Nothing
                    is sent to a server and nothing is stored. If you want to
                    track sessions over time, leaderboards, and player stats
                    across your homegame,{' '}
                    <Link to="/auth" className="text-gold hover:underline">
                      create a free Stack Tracker account
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-16">
            <PublicCTA title="Run a regular poker night?" body="Stack Tracker remembers your players, tracks lifetime profit and keeps a leaderboard across every session." action="Start tracking your homegame" />
          </div>
    </PublicPage>
  );
}
