'use strict';
const VERSION = 'jikao-3.0.0-2';
const CACHE_PREFIX = 'jikao-';
const CORE = [
  './',
  './index.html',
  './style.css',
  './planner.css',
  './app.js',
  './course.js',
  './icons.js',
  './labs.js',
  './planner.js',
  './pwa.js',
  './manifest.webmanifest',
  './pep.svg',
  './favicon-32.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== VERSION).map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req));
  } else {
    event.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const cache = await caches.open(VERSION);
      try {
        await cache.put(req, res.clone());
      } catch (err) {}
    }
    return res;
  } catch (err) {
    const cache = await caches.open(VERSION);
    return (
      (await cache.match(req)) ||
      (await cache.match('./')) ||
      (await cache.match('./index.html')) ||
      Response.error()
    );
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) {
    try {
      await cache.put(req, res.clone());
    } catch (err) {}
  }
  return res;
}
