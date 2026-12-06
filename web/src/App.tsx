import { Component, type ReactNode, useEffect } from "react";
import { Caseback } from "./components/Caseback";
import { GitHubIcon, XIcon } from "./components/Icons";
import { ThemeToggle } from "./components/ThemeToggle";
import { Wallet } from "./components/Wallet";
import { DOCS_URL, SOURCE_URL, X_URL } from "./lib/links";
import { About } from "./pages/About";
import { Host } from "./pages/Host";
import { JobPage } from "./pages/Job";
import { Legal } from "./pages/Legal";
import { Market } from "./pages/Market";
import { NetworkPage } from "./pages/Network";
import { ReceiptPage } from "./pages/Receipt";
import { Rentals } from "./pages/Rentals";
import { Link, scrollToHash, usePath } from "./router";

type PageDef = { label: string; title: string; nav: boolean; render: () => ReactNode };

// The navigation lists the pages with nav: true, in this order.
const pages: Record<string, PageDef> = {
  "/": { label: "Market", title: "Grid · Decentralized compute", nav: true, render: () => <Market mode="swarm" /> },
  "/network": { label: "Network", title: "Network · Grid", nav: true, render: () => <NetworkPage /> },
  "/host": { label: "Host", title: "Host · Grid", nav: true, render: () => <Host /> },
  "/about": { label: "About", title: "About · Grid", nav: true, render: () => <About /> },
  "/direct": { label: "Market", title: "Direct · Grid", nav: false, render: () => <Market mode="direct" /> },
  "/rentals": { label: "Rentals", title: "Rentals · Grid", nav: false, render: () => <Rentals /> },
  "/legal": { label: "Legal", title: "Legal · Grid", nav: false, render: () => <Legal /> },
};

export default function App() {
  const path = usePath();
  const trimmed = path.replace(/\/+$/, "") || "/";
  // Swarm jobs used to live at /swarm; they are the homepage now, and old links still land there.
  const clean = trimmed === "/swarm" ? "/" : trimmed;
  const job = clean.match(/^\/jobs\/(\d+)$/);
  const receipt = clean.match(/^\/receipt\/(\d+)\/(\d+)$/);
  const page: PageDef | undefined = job
    ? { label: "Market", title: `Job ${job[1]} · Grid`, nav: false, render: () => <JobPage id={BigInt(job[1])} /> }
    : receipt
      ? {
          label: "Market",
          title: "Receipt · Grid",
          nav: false,
          render: () => <ReceiptPage jobId={BigInt(receipt[1])} task={Number(receipt[2])} />,
        }
      : pages[clean];
  // The direct market, its rentals, jobs and receipts live under Market in the navigation.
  const navActive = clean === "/direct" || clean === "/rentals" || job || receipt ? "/" : clean;

  useEffect(() => {
    document.title = page?.title ?? "Not found · Grid";
  }, [page?.title]);

  // A link that arrives with #section (e.g. /legal#privacy) opens at that section.
  useEffect(() => {
    if (window.location.hash) scrollToHash();
  }, []);

  return (
    // Full width, so anything drawn past the centred column (the dial behind the hero is wider than its
    // plate) is cut at the window's edge instead of making the page scroll sideways. clip adds no scroll
    // container, so sticky stages and smooth scrolling are unaffected.
    <div className="overflow-x-clip">
    <div className="mx-auto flex min-h-screen max-w-[1040px] flex-col px-5 sm:px-8">
      <ErrorBoundary key="header">
      <header className="site-header flex flex-wrap items-center gap-x-10 gap-y-4 py-5">
        <Link href="/" className="flex items-center gap-2.5 font-serif text-[21px] font-normal leading-none tracking-[-0.01em]">
          <Mark />
          Grid
        </Link>
        <nav aria-label="Pages" className="order-last flex w-full gap-6 text-[13px] sm:order-none sm:w-auto">
          {Object.entries(pages)
            .filter(([, p]) => p.nav)
            .map(([href, p]) => (
            <Link
              key={href}
              href={href}
              aria-current={navActive === href ? "page" : undefined}
              className={`nav-link transition-colors ${navActive === href ? "text-ink" : "text-muted hover:text-ink"}`}
            >
              {p.label}
              {navActive === href && <span aria-hidden="true" className="nav-index" />}
            </Link>
          ))}
          <a href={DOCS_URL} className="nav-link text-muted transition-colors hover:text-ink">
            Docs
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-5">
          <a href={X_URL} aria-label="Grid on X" className="text-muted transition-colors hover:text-steel">
            <XIcon className="size-[15px]" />
          </a>
          <a href={SOURCE_URL} aria-label="Source on GitHub" className="text-muted transition-colors hover:text-steel">
            <GitHubIcon className="size-[16px]" />
          </a>
          <ThemeToggle />
          <span className="h-4 w-px bg-line" aria-hidden="true" />
          <Wallet />
        </div>
      </header>
      </ErrorBoundary>

      <main className="flex-1 pb-28 pt-12 sm:pt-20">
        {/* Direct and Swarm are one page, so switching between them keeps it mounted. */}
        <ErrorBoundary key={clean === "/direct" ? "/" : clean}>
          {page ? (
            page.render()
          ) : (
            <p className="text-muted">
              There is no page at {path}.{" "}
              <Link href="/" className="text-ink underline underline-offset-[3px]">
                Go to the market
              </Link>
            </p>
          )}
        </ErrorBoundary>
      </main>

      {/* The footer shows what relays report; nothing a stranger sends may blank the page. */}
      <ErrorBoundary key="footer">
        <Caseback />
      </ErrorBoundary>
    </div>
    </div>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
      {[0, 6, 12].flatMap((y) =>
        [0, 6, 12].map((x) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1" fill={x === 6 && y === 6 ? "var(--color-steel)" : "currentColor"} />
        )),
      )}
    </svg>
  );
}

/** Keeps one bad listing or a surprising wallet error from blanking the whole page. */
class ErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };

  static getDerivedStateFromError(e: unknown) {
    return { message: e instanceof Error ? e.message : String(e) };
  }

  render() {
    if (this.state.message) return <p className="text-[13px] text-bad">This page could not be shown: {this.state.message}</p>;
    return this.props.children;
  }
}
