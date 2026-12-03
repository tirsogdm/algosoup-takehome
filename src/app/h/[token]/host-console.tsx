"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import type { Question } from "@/db/schema";
import { Band, BandKey } from "@/components/band";
import { Button } from "@/components/button";
import { VenueTile } from "@/components/list-row";
import { ScrollFade } from "@/components/scroll-fade";
import { Header } from "@/components/shell";
import { UpdatesFeed, type FeedItem } from "@/components/updates-feed";
import { Reconnecting } from "@/components/venue-row";
import { clock } from "@/lib/london";
import { opensLabel } from "@/lib/queue/availability";
import { useArrivalCountdown } from "@/lib/use-countdown";
import { usePoll } from "@/lib/use-poll";
import type { HostTicket, HostView } from "@/lib/views";
import {
  callNextAction,
  closeAction,
  noShowAction,
  pauseAction,
  postUpdateAction,
  removeAction,
  servedAction,
} from "./actions";

const party = (t: HostTicket) => `${t.name}, party of ${t.partySize}`;

/** "Hardback, no photo, “For Grace”": pick-one answers first, then short text in quotes. */
function answerSummary(t: HostTicket, questions: Question[]): string {
  const picks = questions.filter((q) => q.kind === "pick_one" && t.answers[q.id]).map((q) => t.answers[q.id]);
  const texts = questions.filter((q) => q.kind === "short_text" && t.answers[q.id]).map((q) => `“${t.answers[q.id]}”`);
  return [...picks.map((p, i) => (i === 0 ? p : p.charAt(0).toLowerCase() + p.slice(1))), ...texts].join(", ");
}

function waited(joinedAt: string, now: string): string {
  const m = Math.floor((new Date(now).getTime() - new Date(joinedAt).getTime()) / 60_000);
  return m < 1 ? "Just now" : `${m} min`;
}

/** The host console: one loop of Call next, then Served or No-show; Updates; pause and close. */
export function HostConsole({ token, initial }: { token: string; initial: HostView }) {
  const { data: view, reconnecting, refresh } = usePoll<HostView>(`/api/host/${token}`, initial);
  const { queue: q, availability: a, called, waiting } = view;
  const [pending, start] = useTransition();
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const closed = q.state === "closed";
  const paused = q.state === "paused";

  const run = (action: () => Promise<{ ok: boolean }>, after?: () => void) =>
    start(async () => {
      await action();
      after?.();
      await refresh();
    });

  const callNext = () => run(() => callNextAction(token));
  const remove = (t: HostTicket) => {
    if (window.confirm(`Take ${t.name} out of the line?`)) run(() => removeAction(token, t.id), () => setSelected(null));
  };
  const post = () => {
    if (draft.trim()) run(() => postUpdateAction(token, draft), () => (setDraft(""), setComposing(false)));
  };
  const close = () => {
    if (window.confirm("Close the queue? Everyone still waiting will be told it has closed.")) run(() => closeAction(token));
  };

  const items = useMemo<FeedItem[]>(
    () => view.updates.map((u) => ({ id: u.id, time: clock(new Date(u.at)), tone: "host", body: u.body })),
    [view.updates],
  );

  const next = waiting[0];
  const callNextButton = (
    <Button className="w-full md:w-auto md:px-5" disabled={pending || closed || !next} onClick={callNext}>
      {next ? `Call next: ${next.name}` : "Nobody waiting"}
    </Button>
  );
  const pauseButton = (
    <Button look="secondary" className="grow basis-0" disabled={pending || closed} onClick={() => run(() => pauseAction(token, !paused))}>
      {paused ? "Resume joining" : "Pause joining"}
    </Button>
  );
  const closeButton = !closed && (
    <div className="flex justify-center">
      <Button look="danger" disabled={pending} onClick={close}>
        Close the queue
      </Button>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="flex min-h-0 w-full shrink-0 flex-col md:w-[440px] md:border-r md:border-line">
        <Header tag="Host" right={<Reconnecting show={reconnecting} />} className="border-b border-line" />

        <div className="flex items-center gap-3 border-b border-line px-5 py-3.5 md:px-6">
          <VenueTile name={q.name} photoUrl={q.photoUrl} />
          <div className="flex min-w-0 grow basis-0 flex-col">
            <span className="truncate text-lg font-medium tracking-[-0.015em]">{q.name}</span>
            <span className="truncate text-sm text-muted">
              <span className="font-medium text-ink">{waiting.length} waiting</span>
              {a.kind === "open" && <> · open until {a.closesAt}</>}
            </span>
          </div>
          <StatePill view={view} />
        </div>

        {closed ? (
          <section className="flex flex-col gap-1 border-b border-line px-5 py-5 md:px-6">
            <span className="text-lg font-medium">This queue is closed</span>
            <span className="text-base text-muted">Everyone still waiting has been told. Thanks for running it.</span>
          </section>
        ) : (
          called && (
            <CalledBand
              ticket={called}
              summary={answerSummary(called, q.questions)}
              arriveMinutes={q.arriveMinutes}
              serverNow={view.now}
              disabled={pending}
              onServed={() => run(() => servedAction(token, called.id))}
              onNoShow={() => run(() => noShowAction(token, called.id))}
            />
          )
        )}

        {/* Mobile: Waiting, then Updates, in one scrolling section. */}
        <ScrollFade className="pt-4 md:hidden" hiddenLabel={(n) => `${n} more below`}>
          <SectionHead title="Waiting" aside="Longest first" />
          {waiting.length === 0 && <Empty>Nobody waiting right now.</Empty>}
          {waiting.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelected(selected === t.id ? null : t.id)}
              className="flex w-full items-center gap-3 border-b border-line py-2.5 text-left"
            >
              <span className="w-6 shrink-0 text-base font-medium tabular-nums">{i + 1}</span>
              <span className="flex min-w-0 grow basis-0 flex-col">
                <span className="truncate text-base font-medium">{party(t)}</span>
                <span className="truncate text-xs text-muted">{answerSummary(t, q.questions)}</span>
              </span>
              <span className="w-20 shrink-0 text-right text-sm text-muted">
                {selected === t.id ? (
                  <span role="button" className="font-medium text-red" onClick={(e) => (e.stopPropagation(), remove(t))}>
                    Remove
                  </span>
                ) : (
                  waited(t.joinedAt, view.now)
                )}
              </span>
            </button>
          ))}
          <div className="pt-6" data-fade-ignore="1">
            <SectionHead title="Updates" aside="Newest first" />
          </div>
          {items.length === 0 ? <Empty>No updates yet.</Empty> : <UpdatesFeed items={items} />}
        </ScrollFade>

        {/* Desktop: the Updates composer and history sit in the panel. */}
        <div className="hidden min-h-0 grow flex-col md:flex">
          <div className="flex flex-col gap-2.5 px-6 pt-5 pb-2">
            <span className="text-sm font-medium text-muted">Updates</span>
            <Composer draft={draft} setDraft={setDraft} onPost={post} disabled={pending || closed} />
          </div>
          <ScrollFade hiddenLabel={(n) => `${n} earlier ${n === 1 ? "update" : "updates"} below`}>
            <UpdatesFeed items={items} />
          </ScrollFade>
        </div>

        {/* Bottom actions. */}
        {!closed && (
          <div className="flex flex-col gap-2.5 border-t border-line px-5 pt-3.5 pb-6 md:px-6">
            <div className="flex flex-col gap-2.5 md:hidden">
              {composing ? (
                <>
                  <Composer draft={draft} setDraft={setDraft} onPost={post} disabled={pending} autoFocus />
                  <div className="flex justify-center">
                    <Button look="danger" className="text-muted" onClick={() => (setComposing(false), setDraft(""))}>
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  {callNextButton}
                  <div className="flex gap-2">
                    <Button look="secondary" className="grow basis-0" disabled={pending} onClick={() => setComposing(true)}>
                      Post an update
                    </Button>
                    {pauseButton}
                  </div>
                  {closeButton}
                </>
              )}
            </div>
            <div className="hidden flex-col gap-2.5 md:flex">
              <span className="text-sm font-medium text-muted">Need a break?</span>
              <div className="flex">{pauseButton}</div>
              {closeButton}
            </div>
          </div>
        )}
      </aside>

      {/* Desktop: the waiting list as a table, one column per Question. */}
      <section className="hidden min-w-0 grow flex-col md:flex">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-baseline gap-2.5">
            <span className="text-lg font-medium">Waiting</span>
            <span className="text-xs text-muted">Longest first</span>
          </div>
          {!closed && callNextButton}
        </div>
        <div className="min-h-0 grow overflow-y-auto px-6 pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {waiting.length === 0 ? (
            <Empty>Nobody waiting right now.</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="w-8 py-3 font-normal" />
                  <th className="py-3 font-normal">Name</th>
                  {q.questions.map((question) => (
                    <th key={question.id} className="py-3 pr-4 font-normal">
                      {question.label.replace(/ \(optional\)$/, "")}
                    </th>
                  ))}
                  <th className="py-3 text-right font-normal">Waited</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {waiting.map((t, i) => (
                  <tr key={t.id} className="group border-t border-line hover:bg-surface/70">
                    <td className="py-3 font-medium tabular-nums">{i + 1}</td>
                    <td className="py-3 font-medium">{party(t)}</td>
                    {q.questions.map((question) => (
                      <td key={question.id} className="py-3 pr-4">
                        {t.answers[question.id] ?? ""}
                      </td>
                    ))}
                    <td className="py-3 text-right text-muted">{waited(t.joinedAt, view.now)}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={pending || closed}
                        onClick={() => remove(t)}
                        className="font-medium text-red opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function CalledBand({
  ticket,
  summary,
  arriveMinutes,
  serverNow,
  disabled,
  onServed,
  onNoShow,
}: {
  ticket: HostTicket;
  summary: string;
  arriveMinutes: number;
  serverNow: string;
  disabled: boolean;
  onServed: () => void;
  onNoShow: () => void;
}) {
  const left = useArrivalCountdown(ticket.calledAt!, arriveMinutes, serverNow);
  return (
    <Band
      tone="green"
      lead={
        <>
          <BandKey>Called {ticket.name}</BandKey>, party of {ticket.partySize}
          {summary && `, ${summary.toLowerCase()}`}
        </>
      }
      figure={left}
      note="left to arrive"
    >
      <div className="grid grid-cols-2 gap-2">
        <Button look="onBand" disabled={disabled} onClick={onServed}>
          Served
        </Button>
        <Button look="onBandOutline" disabled={disabled} onClick={onNoShow}>
          No-show
        </Button>
      </div>
    </Band>
  );
}

function StatePill({ view }: { view: HostView }) {
  const a = view.availability;
  if (view.queue.state === "closed" || a.kind === "finished") return <Pill tone="muted">Closed</Pill>;
  if (a.kind === "paused") return <Pill tone="muted">Paused</Pill>;
  if (a.kind === "opens") return <Pill tone="muted">{opensLabel(a)}</Pill>;
  return <Pill tone="green">Open</Pill>;
}

function Pill({ tone, children }: { tone: "green" | "muted"; children: ReactNode }) {
  const look = tone === "green" ? "bg-green-soft text-green" : "bg-surface text-muted";
  return (
    <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${look}`}>
      <span className={`size-1.5 rounded-full ${tone === "green" ? "bg-green" : "bg-faint"}`} />
      {children}
    </span>
  );
}

function Composer({
  draft,
  setDraft,
  onPost,
  disabled,
  autoFocus,
}: {
  draft: string;
  setDraft: (s: string) => void;
  onPost: () => void;
  disabled: boolean;
  autoFocus?: boolean;
}) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onPost();
      }}
    >
      <input
        aria-label="Update for everyone waiting"
        placeholder="e.g. Running 5 minutes behind"
        value={draft}
        maxLength={280}
        autoFocus={autoFocus}
        onChange={(e) => setDraft(e.target.value)}
        className="min-w-0 grow rounded-[10px] border border-edge px-3 py-2.5 text-base outline-none placeholder:text-faint focus:border-cobalt"
      />
      <Button type="submit" className="px-4" disabled={disabled || !draft.trim()}>
        Post
      </Button>
    </form>
  );
}

function SectionHead({ title, aside }: { title: string; aside: string }) {
  return (
    <div className="flex items-baseline justify-between pb-1" data-fade-ignore="1">
      <span className="text-sm font-medium text-muted">{title}</span>
      <span className="text-xs text-muted">{aside}</span>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-base text-muted" data-fade-ignore="1">{children}</p>;
}
