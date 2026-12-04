"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  Tooltip,
} from "recharts";
import { AlertTriangle, MessageSquare, QrCode } from "lucide-react";

const OFFICER_MINI_DATA = [
  { hr: "9a", arrivals: 12, wait: 18 },
  { hr: "10a", arrivals: 19, wait: 24 },
  { hr: "11a", arrivals: 16, wait: 15 },
  { hr: "12p", arrivals: 14, wait: 12 },
];

const FORECAST_DATA = [
  { hr: "8a", load: 45 },
  { hr: "10a", load: 82 },
  { hr: "12p", load: 68 },
  { hr: "2p", load: 54 },
];

const INITIAL_QUEUE = [
  { token: "WHT-0104", status: "Gate In", eta: "6m" },
  { token: "PDY-0089", status: "Weighment", eta: "11m" },
  { token: "MST-0042", status: "Queued", eta: "17m" },
];

const SMS_MESSAGES = [
  "Slot confirmed: 10:30 AM at Ludhiana Mandi.",
  "Token WHT-0104: Proceed to Weighbridge #2.",
  "Assay Grade A recorded. Payment initiated.",
];

export function FarmerBookingPreview() {
  return (
    <div className="rounded-xl border border-home-border bg-home-bg p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-home-green">ਪੰਜਾਬੀ / हिंदी / EN</span>
        <span className="rounded bg-home-gold-light px-2 py-0.5 font-semibold text-amber-900">
          10:30 AM
        </span>
      </div>
      <div className="mt-2.5 flex items-center justify-between rounded-lg bg-home-surface p-2 shadow-sm">
        <div>
          <p className="font-bold text-home-ink">WHT-0104</p>
          <p className="text-[11px] text-home-muted">Wheat • 25 Qtl</p>
        </div>
        <QrCode className="h-7 w-7 text-home-green" aria-hidden="true" />
      </div>
    </div>
  );
}

export function OperatorConsolePreview() {
  const prefersReduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const id = setInterval(() => setTick((t) => (t + 1) % 3), 2600);
    return () => clearInterval(id);
  }, [prefersReduced]);

  return (
    <div className="space-y-1.5 rounded-xl border border-home-border bg-home-bg p-3 text-xs">
      {INITIAL_QUEUE.map((row, i) => {
        const active = i === tick;
        return (
          <div
            key={row.token}
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors ${
              active ? "bg-home-green text-white" : "bg-home-surface text-home-ink"
            }`}
          >
            <span className="font-bold">{row.token}</span>
            <span className="text-[11px] opacity-90">
              {active ? "Assay" : row.status} • {row.eta}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function LiveQueuePreview() {
  const prefersReduced = useReducedMotion();
  const [order, setOrder] = useState([1, 2, 3]);

  useEffect(() => {
    if (prefersReduced) return;
    const id = setInterval(() => {
      setOrder((prev) => [prev[1], prev[2], prev[0]]);
    }, 3000);
    return () => clearInterval(id);
  }, [prefersReduced]);

  return (
    <div className="space-y-1.5 rounded-xl border border-home-border bg-home-bg p-3 text-xs">
      {order.map((pos, idx) => (
        <motion.div
          key={pos}
          layout={!prefersReduced}
          transition={{ duration: 0.4 }}
          className="flex items-center justify-between rounded-lg bg-home-surface px-2.5 py-1.5 shadow-sm"
        >
          <span className="font-bold text-home-green">#{idx + 1}</span>
          <span className="font-medium text-home-ink">Bay {pos}</span>
          <span className="text-[11px] text-home-muted">{(idx + 1) * 5} min</span>
        </motion.div>
      ))}
    </div>
  );
}

export function OfficerDashboardPreview() {
  return (
    <div className="rounded-xl border border-home-border bg-home-bg p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold text-home-ink">Arrivals & Wait</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Load 87%
        </span>
      </div>
      <div className="grid h-24 grid-cols-2 gap-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={OFFICER_MINI_DATA}>
            <XAxis dataKey="hr" hide />
            <Tooltip />
            <Bar dataKey="arrivals" fill="#14532D" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={OFFICER_MINI_DATA}>
            <XAxis dataKey="hr" hide />
            <Tooltip />
            <Line type="monotone" dataKey="wait" stroke="#D97706" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SmartSchedulerPreview() {
  return (
    <div className="rounded-xl border border-home-border bg-home-bg p-3">
      <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-home-ink">
        <span>Hourly Forecast</span>
        <span className="text-home-green">Balanced</span>
      </div>
      <div className="h-24 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={FORECAST_DATA}>
            <XAxis dataKey="hr" tick={{ fontSize: 10 }} />
            <Tooltip />
            <Bar dataKey="load" fill="#D97706" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function NotificationsPreview() {
  const prefersReduced = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(2);

  useEffect(() => {
    if (prefersReduced) {
      setVisibleCount(SMS_MESSAGES.length);
      return;
    }
    const id = setInterval(() => {
      setVisibleCount((c) => (c >= SMS_MESSAGES.length ? 1 : c + 1));
    }, 2400);
    return () => clearInterval(id);
  }, [prefersReduced]);

  return (
    <div className="space-y-1.5 rounded-xl border border-home-border bg-home-bg p-3 text-[11px]">
      {SMS_MESSAGES.slice(0, visibleCount).map((msg, i) => (
        <motion.div
          key={msg}
          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={`flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 ${
            i % 2 === 0
              ? "bg-home-green text-white"
              : "bg-home-surface text-home-ink shadow-sm"
          }`}
        >
          <MessageSquare className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{msg}</span>
        </motion.div>
      ))}
    </div>
  );
}
