/* ExamVision v4.1 service worker — offline app shell.
   Relative URLs only, so it works on the GitHub Pages subpath
   (/EXAM-VISION-PROJECT/) and on localhost. API calls are never cached. */
"use strict";
const CACHE = "examvision-v4.1.0";
const SHELL = [
  ".", "index.html", "style.css", "app.js", "app-v3.js", "app-v4.js", "vision-web.js",
  "runtime.js", "favicon.svg", "manifest.webmanifest",
  "vendor/jspdf.umd.min.js", "vendor/qrcode.js",
  "samples/sample-answer-key.csv", "samples/sample-answer-key.png",
  "samples/sample-marked-sheet.png", "samples/sample-perspective.jpg"
];
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname.includes("/api/")) return;
  // OpenCV engine parts are large; cache them at runtime after first use.
  event.respondWith(
    caches.match(event.request).then(cached => {
      const network = fetch(event.request).then(response => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
