import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ASSESSMENT, variantsOf } from "@/lib/assessment";
import { COUNCIL_QUESTIONS, COUNCIL_SOURCE } from "@/lib/councilBank";
import { COUNCIL_LINKS, EXPERIENCE_ONLY } from "@/lib/council-links";
import { BankBrowser, type BankTestQuestion, type BankCouncilQuestion } from "@/components/BankBrowser";

export const dynamic = "force-dynamic";

export default async function QuestionBankPage() {
  await requireAdmin();

  // Every question in the test's bank, with where it sits in each role's test.
  const sections = [
    { roles: ["all"], roleName: "All roles (core)", entries: ASSESSMENT.core },
    ...ASSESSMENT.tracks.map((t) => ({ roles: [t.id], roleName: t.name, entries: t.questions })),
  ];
  const test: BankTestQuestion[] = sections.flatMap((s) =>
    s.entries.flatMap((e, pos) =>
      variantsOf(e).map((q, v) => ({
        question: q,
        role: s.roles[0],
        roleName: s.roleName,
        position: pos + 1,
        version: v + 1,
        nVersions: variantsOf(e).length,
        councilIds: COUNCIL_LINKS[q.id] ?? [],
      })),
    ),
  );

  const titleOf = new Map(test.map((t) => [t.question.id, t.question.title]));
  const council: BankCouncilQuestion[] = COUNCIL_QUESTIONS.map((c) => ({
    ...c,
    coveredBy: Object.entries(COUNCIL_LINKS)
      .filter(([, ids]) => ids.includes(c.id))
      .map(([id]) => ({ id, title: titleOf.get(id) ?? id })),
    experienceOnly: EXPERIENCE_ONLY.includes(c.id),
  }));

  return (
    <main className="wide">
      <p><Link href="/admin">← Dashboard</Link></p>
      <header className="admin-top">
        <div>
          <p className="eyebrow">Evaluators only · contains answer keys</p>
          <h1>Question bank</h1>
          <p className="muted">
            The council&apos;s interview questions (copied from <em>{COUNCIL_SOURCE}</em>) and every question the
            assessment can draw, linked by topic.
          </p>
        </div>
      </header>
      <BankBrowser council={council} test={test} tracks={ASSESSMENT.tracks.map((t) => ({ id: t.id, name: t.name }))} />
    </main>
  );
}
