"use client";

import Link from "next/link";
import { useMemo, useTransition } from "react";
import { Band, BandKey, DotStrip } from "@/components/band";
import { Button } from "@/components/button";
import { Map, type MapPin } from "@/components/map";
import { ScrollFade } from "@/components/scroll-fade";
import { Shell } from "@/components/shell";
import { FeedHeading, UpdatesFeed, type FeedItem } from "@/components/updates-feed";
import { Reconnecting, VenueRow } from "@/components/venue-row";
import { clock } from "@/lib/london";
import { useArrivalCountdown } from "@/lib/use-countdown";
import { usePoll } from "@/lib/use-poll";
import type { FeedRow, TicketView } from "@/lib/views";
import { goBackAction, leaveAction } from "./actions";

/** The live Ticket: band (waiting / you're up), Updates feed, and the change-of-plans actions. */
export function TicketLive({ token, initial }: { token: string; initial: TicketView }) {
  const { data: view, reconnecting, refresh } = usePoll<TicketView>(`/api/tickets/${token}`, initial);
  const { queue: q, ticket: t } = view;
  const [leaving, startLeave] = useTransition();
  const [goingBack, startGoBack] = useTransition();

  const centre = useMemo(() => ({ lat: q.lat, lng: q.lng }), [q.lat, q.lng]);
  const pins = useMemo<MapPin[]>(() => [{ id: q.id, lat: q.lat, lng: q.lng, label: q.name }], [q.id, q.lat, q.lng, q.name]);
  const items = useMemo(() => view.updates.map((u) => feedItem(u, q.name)), [view.updates, q.name]);

  const inLine = t.status === "waiting" || t.status === "called";
  const closed = q.state === "closed" && inLine;

  function leave() {
    if (!window.confirm(`Leave the queue for ${q.name}? You'll lose your place.`)) return;
    startLeave(async () => {
      await leaveAction(token);
      await refresh();
    });
  }

  const canGoBack = t.status === "called" ? view.waitingCount > 0 : (view.line?.behind ?? 0) > 0;
  function goBack() {
    startGoBack(async () => {
      await goBackAction(token);
      await refresh();
    });
  }

  const actions = (
    <div className="flex flex-col gap-2.5 border-t border-line px-5 pt-3.5 pb-6 md:px-6">
      <span className="text-sm font-medium text-muted">{t.status === "called" ? "Can't make it?" : "Change of plans?"}</span>
      <Button look="secondary" disabled={!canGoBack || goingBack || leaving} onClick={goBack}>
        {goingBack ? "Going back…" : "Go back one place"}
      </Button>
      <div className="flex justify-center">
        <Button look="danger" disabled={leaving} onClick={leave}>
          {leaving ? "Leaving…" : "Leave the queue"}
        </Button>
      </div>
    </div>
  );

  return (
    <Shell
      mobileScroll
      headerRight={<Reconnecting show={reconnecting} />}
      mapHeight="h-42"
      map={<Map center={centre} zoom={16} pins={pins} directionsTo={centre} />}
      footer={inLine && !closed && actions}
    >
      <VenueRow name={q.name} address={q.address} photoUrl={q.photoUrl} />

      {closed ? (
        <Ended title="This queue has closed" body={`${q.name} won't be calling anyone else. Sorry, and thanks for waiting.`} slug={q.slug} />
      ) : t.status === "waiting" && view.line ? (
        <Band
          tone="cobalt"
          lead={
            view.line.waitMinutes === 0 ? (
              <>
                {t.name}, <BandKey>you&apos;re next</BandKey>
              </>
            ) : (
              <>
                {t.name}, <BandKey>you&apos;re up in</BandKey> about
              </>
            )
          }
          figure={view.line.waitMinutes === 0 ? "Any minute" : `${view.line.waitMinutes} min`}
          note={view.line.waitMinutes === 0 ? undefined : `around ${view.line.around}`}
        >
          <div className="flex items-center gap-3">
            <DotStrip ahead={view.line.ahead} behind={view.line.behind} />
            <span className="grow basis-0 text-base text-white">
              {view.line.ahead === 0 ? (
                <span className="font-medium">You&apos;re at the front</span>
              ) : (
                <>
                  <span className="font-medium">{view.line.ahead} ahead</span> of you
                </>
              )}
              {view.availability.kind === "open" && <> · open until {view.availability.closesAt}</>}
            </span>
          </div>
        </Band>
      ) : t.status === "called" && t.calledAt ? (
        <CalledBand name={t.name} calledAt={t.calledAt} arriveMinutes={q.arriveMinutes} serverNow={view.now} />
      ) : (
        <Ended {...endedCopy(t.status, q.name)} slug={q.slug} />
      )}

      <ScrollFade desktopOnly className="pt-4.5" hiddenLabel={(n) => `${n} earlier ${n === 1 ? "update" : "updates"} below`}>
        <FeedHeading />
        <UpdatesFeed items={items} />
      </ScrollFade>

    </Shell>
  );
}

/** Green band with the countdown to reach the front. */
function CalledBand({ name, calledAt, arriveMinutes, serverNow }: { name: string; calledAt: string; arriveMinutes: number; serverNow: string }) {
  const left = useArrivalCountdown(calledAt, arriveMinutes, serverNow);
  return (
    <Band
      tone="green"
      lead={
        <>
          {name}, <BandKey>it&apos;s your turn</BandKey>, head to the front
        </>
      }
      figure={left}
      note="left to arrive"
    >
      <span className="text-base text-white">Give your name at the front</span>
    </Band>
  );
}

function Ended({ title, body, slug }: { title: string; body: string; slug: string }) {
  return (
    <section className="flex flex-col gap-1.5 border-b border-line px-5 py-5 md:px-6">
      <span className="text-lg font-medium">{title}</span>
      <span className="text-base text-muted">{body}</span>
      <Link href={`/q/${slug}`} className="pt-1 text-base font-medium text-cobalt">
        Back to the queue
      </Link>
    </section>
  );
}

function endedCopy(status: TicketView["ticket"]["status"], queueName: string) {
  switch (status) {
    case "served":
      return { title: "You've been served", body: `Thanks for queueing with ${queueName}. Enjoy!` };
    case "no_show":
      return { title: "We missed you", body: "You were called but didn't make it to the front in time." };
    case "removed":
      return { title: "You're no longer in the queue", body: `The host at ${queueName} took you out of the line.` };
    default:
      return { title: "You left the queue", body: "Your place has gone. You can join again if there's still time." };
  }
}

function feedItem(u: FeedRow, queueName: string): FeedItem {
  const time = clock(new Date(u.at));
  if (u.kind === "host") return { id: u.id, time, tone: "host", label: `From ${queueName}`, body: u.body };
  if (u.kind === "called") return { id: u.id, time, tone: "called", label: "You're up", body: u.body };
  if (u.kind === "joined") return { id: u.id, time, tone: "quiet", body: u.body };
  return { id: u.id, time, tone: "self", body: u.body };
}
