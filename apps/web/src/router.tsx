import { createRouter as createTanStackRouter, Link } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

function Pending() {
  return (
    <div role="status" aria-label="Loading" className="max-w-2xl">
      <div className="skeleton h-8 w-56 rounded" />
      <div className="skeleton mt-4 h-4 w-full rounded" />
      <div className="skeleton mt-2 h-4 w-2/3 rounded" />
      <p className="mt-4 text-sm text-[#5f5f5b]">Loading…</p>
    </div>
  );
}

function DefaultError({ error }: { error: unknown }) {
  return (
    <div role="alert" className="alert-error max-w-2xl">
      <p className="font-semibold">Something went wrong.</p>
      <p className="mt-1 text-sm">
        {error instanceof Error ? error.message : "Check the server log and try again."}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="action-secondary mt-4 rounded-md px-3 py-2 text-sm font-semibold"
      >
        Try again
      </button>
    </div>
  );
}

function NotFound() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-[#5f5f5b]">That page or account does not exist.</p>
      <Link
        to="/app"
        className="mt-5 inline-block text-sm font-semibold underline underline-offset-4"
      >
        Back to accounts
      </Link>
    </div>
  );
}

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: Pending,
    defaultPendingMs: 300,
    defaultErrorComponent: DefaultError,
    defaultNotFoundComponent: NotFound,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
