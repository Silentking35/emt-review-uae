/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Legal, { CONTACT } from "@/components/Legal";
import { TRIAL_DAYS } from "@/lib/constants";

export const metadata = { title: "Refund policy", alternates: { canonical: "/refunds" } };

export default function Refunds() {
  return (
    <Legal title="Refund policy" arabic={{
      title: "ملخص سياسة الاسترداد",
      points: [
        `التجربة المجانية لمدة ${TRIAL_DAYS} أيام مجانية ولا تتطلب بطاقة، لذلك لا يوجد ما يُلغى أو يُسترد. تنتهي تلقائياً.`,
        "يمكنك إلغاء الاشتراك في أي وقت من صفحة حسابك، ويستمر وصولك حتى نهاية الفترة المدفوعة دون أي خصم إضافي.",
        "استرداد كامل لأول دفعة إذا طلبته خلال 7 أيام من الدفع، مرة واحدة لكل شخص.",
        "رسوم التجديد لا تُسترد إلا إذا تواصلت معنا خلال 48 ساعة من التجديد ولم تستخدم الخدمة بعده.",
        "يُعاد المبلغ إلى وسيلة الدفع الأصلية عبر مزود الدفع، وقد يستغرق ظهوره من 5 إلى 10 أيام عمل.",
        "هذه السياسة لا تؤثر على حقوقك بموجب قانون المستهلك الفلبيني وقانون المعاملات عبر الإنترنت لسنة 2023، ولا على حقوقك بموجب القانون الاتحادي الإماراتي رقم 15 لسنة 2020 بشأن حماية المستهلك إذا كنت مقيماً في الإمارات.",
        `للتواصل: ${CONTACT}`,
      ],
    }} sections={[
      ["Free trial", <p key="t">The {TRIAL_DAYS}-day free trial costs nothing and needs no card, so there is nothing to cancel or refund. It simply ends. The 7-day refund below still applies to your first payment if you subscribe after the trial.</p>],
      ["Cancelling", <p key="a">You can cancel any time from your account page. Your access continues until the end of the period you have already paid for, and you will not be charged again.</p>],
      ["7-day refund on your first payment", <p>If you are not happy, email {CONTACT} within 7 days of your first payment for a full refund. This applies once per person.</p>],
      ["Renewals", <p>Renewal charges are not refunded unless you contact us within 48 hours of the renewal and have not used the service since it renewed.</p>],
      ["Technical problems", <p>If a fault on our side stops you using the service for a significant time, we will extend your subscription or refund the affected period.</p>],
      ["How refunds are paid", <p>Refunds go back to the original payment method through our payment provider, in the currency you paid. Banks usually take 5 to 10 working days to show them. We do not charge a fee for refunds.</p>],
      ["Your legal rights", <p>This policy adds to, and does not reduce, your rights under the Philippine Consumer Act (Republic Act No. 7394) and the Internet Transactions Act of 2023 (Republic Act No. 11967), or, if you live in the UAE, under UAE Federal Law No. 15 of 2020 on Consumer Protection. If the service is not as described or does not work, you can ask for a fix or a refund under those laws even outside the periods above.</p>],
    ]} />
  );
}
