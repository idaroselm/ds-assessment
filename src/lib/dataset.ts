import "server-only";

/**
 * Per-candidate version of the case-study dataset (subscriptions.csv).
 *
 * Every candidate gets the same columns, the same kinds of planted data problems, and a base churn
 * rate calibrated to about 27%, so the task is equally hard for everyone. What changes per
 * candidate (from their seed) is every number and the hidden pattern itself: which of inactivity,
 * support tickets and tenure drives churn most, and whether "basic" or "pro" is the high-risk plan.
 * Conclusions shared between candidates therefore don't transfer.
 *
 * The same seed always produces the same file, so the candidate, their saved outputs and the
 * evaluator re-running their code all see identical data.
 */

export const DATASET_FILENAME = "subscriptions.csv";

type Row = Record<string, string | number>;

const COLUMNS = [
  "customer_id", "signup_month", "region", "plan", "seats", "monthly_fee", "discount_pct",
  "tenure_months", "support_tickets_90d", "days_since_last_login", "churned",
] as const;

function rng(seed: number) {
  let s = seed >>> 0;
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const pick = <T,>(arr: T[], w: number[]) => {
    let r = rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < arr.length; i++) if ((r -= w[i]) < 0) return arr[i];
    return arr[arr.length - 1];
  };
  return { rand, normal, pick };
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export type DatasetDesign = {
  /** Strongest → weakest driver of churn. */
  driverRanking: ("inactivity" | "support tickets" | "short tenure")[];
  riskyPlan: "basic" | "pro";
};

export function generateDataset(seed: number): { csv: string; design: DatasetDesign; facts: string } {
  const { rand, normal, pick } = rng(seed);

  // The hidden pattern for this candidate.
  const weights = [1.4, 1.0, 0.6];
  for (let i = weights.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [weights[i], weights[j]] = [weights[j], weights[i]];
  }
  const [wLogin, wTickets, wTenure] = weights;
  const riskyPlan: DatasetDesign["riskyPlan"] = rand() < 0.5 ? "basic" : "pro";

  const fees: Record<string, number> = { basic: 29, pro: 79, enterprise: 249 };
  const regions = ["AMER", "EMEA", "APAC", "LATAM"];
  // 1) Draw everyone's features.
  const people: { row: Row; plan: string; tickets: number; lastLogin: number; tenure: number; discount: number }[] = [];
  for (let i = 1; i <= 1200; i++) {
    const plan = pick(["basic", "pro", "enterprise"], [0.55, 0.33, 0.12]);
    const region = pick(regions, [0.45, 0.3, 0.17, 0.08]);
    const tenure = Math.max(1, Math.round(Math.abs(normal() * 14 + 16)));
    const tickets = Math.max(0, Math.round(Math.abs(normal() * 1.6 + (plan === riskyPlan ? 2.2 : 1.4))));
    const lastLogin = Math.max(0, Math.round(-Math.log(rand() || 1e-9) * (plan === "enterprise" ? 6 : 11)));
    const seats = plan === "enterprise" ? 10 + Math.round(rand() * 90) : plan === "pro" ? 1 + Math.round(rand() * 14) : 1;
    const discount = rand() < 0.2 ? 0.2 : 0;
    const month = new Date(Date.UTC(2023, Math.floor(rand() * 30), 1)).toISOString().slice(0, 7);
    people.push({
      plan, tickets, lastLogin, tenure, discount,
      row: {
        customer_id: `C${String(i).padStart(5, "0")}`, signup_month: month, region, plan, seats,
        monthly_fee: +(fees[plan] * seats * (1 - discount)).toFixed(2), discount_pct: discount * 100,
        tenure_months: tenure, support_tickets_90d: tickets, days_since_last_login: lastLogin, churned: 0,
      },
    });
  }
  // 2) Churn risk from standardized drivers, so each driver's weight is its real strength in the data
  //    (otherwise inactivity's wide spread would dominate regardless of its weight).
  const z = (vals: number[]) => {
    const m = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length) || 1;
    return vals.map((v) => (v - m) / sd);
  };
  const zLogin = z(people.map((p) => p.lastLogin));
  const zTickets = z(people.map((p) => p.tickets));
  const zTenure = z(people.map((p) => p.tenure));
  const EFFECT = 0.75; // log-odds per standard deviation, before the per-candidate weight
  const base = people.map((p, i) => ({
    row: p.row,
    lin:
      EFFECT * (wLogin * zLogin[i] + wTickets * zTickets[i] - wTenure * zTenure[i]) +
      (p.plan === riskyPlan ? 0.7 : p.plan === "enterprise" ? -0.9 : 0) - 0.4 * (p.discount > 0 ? 1 : 0) + normal() * 0.4,
  }));
  // Calibrate the intercept so the expected churn rate is 27% for every candidate.
  let lo = -10, hi = 10;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    const mean = base.reduce((s, b) => s + sigmoid(mid + b.lin), 0) / base.length;
    if (mean < 0.27) lo = mid; else hi = mid;
  }
  const intercept = (lo + hi) / 2;
  const rows: Row[] = base.map((b) => ({ ...b.row, churned: rand() < sigmoid(intercept + b.lin) ? 1 : 0 }));

  // Planted data-quality problems (same kinds and roughly the same amounts for everyone).
  const at = () => Math.floor(rand() * rows.length);
  for (let k = 0; k < 40; k++) rows[at()].days_since_last_login = "";
  for (let k = 0; k < 15; k++) rows[at()].region = "";
  for (let k = 0; k < 6; k++) rows[at()].tenure_months = -1;
  for (let k = 0; k < 8; k++) rows[at()].plan = pick(["Pro", "BASIC", "pro ", "Enterprise"], [1, 1, 1, 1]);
  for (let k = 0; k < 12; k++) rows.push({ ...rows[at()] });
  rows[at()].monthly_fee = 99999;

  const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => r[c]).join(","))].join("\n") + "\n";
  const ranking = (["inactivity", "support tickets", "short tenure"] as const)
    .map((name, i) => ({ name, w: [wLogin, wTickets, wTenure][i] }))
    .sort((a, b) => b.w - a.w)
    .map((d) => d.name);
  const design: DatasetDesign = { driverRanking: [...ranking], riskyPlan };
  return { csv, design, facts: describe(rows, design) };
}

/** Evaluator-facing summary of one candidate's dataset: what's planted and what the data shows. */
function describe(rows: Row[], design: DatasetDesign): string {
  const key = (r: Row) => COLUMNS.map((c) => r[c]).join("|");
  const seen = new Set<string>();
  let dupes = 0;
  for (const r of rows) (seen.has(key(r)) ? dupes++ : seen.add(key(r)));
  const count = (f: (r: Row) => boolean) => rows.filter(f).length;
  const badPlans = count((r) => !["basic", "pro", "enterprise"].includes(String(r.plan)));

  // "Clean" view used for the reference figures: dedupe, normalize plan labels, drop impossible values.
  const clean: Row[] = [];
  const seen2 = new Set<string>();
  for (const r of rows) {
    if (seen2.has(key(r))) continue;
    seen2.add(key(r));
    if (Number(r.tenure_months) < 0 || Number(r.monthly_fee) > 50_000) continue;
    clean.push({ ...r, plan: String(r.plan).trim().toLowerCase() });
  }
  const rate = (sub: Row[]) => (sub.length ? `${Math.round((100 * sub.filter((r) => r.churned === 1).length) / sub.length)}%` : "n/a");
  const by = (label: string, groups: [string, (r: Row) => boolean][]) =>
    `${label}: ${groups.map(([name, f]) => `${name} ${rate(clean.filter(f))}`).join(", ")}`;
  const login = (r: Row) => (r.days_since_last_login === "" ? null : Number(r.days_since_last_login));

  return [
    `Planted issues in THIS candidate's file: ${dupes} exact duplicate rows; ${count((r) => r.days_since_last_login === "")} blank days_since_last_login; ` +
      `${count((r) => r.region === "")} blank region; ${count((r) => Number(r.tenure_months) < 0)} rows with tenure_months = -1; ` +
      `${badPlans} inconsistent plan labels; ${count((r) => Number(r.monthly_fee) > 50_000)} monthly_fee = 99999.`,
    `True churn drivers (by construction): ${design.driverRanking.join(" > ")}; high-risk plan: ${design.riskyPlan}; ` +
      `enterprise and discounts are protective; region has no real effect.`,
    `Churn on the cleaned data (${clean.length} rows): overall ${rate(clean)}.`,
    by("By plan", [["basic", (r) => r.plan === "basic"], ["pro", (r) => r.plan === "pro"], ["enterprise", (r) => r.plan === "enterprise"]]),
    by("By days since last login", [["0-7", (r) => (login(r) ?? -1) >= 0 && login(r)! <= 7], ["8-30", (r) => (login(r) ?? -1) > 7 && login(r)! <= 30], [">30", (r) => (login(r) ?? -1) > 30]]),
    by("By support tickets", [["0-1", (r) => Number(r.support_tickets_90d) <= 1], ["2-3", (r) => [2, 3].includes(Number(r.support_tickets_90d))], ["4+", (r) => Number(r.support_tickets_90d) >= 4]]),
    by("By tenure", [["≤6 mo", (r) => Number(r.tenure_months) <= 6], ["7-24 mo", (r) => Number(r.tenure_months) > 6 && Number(r.tenure_months) <= 24], [">24 mo", (r) => Number(r.tenure_months) > 24]]),
    by("By region (should be flat)", [["AMER", (r) => r.region === "AMER"], ["EMEA", (r) => r.region === "EMEA"], ["APAC", (r) => r.region === "APAC"], ["LATAM", (r) => r.region === "LATAM"]]),
    `Numbers that don't match these are a sign the candidate used someone else's results.`,
  ].join("\n");
}
