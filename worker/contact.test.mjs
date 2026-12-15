import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "./src/index.mjs";

const draft = {email:"visitor@example.org", subject:"Hello", message:"Test message"};
function submit(data, env, origin = "https://airon.sh") {
  return worker.fetch(new Request("https://example.org/contact", {
    method:"POST", headers:{"Origin":origin,"Content-Type":"application/json"},
    body:JSON.stringify(data),
  }), env);
}
test("delivery uses the fixed inbox and visitor reply address", async () => {
  let email;
  const env = {
    CONTACT_LIMIT:{limit:async () => ({success:true})},
    CONTACT_EMAIL:{send:async data => {email=data;}},
  };
  assert.equal((await submit({...draft,to:"wrong@example.org"}, env)).status,200);
  assert.equal(email.to,"karyansingh06@gmail.com");
  assert.equal(email.replyTo,draft.email);
  assert.ok(email.text.includes(draft.message));
});
test("invalid and rate-limited requests never reach delivery", async () => {
  const env = {CONTACT_LIMIT:{limit:async () => ({success:true})}};
  for (const patch of [{email:"bad"}, {subject:"hi\nBcc: spam"}, {message:" "},
    {message:"x".repeat(5001)}, {website:"spam"}]) {
    assert.equal((await submit({...draft,...patch},env)).status,400);
  }
  assert.equal((await submit(draft, env, "https://example.org")).status,403);
  assert.equal((await submit(draft, env)).status,502);
  env.CONTACT_LIMIT.limit=async () => ({success:false});
  assert.equal((await submit(draft, env)).status,429);
});

test("only the contact route is served", async () => {
  const res = await worker.fetch(new Request("https://example.org/"), {});
  assert.equal(res.status, 404);
  const options = await worker.fetch(new Request("https://example.org/contact", {
    method: "OPTIONS", headers: {Origin: "https://airon.sh"},
  }), {});
  assert.equal(options.status, 204);
  assert.equal(options.headers.get("Access-Control-Allow-Origin"), "https://airon.sh");
});
