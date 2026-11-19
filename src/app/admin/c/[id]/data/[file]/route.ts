import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/store";
import { DATASET_FILENAME, generateDataset } from "@/lib/dataset";

export const dynamic = "force-dynamic";

/** Evaluator copy of a candidate's dataset, so re-running their code uses the same data they had. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id, file } = await params;
  if (file !== DATASET_FILENAME) return new Response("Not found", { status: 404 });
  const c = await db().getById(id);
  if (!c?.meta.datasetSeed) return new Response("Not found", { status: 404 });
  return new Response(generateDataset(c.meta.datasetSeed).csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
