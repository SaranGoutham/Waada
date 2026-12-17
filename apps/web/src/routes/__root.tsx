import { Gear, Plugs, Plus, Rows } from "@phosphor-icons/react";
import {
  createRootRoute,
  HeadContent,
  Link,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { getAccounts } from "../lib/server";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  loader: () => getAccounts(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Waada — deal continuity" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const accounts = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isLanding = pathname === "/";
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {isLanding ? (
          children
        ) : (
          <>
            <a href="#main-content" className="skip-link">
              Skip to content
            </a>
            <div className="app-frame min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
              <aside className="app-sidebar border-b px-5 py-6 lg:border-r lg:border-b-0">
                <Link
                  to="/app"
                  className="flex items-center gap-2 text-lg font-semibold tracking-tight"
                >
                  <span className="brand-mark grid size-7 place-items-center text-xs font-bold">
                    W
                  </span>
                  Waada
                </Link>
                <p className="nav-label mt-6 lg:mt-10">Accounts</p>
                <nav
                  className="mt-2 flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible"
                  aria-label="Accounts"
                >
                  {accounts.map((account) => (
                    <Link
                      key={account.slug}
                      to="/accounts/$slug"
                      params={{ slug: account.slug }}
                      className="nav-link shrink-0"
                      activeProps={{
                        className: "nav-link shrink-0 bg-[#f7f6f3] font-semibold text-[#171716]",
                      }}
                    >
                      {account.name}
                    </Link>
                  ))}
                  <Link to="/app" hash="new-account" className="nav-link shrink-0">
                    <Plus size={15} aria-hidden="true" /> New account
                  </Link>
                </nav>
                <nav
                  className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:mt-8 lg:block lg:space-y-1 lg:overflow-visible"
                  aria-label="Workspace"
                >
                  <Link
                    to="/pipeline"
                    className="nav-link shrink-0"
                    activeProps={{
                      className: "nav-link shrink-0 bg-[#f7f6f3] font-semibold text-[#171716]",
                    }}
                  >
                    <Rows size={15} aria-hidden="true" /> Pipeline
                  </Link>
                  <Link
                    to="/integrations"
                    className="nav-link shrink-0"
                    activeProps={{
                      className: "nav-link shrink-0 bg-[#f7f6f3] font-semibold text-[#171716]",
                    }}
                  >
                    <Plugs size={15} aria-hidden="true" /> Integrations
                  </Link>
                  <Link
                    to="/settings/llm"
                    className="nav-link shrink-0"
                    activeProps={{
                      className: "nav-link shrink-0 bg-[#f7f6f3] font-semibold text-[#171716]",
                    }}
                  >
                    <Gear size={15} aria-hidden="true" /> Settings
                  </Link>
                </nav>
              </aside>
              <main id="main-content" className="min-w-0 px-6 py-10 sm:px-10">
                {children}
              </main>
            </div>
          </>
        )}
        <Scripts />
      </body>
    </html>
  );
}
