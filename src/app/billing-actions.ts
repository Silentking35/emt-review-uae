"use server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { PLANS } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl, stripe } from "@/lib/stripe";
import { logActivity } from "@/lib/activity";

export async function startCheckout(formData: FormData) {
  const { user, profile } = await getViewer();
  if (!user) redirect("/signup");
  const plan = PLANS.find((p) => p.key === formData.get("plan"));
  const price = plan && process.env[plan.env];
  if (!plan || !price) redirect("/pricing?error=" + encodeURIComponent("That plan isn't available yet."));

  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id, source").eq("user_id", user.id).maybeSingle();
  let customer = sub?.stripe_customer_id as string | undefined;
  if (!customer) {
    const c = await stripe().customers.create({ email: user.email, name: profile?.full_name || undefined, metadata: { user_id: user.id } });
    customer = c.id;
    // During a free trial only store the customer id, so the trial keeps running if checkout is abandoned.
    // The webhook replaces the trial with the paid subscription once payment succeeds.
    if (sub?.source === "trial") await admin.from("subscriptions").update({ stripe_customer_id: customer }).eq("user_id", user.id);
    else await admin.from("subscriptions").upsert({ user_id: user.id, stripe_customer_id: customer, source: "stripe", status: "inactive" });
  }

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id, plan: plan.key } },
    metadata: { user_id: user.id, plan: plan.key },
    success_url: `${siteUrl()}/study?message=${encodeURIComponent("Payment received. Welcome aboard!")}`,
    cancel_url: `${siteUrl()}/pricing`,
    allow_promotion_codes: true,
  });
  logActivity({ actorId: user.id, category: "billing", action: "started checkout", targetType: "plan", targetId: plan.key });
  redirect(session.url!);
}

export async function openBillingPortal() {
  const { user } = await getViewer();
  if (!user) redirect("/login");
  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!sub?.stripe_customer_id) redirect("/pricing");
  const portal = await stripe().billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${siteUrl()}/account` });
  logActivity({ actorId: user.id, category: "billing", action: "opened billing portal" });
  redirect(portal.url);
}
