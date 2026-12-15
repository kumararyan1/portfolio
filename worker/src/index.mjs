import { contact } from "./contact.mjs";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/contact") {
      return new Response("Not found", {status: 404});
    }
    return contact(request, env);
  },
};
