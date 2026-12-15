const site = "https://airon.sh";
const headers = {
  "Access-Control-Allow-Origin": site,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};
const reply = status => Response.json({sent: status === 200}, {status, headers});

export async function contact(request, env) {
  if (request.headers.get("Origin") !== site) return reply(403);
  if (request.method === "OPTIONS") return new Response(null, {status: 204, headers});
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415);
  if (Number(request.headers.get("Content-Length")) > 32768) return reply(413);
  try {
    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!(await env.CONTACT_LIMIT.limit({key})).success) return reply(429);
    const data = await request.json().catch(() => null);
    if (!data || data.website) return reply(400);
    const {email, subject, message} = data;
    if (typeof email !== "string" || email.length > 254 ||
        !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email) ||
        typeof subject !== "string" || subject.length > 120 ||
        /[\x00-\x1f\x7f]/.test(email + subject) ||
        typeof message !== "string" || !message.trim() || message.length > 5000) return reply(400);
    await env.CONTACT_EMAIL.send({
      from: "portfolio@airon.sh",
      to: "karyansingh06@gmail.com",
      replyTo: email,
      subject: "[airon.sh] " + (subject.trim() || "New message"),
      text: "Reply to: " + email + "\n\n" + message.trim(),
    });
    return reply(200);
  } catch {
    return reply(502);
  }
}
