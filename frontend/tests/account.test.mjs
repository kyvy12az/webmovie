import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("RLS isolates Clerk libraries and rejects guest writes", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
 create schema auth;
 grant usage on schema auth to authenticated;
 create function auth.jwt() returns jsonb language sql stable as $$
 select current_setting('request.jwt.claims',true)::jsonb $$;`);
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/20261229142302_moriflix.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec("set role anon");
    await assert.rejects(db.query("select * from mori_data"), {
      code: "42501",
    });
    await assert.rejects(
      db.query(
        "insert into mori_data(category,payload) values ('history','[]')",
      ),
      { code: "42501" },
    );
    await db.exec(
      `reset role; set role authenticated; set request.jwt.claims='{"sub":"user_a"}';`,
    );
    await db.query(
      "insert into mori_data(category,payload) values ('favorites','[]')",
    );
    assert.equal(
      (
        await db.query(
          "update mori_data set revision=2 where revision=1 returning revision",
        )
      ).rows.length,
      1,
    );
    await db.exec(`set request.jwt.claims='{"sub":"user_b"}';`);
    assert.deepEqual((await db.query("select * from mori_data")).rows, []);
    assert.deepEqual(
      (await db.query("update mori_data set revision=3 returning revision"))
        .rows,
      [],
    );
    await assert.rejects(
      db.query(
        "insert into mori_data(owner_id,category,payload) values ('user_a','history','[]')",
      ),
      { code: "42501" },
    );
  } finally {
    await db.close();
  }
});
