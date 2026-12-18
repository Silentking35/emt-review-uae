import type Stripe from "stripe";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";

async function syncSubscription(sub: Stripe.Subscription) {
  const admin = createAdminClient();
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = sub.metadata?.user_id;
  if (!userId) {
    const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customer).maybeSingle();
    userId = data?.user_id;
  }
  if (!userId) return;
  const { data: before } = await admin.from("subscriptions").select("status, plan, cancel_at_period_end").eq("user_id", userId).maybeSingle();
  const periodEnd = Math.max(...sub.items.data.map((i) => i.current_period_end ?? 0));
  await admin.from("subscriptions").upsert({
    user_id: userId,
    source: "stripe",
    status: sub.status,
    plan: sub.metadata?.plan ?? null,
    stripe_customer_id: customer,
    stripe_subscription_id: sub.id,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  });
  if (before?.status !== sub.status || before?.plan !== (sub.metadata?.plan ?? null) || before?.cancel_at_period_end !== sub.cancel_at_period_end) {
    logActivity({ actorId: null, actorRole: "system", category: "billing", action: "subscription updated by Stripe", targetType: "user", targetId: userId,
      detail: `${sub.id} · status ${before?.status ?? "none"} → ${sub.status}${sub.metadata?.plan ? ` · plan ${sub.metadata.plan}` : ""}${sub.cancel_at_period_end ? " · cancels at period end" : ""}` });
  }
}

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (s.subscription) {
        const id = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        await syncSubscription(await stripe().subscriptions.retrieve(id));
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object);
      break;
  }
  return NextResponse.json({ received: true });
}
