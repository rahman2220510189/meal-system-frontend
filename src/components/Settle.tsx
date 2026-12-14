"use client";
import { useRouter } from "next/navigation";
import { HandCoins, Undo2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useMess } from "@/lib/mess";
import { useSummary } from "@/lib/hooks";
import { Money, Panel, cx } from "./ui";

/** Opens the deposits page in the running month with the form filled in. */
export function useSettle() {
  const router = useRouter();
  const { months, setMonthId } = useMess();
  const openMonth = months.find((m) => m.status === "OPEN") ?? null;
  return {
    openMonth,
    go(type: "refund" | "deposit", membershipId: string | null, amount: number) {
      if (!openMonth) return;
      setMonthId(openMonth.id);
      const a = Math.round(Math.abs(amount) * 100) / 100;
      const q = new URLSearchParams({ new: type, amount: String(a) });
      if (membershipId) q.set("member", membershipId);
      router.push(`/deposits?${q.toString()}`);
    },
  };
}

/** One button: pay back a plus, or collect a due. Nothing when the balance is square. */
export function SettleButton({ membershipId, balance, className }: { membershipId: string; balance: number; className?: string }) {
  const { t, fmt } = useI18n();
  const { go, openMonth } = useSettle();
  if (!openMonth || Math.abs(balance) < 0.5) return null;
  const refund = balance > 0;
  return (
    <button
      type="button"
      onClick={() => go(refund ? "refund" : "deposit", membershipId, balance)}
      className={cx(
        "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold whitespace-nowrap",
        refund ? "bg-plus-soft text-plus hover:brightness-95" : "bg-due-soft text-due hover:brightness-95",
        className,
      )}
    >
      {refund ? <Undo2 className="size-3.5" /> : <HandCoins className="size-3.5" />}
      {refund ? t.entries.settleRefund(fmt.money(balance)) : t.entries.settleCollect(fmt.money(-balance))}
    </button>
  );
}

/** Admin panel listing everyone who is owed or owes, with a settle button each — for the running month. */
export function SettlePanel() {
  const { t } = useI18n();
  const { openMonth } = useSettle();
  const { data } = useSummary(openMonth?.id ?? null);
  if (!openMonth || !data) return null;
  const rows = data.members.filter((m) => Math.abs(m.balance) >= 0.5).sort((a, b) => b.balance - a.balance);
  if (!rows.length) return null;
  return (
    <Panel className="mt-6">
      <div className="px-5 pt-5">
        <h2 className="font-display text-xl font-bold">{t.entries.settleTitle}</h2>
        <p className="text-[15px] text-ink-2">{t.entries.settleBody}</p>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {rows.map((m) => (
          <li key={m.membershipId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <span className="font-semibold">{m.name}</span>
            <span className="flex items-center gap-3">
              <Money value={m.balance} sign className="font-display text-lg font-bold" />
              <SettleButton membershipId={m.membershipId} balance={m.balance} />
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
