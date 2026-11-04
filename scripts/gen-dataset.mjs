// Generates public/datasets/subscriptions.csv: a synthetic SaaS churn dataset
// with deliberate data-quality issues for candidates to find.
import { writeFileSync } from "fs";

let seed = 20261104;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
const pick = (arr, w) => {
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < arr.length; i++) if ((r -= w[i]) < 0) return arr[i];
  return arr.at(-1);
};

const plans = { basic: 29, pro: 79, enterprise: 249 };
// Note: avoid "NA" as a code, because pandas reads it as missing by default.
const regions = ["AMER", "EMEA", "APAC", "LATAM"];
const rows = [];
for (let i = 1; i <= 1200; i++) {
  const plan = pick(Object.keys(plans), [0.55, 0.33, 0.12]);
  const region = pick(regions, [0.45, 0.3, 0.17, 0.08]);
  const tenure = Math.max(1, Math.round(Math.abs(normal() * 14 + 16)));
  const tickets = Math.max(0, Math.round(Math.abs(normal() * 1.6 + (plan === "basic" ? 2.2 : 1.4))));
  const lastLogin = Math.max(0, Math.round(-Math.log(rand() || 1e-9) * (plan === "enterprise" ? 6 : 11)));
  const seats = plan === "enterprise" ? 10 + Math.round(rand() * 90) : plan === "pro" ? 1 + Math.round(rand() * 14) : 1;
  const discount = rand() < 0.2 ? 0.2 : 0;
  // Churn drivers: inactivity, tickets, basic plan, short tenure; discount slightly protective.
  const logit = -2.4 + 0.075 * lastLogin + 0.32 * tickets + (plan === "basic" ? 0.7 : plan === "enterprise" ? -0.9 : 0)
    - 0.035 * tenure - 0.4 * (discount > 0) + normal() * 0.4;
  const churned = rand() < 1 / (1 + Math.exp(-logit)) ? 1 : 0;
  const month = new Date(Date.UTC(2023, Math.floor(rand() * 30), 1)).toISOString().slice(0, 7);
  rows.push({
    customer_id: `C${String(i).padStart(5, "0")}`,
    signup_month: month,
    region,
    plan,
    seats,
    monthly_fee: +(plans[plan] * seats * (1 - discount)).toFixed(2),
    discount_pct: discount * 100,
    tenure_months: tenure,
    support_tickets_90d: tickets,
    days_since_last_login: lastLogin,
    churned,
  });
}
// Data-quality issues
for (let k = 0; k < 40; k++) rows[Math.floor(rand() * rows.length)].days_since_last_login = "";
for (let k = 0; k < 15; k++) rows[Math.floor(rand() * rows.length)].region = "";
for (let k = 0; k < 6; k++) rows[Math.floor(rand() * rows.length)].tenure_months = -1;
for (let k = 0; k < 8; k++) rows[Math.floor(rand() * rows.length)].plan = pick(["Pro", "BASIC", "pro "], [1, 1, 1]);
for (let k = 0; k < 12; k++) rows.push({ ...rows[Math.floor(rand() * rows.length)] }); // exact duplicates
rows[Math.floor(rand() * rows.length)].monthly_fee = 99999; // obvious entry error

const cols = Object.keys(rows[0]);
const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => r[c]).join(","))].join("\n") + "\n";
writeFileSync(new URL("../public/datasets/subscriptions.csv", import.meta.url), csv);
const rate = rows.reduce((s, r) => s + r.churned, 0) / rows.length;
console.log(`wrote ${rows.length} rows, churn rate ${(rate * 100).toFixed(1)}%`);
