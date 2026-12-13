// ============================================
// Farhoud Chat - Service Worker
// Developed by Ahmed Emad Farhoud
// ============================================

const CACHE_NAME = 'farhoud-chat-v2.0';
const OFFLINE_URL = '/index.html';

const CORE_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/maskable-icon.png',
    '/icons/apple-touch-icon.png',
    'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Poppins:wght@400;600;800&display=swap',
    'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js',
    'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js'
];

// ============================================
// التثبيت
// ============================================
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Caching core assets');
                return cache.addAll(CORE_ASSETS);
            })
            .then(() => self.skipWaiting())
    );
});

// ============================================
// التفعيل
// ============================================
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// ============================================
// اعتراض الطلبات
// ============================================
self.addEventListener('fetch', (event) => {
    // تجاهل طلبات Firebase
    if (event.request.url.includes('firebaseio.com') || 
        event.request.url.includes('firestore.googleapis.com') ||
        event.request.url.includes('googleapis.com/firebase') ||
        event.request.url.includes('firebasestorage.app')) {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    fetchAndCache(event.request);
                    return cachedResponse;
                }
                
                return fetch(event.request)
                    .then((response) => {
                        if (response && response.status === 200 && response.type === 'basic') {
                            const responseToCache = response.clone();
                            caches.open(CACHE_NAME)
                                .then((cache) => {
                                    cache.put(event.request, responseToCache);
                                });
                        }
                        return response;
                    })
                    .catch(() => {
                        if (event.request.mode === 'navigate') {
                            return caches.match(OFFLINE_URL);
                        }
                    });
            })
    );
});

async function fetchAndCache(request) {
    try {
        const response = await fetch(request);
        if (response && response.status === 200) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
        }
    } catch (error) {
        console.log('[Service Worker] Background update failed:', request.url);
    }
}

// ============================================
// الاستماع للرسائل من التطبيق
// ============================================
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
