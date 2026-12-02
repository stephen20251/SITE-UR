import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Une seule adresse pour Google : www.univreference.com redirige définitivement (301)
// vers https://univreference.com, page et paramètres conservés.
const canonicalHostMiddleware = createMiddleware().server(async ({ request, next }) => {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (host === "www.univreference.com" || host.startsWith("www.univreference.com:")) {
    const url = new URL(request.url);
    return new Response(null, {
      status: 301,
      headers: { location: `https://univreference.com${url.pathname}${url.search}`, "cache-control": "public, max-age=86400" },
    });
  }
  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [canonicalHostMiddleware, errorMiddleware],
}));
