import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("Profile isolation, webhook ordering, permissions, reports, ratings and view counts", async () => {
  const db = new PGlite();
  const run = async (file) =>
    db.exec(
      await readFile(new URL("../supabase/" + file, import.meta.url), "utf8"),
    );
  try {
    await db.exec(`create role authenticated;create role anon;create role service_role bypassrls;
 create schema auth; grant usage on schema auth to authenticated,anon;
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;`);
    await run("migrations/20261229142302_moriflix.sql");
    await db.exec(`grant all on mori_data to service_role;
 insert into mori_data(owner_id,category,payload) values('user_example','profiles','{"profiles":[{"name":"Example","avatar":2}],"index":0}');`);
    await run("migrations/20261229151922_profiles_and_community.sql");
    const results = await run("tests/community.sql");
    const summary = results.find((e) => e.rows[0]?.mori_social?.comments)
      .rows[0].mori_social;
    assert.equal(summary.average, 9);
    assert.equal(summary.views, 1);
    assert.equal(summary.comments.length, 2);
    assert.equal(summary.comments.find((c) => c.hidden).body, "");
    assert.equal(summary.comments.find((c) => c.hidden).likes, 1);
    await db.exec(
      `set role authenticated;set request.jwt.claims='{"sub":"user_example"}'`,
    );
    const lib = async () =>
      (await db.query("select mori_library('open') as value")).rows[0].value;
    const state = await lib();
    assert.equal(state.profiles[0].name, "Example");
    const save = () =>
      db.query("select mori_library('save',$1,$2)", [
        state.active,
        JSON.stringify({
          category: "history",
          payload: [
            {
              slug: "test",
              episode: "1-2",
              time: 27,
              duration: 80,
              date: 1234,
            },
          ],
          revision: 0,
        }),
      ]);
    await save();
    await assert.rejects(save(), /Stale data/);
    assert.equal((await lib()).items.history[0].time, 27);
    await assert.rejects(db.query("select mori_social('users')"));
    await assert.rejects(
      db.query("select mori_clerk('user_example',1,false,null,null)"),
    );
    await assert.rejects(db.query("update mori.users set role='admin'"));
    await db.exec(`reset role;set role service_role;
 select mori_clerk('user_example',2,false,'updated',null);
 select mori_clerk('user_example',1,false,'old',null)`);
    assert.equal(
      (await db.query("select display_name from mori.users")).rows[0]
        .display_name,
      "updated",
    );
    await db.exec(
      `select mori_clerk('user_example',3,true,null,null);reset role`,
    );
    assert.equal(
      (await db.query("select * from mori.profiles")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
