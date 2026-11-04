import "server-only";
import { randomBytes, randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Candidate } from "./types";

/**
 * Persistence for candidates and their answers.
 * Uses Supabase when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set,
 * otherwise a JSON file in .data/ (local development only).
 * All access is server-side; the browser never talks to the database directly.
 */
interface Store {
  list(): Promise<Candidate[]>;
  getById(id: string): Promise<Candidate | null>;
  getByToken(token: string): Promise<Candidate | null>;
  insert(c: Candidate): Promise<Candidate>;
  update(id: string, patch: Partial<Candidate>): Promise<Candidate>;
}

const TABLE = "candidates";

class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  private check<T>(res: { data: T; error: { message: string } | null }): T {
    if (res.error) throw new Error(`Database error: ${res.error.message}`);
    return res.data;
  }
  async list() {
    return this.check(await this.db.from(TABLE).select("*").order("created_at", { ascending: false })) as Candidate[];
  }
  async getById(id: string) {
    return this.check(await this.db.from(TABLE).select("*").eq("id", id).maybeSingle()) as Candidate | null;
  }
  async getByToken(token: string) {
    return this.check(await this.db.from(TABLE).select("*").eq("token", token).maybeSingle()) as Candidate | null;
  }
  async insert(c: Candidate) {
    return this.check(await this.db.from(TABLE).insert(c).select().single()) as Candidate;
  }
  async update(id: string, patch: Partial<Candidate>) {
    return this.check(await this.db.from(TABLE).update(patch).eq("id", id).select().single()) as Candidate;
  }
}

class FileStore implements Store {
  private file = path.join(process.cwd(), ".data", "db.json");
  private async read(): Promise<Candidate[]> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8"));
    } catch {
      return [];
    }
  }
  private async write(rows: Candidate[]) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = this.file + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(rows, null, 2));
    await fs.rename(tmp, this.file);
  }
  async list() {
    return (await this.read()).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async getById(id: string) {
    return (await this.read()).find((c) => c.id === id) ?? null;
  }
  async getByToken(token: string) {
    return (await this.read()).find((c) => c.token === token) ?? null;
  }
  async insert(c: Candidate) {
    const rows = await this.read();
    rows.push(c);
    await this.write(rows);
    return c;
  }
  async update(id: string, patch: Partial<Candidate>) {
    const rows = await this.read();
    const i = rows.findIndex((c) => c.id === id);
    if (i < 0) throw new Error("Candidate not found");
    rows[i] = { ...rows[i], ...patch };
    await this.write(rows);
    return rows[i];
  }
}

let store: Store | null = null;
export function db(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    store = new SupabaseStore(createClient(url, key, { auth: { persistSession: false } }));
  } else {
    if (process.env.NODE_ENV === "production" && !process.env.ALLOW_FILE_STORE) {
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in production.");
    }
    store = new FileStore();
  }
  return store;
}

export function newCandidate(input: {
  name: string;
  email: string | null;
  timeLimitMinutes: number;
  expiresAt: Date;
}): Candidate {
  return {
    id: randomUUID(),
    // 24 random bytes => 32-char unguessable URL token
    token: randomBytes(24).toString("base64url"),
    name: input.name,
    email: input.email,
    time_limit_minutes: input.timeLimitMinutes,
    expires_at: input.expiresAt.toISOString(),
    created_at: new Date().toISOString(),
    started_at: null,
    submitted_at: null,
    answers: {},
    meta: {},
    scores: {},
    overall_feedback: null,
    scored_by: null,
    scored_at: null,
  };
}
