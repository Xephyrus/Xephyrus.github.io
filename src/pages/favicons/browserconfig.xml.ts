import type { APIRoute } from "astro";
import { withBase } from "../../lib/site";

export const prerender = true;

export const GET: APIRoute = () => {
  const body = `<?xml version="1.0" encoding="utf-8"?>
<browserconfig><msapplication><tile><square70x70logo src="${withBase("/favicons/ms-icon-70x70.png")}"/><square150x150logo src="${withBase("/favicons/ms-icon-150x150.png")}"/><square310x310logo src="${withBase("/favicons/ms-icon-310x310.png")}"/><TileColor>#f2f1ee</TileColor></tile></msapplication></browserconfig>`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
