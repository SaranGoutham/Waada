
import { ArrowRight } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { formatDate } from "../lib/format";
import { createAccount, getAccounts, getPipelineStats } from "../lib/server";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Accounts — Waada" }] }),
  loader: async () => {
    const accounts = await getAccounts();
    return {
      accounts,
      stats: await Promise.all(
        accounts.map(
          async (account) =>
            [account.slug, await getPipelineStats({ data: { account: account.slug } })] as const,
        ),
      ),
    };
  },
  component: Dashboard,
});

function Dashboard() {
  const { accounts, stats } = Route.useLoaderData();
  const statsByAccount = Object.fromEntries(stats);

  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const account = await createAccount({ data: { name } });
      window.location.assign(`/accounts/${account.slug}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Check the server log.",
      );
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#080d1b] text-[#f5f7ff] relative overflow-hidden">

      {/* Background lighting */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 right-0 h-[450px] w-[450px] rounded-full bg-[#6655ff]/15 blur-[130px]" />
        <div className="absolute bottom-0 left-0 h-[350px] w-[350px] rounded-full bg-[#367bff]/10 blur-[120px]" />
      </div>

      {/* Dashboard content */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-12 lg:px-10 lg:py-16">

        <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">

          {/* Accounts section */}
          <section>
            <p className="page-eyebrow text-[#9991ff]">
              ACCOUNTS
            </p>

            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Your account handoffs
            </h1>

            <p className="mt-4 max-w-xl text-[#a3afc8] leading-7">
              Open an account to review the promises, decisions,
              and history that need continuity.
            </p>

            {/* Account list */}
            <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.10]">

              {accounts.length ? (
                accounts.map((account) => (
                  <Link
                    key={account.slug}
                    to="/accounts/$slug"
                    params={{ slug: account.slug }}
                    className="group flex items-center justify-between gap-4 rounded-xl px-4 py-5 transition-all duration-200 hover:bg-white/[0.05]"
                  >
                    <div>
                      <p className="font-semibold text-white transition-colors group-hover:text-[#aaa2ff]">
                        {account.name}
                      </p>

                      <p className="mt-2 text-sm text-[#91a0bc]">
                        {statsByAccount[account.slug]?.interactions ?? 0} sources imported
                        <span className="mx-2 text-white/30">·</span>
                        Latest source{" "}
                        {formatDate(
                          statsByAccount[account.slug]?.latestInteraction ?? null
                        )}
                      </p>
                    </div>

                    <ArrowRight
                      size={20}
                      className="shrink-0 text-[#8e88ff] transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                ))
              ) : (
                <p className="py-8 text-sm text-[#a3afc8]">
                  No accounts yet. Create one to begin.
                </p>
              )}
            </div>
          </section>

          {/* New account card */}
          <aside
            id="new-account"
            className="order-first h-fit rounded-2xl border border-white/[0.12] bg-[#111a2e]/80 p-6 shadow-2xl shadow-black/20 backdrop-blur-xl lg:order-none"
          >
            <div className="mb-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#8c7aff]/30 bg-[#7565ff]/15">
                <ArrowRight size={21} className="text-[#a99cff]" />
              </div>

              <h2 className="text-lg font-semibold text-white">
                New account
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#98a6c0]">
                Create an account to start organizing your promises,
                decisions, and conversations.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4">

              <label
                className="block text-sm font-medium text-[#d8def0]"
                htmlFor="account-name"
              >
                Account name
              </label>

              <input
                id="account-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter account name"
                className="w-full rounded-xl border border-white/[0.13] bg-[#080f20] px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-[#66748e] focus:border-[#8175ff] focus:ring-2 focus:ring-[#8175ff]/20"
                required
              />

              <button
                type="submit"
                disabled={busy}
                className="action-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Creating…" : "Create account"}
                {!busy && <ArrowRight size={17} />}
              </button>

              {error ? (
                <p role="alert" className="text-sm text-red-400">
                  {error}
                </p>
              ) : null}
            </form>
          </aside>

        </div>
      </div>
    </main>
  );
}
