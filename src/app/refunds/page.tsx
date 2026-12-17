/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Legal, { CONTACT } from "@/components/Legal";
import { TRIAL_DAYS } from "@/lib/constants";

export const metadata = { title: "Refund policy" };

export default function Refunds() {
  return (
    <Legal title="Refund policy" sections={[
      ["Free trial", <p key="t">The {TRIAL_DAYS}-day free trial costs nothing and needs no card, so there is nothing to cancel or refund. It simply ends. The 7-day refund below still applies to your first payment if you subscribe after the trial.</p>],
      ["Cancelling", <p key="a">You can cancel any time from your account page. Your access continues until the end of the period you have already paid for, and you will not be charged again.</p>],
      ["7-day refund on your first payment", <p>If you are not happy, email {CONTACT} within 7 days of your first payment for a full refund. This applies once per person.</p>],
      ["Renewals", <p>Renewal charges are not refunded unless you contact us within 48 hours of the renewal and have not used the service since it renewed.</p>],
      ["Technical problems", <p>If a fault on our side stops you using the service for a significant time, we will extend your subscription or refund the affected period.</p>],
      ["How refunds are paid", <p>Refunds go back to the original card through Stripe. Banks usually take 5 to 10 working days to show them.</p>],
      ["Your legal rights", <p>This policy does not affect your rights under UAE Federal Law No. 15 of 2020 on Consumer Protection.</p>],
    ]} />
  );
}
