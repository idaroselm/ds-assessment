import { db } from "@/lib/store";
import { DATASET_FILENAME, generateDataset } from "@/lib/dataset";

export const dynamic = "force-dynamic";

/** The candidate's own version of the case dataset. Only for a started attempt with a dataset seed. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; file: string }> }) {
  const { token, file } = await params;
  if (file !== DATASET_FILENAME || token.length > 100) return new Response("Not found", { status: 404 });
  const c = await db().getByToken(token);
  if (!c?.started_at || !c.meta.datasetSeed) return new Response("Not found", { status: 404 });
  return new Response(generateDataset(c.meta.datasetSeed).csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${DATASET_FILENAME}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
