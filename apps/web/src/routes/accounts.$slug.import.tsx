import { Chats, EnvelopeSimple, FileText, type Icon, Phone } from "@phosphor-icons/react";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AccountHeader, AccountNav, SampleBanner } from "../components/account-nav";
import { importPreviewRow } from "../lib/format";
import {
  getAccounts,
  getAppMode,
  getImportedInteractions,
  getPipelineStats,
  previewImport,
  runImport,
} from "../lib/server";

const typeIcons: Record<string, Icon> = {
  email: EnvelopeSimple,
  slack: Chats,
  call: Phone,
  meeting: Phone,
  note: FileText,
};

type Upload = { name: string; data: Uint8Array<ArrayBuffer> };
export const Route = createFileRoute("/accounts/$slug/import")({
  head: () => ({ meta: [{ title: "Sources — Waada" }] }),
  loader: async ({ params }) => {
    const [accounts, stats, interactions, mode] = await Promise.all([
      getAccounts(),
      getPipelineStats({ data: { account: params.slug } }),
      getImportedInteractions({ data: { account: params.slug } }),
      getAppMode(),
    ]);
    if (!accounts.some((account) => account.slug === params.slug)) throw notFound();
    return { accounts, stats, interactions, mode };
  },
  component: ImportPage,
});
function ImportPage() {
  const { slug } = Route.useParams();
  const router = useRouter();
  const { accounts, interactions, stats, mode } = Route.useLoaderData();
  const accountName = accounts.find((account) => account.slug === slug)?.name ?? slug;
  const [files, setFiles] = useState<Upload[]>([]);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewImport>>>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function collect(input: FileList | null) {
    if (!input || input.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const uploaded = await Promise.all(
        [...input].map(async (file) => ({
          name: file.name,
          data: new Uint8Array(await file.arrayBuffer()),
        })),
      );
      setFiles(uploaded);
      setPreview(await previewImport({ data: { account: slug, files: uploaded } }));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Something went wrong. Check the server log.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const outcome = await runImport({ data: { account: slug, files } });
      setPreview(undefined);
      setFiles([]);
      await router.invalidate();
      setMessage(
        `${outcome.crmSaved ? "CRM record saved. " : ""}Imported ${outcome.report.added}; skipped ${outcome.report.skipped}.${outcome.report.errors.length ? ` ${outcome.report.errors.join(" ")}` : ""}`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Something went wrong. Check the server log.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SampleBanner active={mode.fakeCore} />
      <AccountHeader
        account={accountName}
        interactions={stats.interactions}
        latestInteraction={stats.latestInteraction}
      />
      <AccountNav account={slug} />
      <h2 className="text-xl font-semibold">Sources</h2>
      {!interactions.length ? (
        <p className="mt-2 text-[#5f5f5b]">
          Add the departed rep&apos;s emails, Slack exports and call transcripts to build the brief.
        </p>
      ) : null}
      <label
        htmlFor="files"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void collect(event.dataTransfer.files);
        }}
        className="mt-6 flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-[#94948f] bg-[#f7f6f3] px-6 py-12 text-center transition hover:border-[#171716] focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-[#171716]"
      >
        <span className="font-semibold">Drop files here or choose files</span>
        <span className="mt-1 text-sm text-[#5f5f5b]">
          Emails (.eml), Slack exports (.json), transcripts (.txt, .md, .vtt), audio, or crm.json
        </span>
        <input
          id="files"
          type="file"
          multiple
          accept=".eml,.json,.txt,.md,.vtt,.mp3,.m4a,.wav,.webm"
          className="sr-only"
          onChange={(e) => {
            void collect(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {busy ? (
        <p role="status" className="mt-4 text-sm text-[#5f5f5b]">
          Processing files…
        </p>
      ) : null}
      {files.length ? (
        <p className="mt-3 text-sm text-[#5f5f5b]">
          Selected: {files.map((file) => file.name).join(", ")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="alert-error mt-4">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="alert-success mt-4">
          {message}
        </p>
      ) : null}
      {preview ? (
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Review {preview.interactions.length}{" "}
              {preview.interactions.length === 1 ? "interaction" : "interactions"}
            </h2>
            <button
              type="button"
              disabled={!files.length || busy || preview.interactions.length === 0}
              onClick={submit}
              className="action-secondary rounded-md px-4 py-2 font-semibold disabled:opacity-60"
            >
              {busy ? "Importing…" : "Import"}
            </button>
          </div>
          {preview.errors.length ? (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {preview.errors.join(" ")}
            </p>
          ) : null}
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#eaeaea] bg-white">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="bg-[#f7f6f3]">
                <tr>
                  <th scope="col" className="p-3">
                    Date
                  </th>
                  <th scope="col" className="p-3">
                    Type
                  </th>
                  <th scope="col" className="p-3">
                    Title
                  </th>
                  <th scope="col" className="p-3">
                    Participants
                  </th>
                </tr>
              </thead>
              <tbody>
                {preview.interactions.map((interaction) => {
                  const row = importPreviewRow(interaction);
                  return (
                    <tr key={interaction.sourceId} className="border-t">
                      <td className="p-3">{row.date}</td>
                      <td className="p-3 capitalize">{row.type}</td>
                      <td className="p-3 font-medium">{row.title}</td>
                      <td className="p-3 text-[#5f5f5b]">{row.participants}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {interactions.length ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Already imported</h2>
          <div className="mt-3 divide-y border-y border-[#eaeaea]">
            {interactions.map((interaction) => {
              const Icon = typeIcons[interaction.type] ?? FileText;
              return (
                <article
                  key={interaction.sourceId}
                  className="flex items-center gap-3 py-3 text-sm"
                >
                  <Icon size={17} weight="bold" aria-hidden="true" />
                  <span className="w-24 shrink-0 text-[#5f5f5b]">
                    {importPreviewRow(interaction).date}
                  </span>
                  <span className="w-16 shrink-0 capitalize text-[#5f5f5b]">
                    {interaction.type}
                  </span>
                  <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                    {interaction.title}
                  </span>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </>
  );
}
