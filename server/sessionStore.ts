import session, { type SessionData } from "express-session";
import { sql } from "drizzle-orm";
import type { Database } from "./storage";

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// لا نكتب في القاعدة مع كل طلب: يكفي تمديد الجلسة إذا اقترب موعدها يومًا.
const TOUCH_SLACK_MS = 24 * 60 * 60 * 1000;

const expiryOf = (data: SessionData) => {
  const expires = data.cookie?.expires;
  return expires ? new Date(expires) : new Date(Date.now() + DEFAULT_TTL_MS);
};

type Callback = (err?: any) => void;

/** يحفظ جلسات الدخول في PostgreSQL حتى لا تضيع عند إعادة تشغيل الخادم. */
export class DbSessionStore extends session.Store {
  constructor(private db: Database) {
    super();
  }

  async ensureTable() {
    await this.db.execute(sql`create table if not exists user_sessions (
      sid varchar primary key, sess jsonb not null, expires_at timestamptz not null)`);
  }

  async prune() {
    await this.db.execute(sql`delete from user_sessions where expires_at <= now()`);
  }

  get(sid: string, cb: (err: any, data?: SessionData | null) => void) {
    this.db
      .execute(sql`select sess from user_sessions where sid = ${sid} and expires_at > now()`)
      .then((result: any) => cb(null, result.rows[0]?.sess ?? null), cb);
  }

  set(sid: string, data: SessionData, cb?: Callback) {
    const json = JSON.stringify(data);
    const expires = expiryOf(data).toISOString();
    this.db
      .execute(sql`insert into user_sessions (sid, sess, expires_at) values (${sid}, ${json}::jsonb, ${expires}::timestamptz)
        on conflict (sid) do update set sess = excluded.sess, expires_at = excluded.expires_at`)
      .then(() => cb?.(), (err: any) => cb?.(err));
  }

  touch(sid: string, data: SessionData, cb?: Callback) {
    const expires = expiryOf(data);
    const threshold = new Date(expires.getTime() - TOUCH_SLACK_MS).toISOString();
    this.db
      .execute(sql`update user_sessions set expires_at = ${expires.toISOString()}::timestamptz
        where sid = ${sid} and expires_at < ${threshold}::timestamptz`)
      .then(() => cb?.(), (err: any) => cb?.(err));
  }

  destroy(sid: string, cb?: Callback) {
    this.db
      .execute(sql`delete from user_sessions where sid = ${sid}`)
      .then(() => cb?.(), (err: any) => cb?.(err));
  }
}
