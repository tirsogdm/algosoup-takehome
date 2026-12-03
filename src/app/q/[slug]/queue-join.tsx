"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { Answers } from "@/db/schema";
import { Button } from "@/components/button";
import { ChoiceField, Stepper, TextField } from "@/components/field";
import { Map, type MapPin } from "@/components/map";
import { PillRow, Tag } from "@/components/pill";
import { ScrollFade } from "@/components/scroll-fade";
import { Shell } from "@/components/shell";
import { VenueRow } from "@/components/venue-row";
import { opensLabel } from "@/lib/queue/availability";
import type { QueueView } from "@/lib/views";
import { joinAction } from "./actions";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Queue page: the Queue's header, rules, current wait and the join form. */
export function QueueJoin({ view }: { view: QueueView }) {
  const { queue: q, availability: a } = view;
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [party, setParty] = useState(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const pins = useMemo<MapPin[]>(() => [{ id: q.id, lat: q.lat, lng: q.lng, label: q.name }], [q]);
  const centre = useMemo(() => ({ lat: q.lat, lng: q.lng }), [q.lat, q.lng]);

  const ready =
    name.trim() !== "" &&
    EMAIL.test(email.trim()) &&
    q.questions.every((question) => !question.required || (answers[question.id] ?? "").trim() !== "");

  function join() {
    setError(null);
    start(async () => {
      const result = await joinAction(q.slug, { name, email, partySize: party, answers });
      if (result.ok) router.replace(`/t/${result.token}`);
      else setError(result.message);
    });
  }

  const joinRow = (
    <div className="flex flex-col gap-2 border-t border-line px-5 pt-3 pb-5 md:px-6 md:pb-6">
      {error && <p className="text-sm text-red">{error}</p>}
      <div className="flex gap-2.5">
        <Stepper
          value={party}
          min={1}
          max={q.maxParty}
          onChange={setParty}
          format={(n) => (n === 1 ? "1 person" : `${n} people`)}
        />
        <Button className="grow py-3.5" disabled={!ready || pending} onClick={join}>
          {pending ? "Joining…" : "Join the queue"}
        </Button>
      </div>
    </div>
  );

  return (
    <Shell
      mobileScroll
      mapHeight="h-42"
      map={<Map center={centre} zoom={16} pins={pins} directionsTo={centre} />}
      footer={a.kind === "open" && joinRow}
    >
      <VenueRow name={q.name} address={q.address} photoUrl={q.photoUrl} divided={false} />

      <section className="flex flex-col gap-2 border-b border-line px-5 pt-0.5 pb-3 md:gap-2.5 md:px-6 md:pb-5">
        {q.description && <p className="text-base leading-5.25">{q.description}</p>}
        <PillRow>
          <Tag>{q.maxParty === 1 ? "Just you" : `Up to ${q.maxParty} people`}</Tag>
          <Tag>{q.arriveMinutes} min to arrive</Tag>
          <Tag>Join remotely</Tag>
          {q.todayOnly && <Tag>Today only</Tag>}
        </PillRow>
      </section>

      <section className="flex flex-col gap-1.5 border-b border-line px-5 py-3 md:gap-2 md:px-6 md:py-5">
        <span className="text-sm text-muted">Current wait</span>
        {a.kind === "open" ? (
          <>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[32px] leading-9 font-semibold tracking-[-0.03em] md:text-[56px] md:leading-15">
                {view.waitMinutes === 0 ? "No wait" : `${view.waitMinutes} min`}
              </span>
              {view.waitMinutes > 0 && <span className="text-sm text-muted">around {view.around}</span>}
            </div>
            <div className="flex items-center gap-3">
              <LineDots waiting={view.waiting} called={view.called} />
              <span className="text-base">
                <span className="font-medium">{view.waiting} waiting</span> · open until {a.closesAt}
              </span>
            </div>
          </>
        ) : (
          <>
            <span className="text-[32px] leading-9 font-semibold tracking-[-0.03em] text-muted md:text-[56px] md:leading-15">
              {a.kind === "paused" ? "Paused" : a.kind === "opens" ? opensLabel(a) : "Finished"}
            </span>
            <span className="text-base text-muted">
              {a.kind === "paused"
                ? "Joining is paused for now. People in line keep their place."
                : a.kind === "opens"
                  ? "You can join once it opens."
                  : "This queue has finished."}
            </span>
          </>
        )}
      </section>

      {a.kind === "open" && (
        <>
          <ScrollFade
            desktopOnly
            className="pt-4"
            hiddenLabel={(n) => `${n} more ${n === 1 ? "question" : "questions"} below`}
          >
            <div className="flex flex-col gap-2.5" data-fade-ignore="1">
              <TextField id="name" label="Your name" autoComplete="given-name" placeholder="Sam" value={name} onChange={(e) => setName(e.target.value)} />
              <TextField
                id="email"
                type="email"
                label="Your email, so we can tell you when you're up"
                autoComplete="email"
                placeholder="sam@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {q.questions.map((question) => (
              <div key={question.id} className="pt-2.5">
                {question.kind === "pick_one" ? (
                  <ChoiceField
                    label={question.label}
                    options={question.options}
                    value={answers[question.id]}
                    onChange={(v) => setAnswers((s) => ({ ...s, [question.id]: v }))}
                  />
                ) : (
                  <TextField
                    id={`q-${question.id}`}
                    label={question.label}
                    value={answers[question.id] ?? ""}
                    onChange={(e) => setAnswers((s) => ({ ...s, [question.id]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </ScrollFade>
        </>
      )}
    </Shell>
  );
}

/** The small dots beside the waiting count: green for the one being served, ink for those waiting. */
function LineDots({ waiting, called }: { waiting: number; called: boolean }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      {called && <span className="size-2.5 rounded-full bg-green" />}
      {Array.from({ length: Math.min(waiting, 3) }, (_, i) => (
        <span key={i} className="size-2.5 rounded-full bg-ink" />
      ))}
    </div>
  );
}
