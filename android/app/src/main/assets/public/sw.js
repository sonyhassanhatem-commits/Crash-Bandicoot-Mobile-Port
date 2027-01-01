/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7b16fee0'], (function (workbox) { 'use strict';

  self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "a04ff398269ede4d57244f4823be542c"
  }, {
    "url": "pwa-512x512.png",
    "revision": "525bc1ec3946b0b5fb0e8f89e93d79e9"
  }, {
    "url": "pwa-192x192.png",
    "revision": "fe4b0b54a0423b21876333e65b3014ce"
  }, {
    "url": "index.html",
    "revision": "99d5dddddfd33a594e3673fee32dcba3"
  }, {
    "url": "icon.svg",
    "revision": "7b3d7dd0171a88b7acf3bef97f183963"
  }, {
    "url": "crash_bandicoot_rig (1).glb",
    "revision": "8cebbea5e1810c58e38dbc2ecc58ccfe"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4bd2e246163d7b90f6250e798119e2cd"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-DTl2-Dfx.js",
    "revision": null
  }, {
    "url": "assets/index-Coi6HeVB.css",
    "revision": null
  }, {
    "url": "assets/aistudio/image_eed68f31.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_eaaf6b73.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e69b1c6a.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_d48840a1.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_bf931f01.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_b753fc2b.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_aeddabc2.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_a4bd6276.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9e4aa530.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9b573322.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9ab3f3fe.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_9374e6be.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_871d0ba6.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_856df559.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_7fbeef24.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_6d785a57.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_6b1654fd.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_56363360.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_51053b64.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_4b7e3f17.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_46f663ad.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_43f58820.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_408c8f49.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_3affd8e4.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_327803e7.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_324890a1.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_2cef8384.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_29b24a33.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_2707e1b2.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_2607a8e3.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_226a3794.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_18f7cb7f.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_13372535.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4bd2e246163d7b90f6250e798119e2cd"
  }, {
    "url": "icon.svg",
    "revision": "7b3d7dd0171a88b7acf3bef97f183963"
  }, {
    "url": "pwa-192x192.png",
    "revision": "fe4b0b54a0423b21876333e65b3014ce"
  }, {
    "url": "pwa-512x512.png",
    "revision": "525bc1ec3946b0b5fb0e8f89e93d79e9"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "a04ff398269ede4d57244f4823be542c"
  }, {
    "url": "manifest.webmanifest",
    "revision": "bf9ac12829f548ab5aa7e69de15e79f6"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
