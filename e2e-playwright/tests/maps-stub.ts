import { Page, Route } from '@playwright/test';

/** Coordinates as the backoffice passes them to Google Maps. */
export type LatLngLiteral = { lat: number; lng: number };

/** What the frontend asked Google Maps for, recorded by the stub in `window.__mapsCalls`. */
export type MapsCalls = {
  /** One entry per `google.maps.Map`, updated on every `setCenter`/`panTo`/`setZoom`. */
  maps: { center: LatLngLiteral | null; zoom: number | null }[];
  /** Last position of every `google.maps.Marker`. */
  markers: (LatLngLiteral | null)[];
  /** Requests passed to `Geocoder.geocode`. */
  geocode: unknown[];
};

/**
 * Fixed answer of the stubbed geocoder (Barquisimeto). The value itself does not matter:
 * write payloads mask the school coordinate, and tests assert on the request, not on this.
 */
export const GEOCODE_RESULT: LatLngLiteral = { lat: 10.0678, lng: -69.3474 };

/**
 * Minimal Google Maps JavaScript API served instead of the real one.
 *
 * It implements just enough of `google.maps` for both `@agm/core` and
 * `@angular/google-maps` (they end up calling `new google.maps.Map` and
 * `new google.maps.Marker`) and records what the frontend asks for. Any method that is not
 * implemented is a no-op (objects are wrapped in a Proxy), so a library calling an extra
 * setter does not break the page. Nothing is drawn: the map container stays empty and is
 * masked in screenshots, as before.
 */
export const MAPS_STUB_SCRIPT = `(() => {
  const geocodeResult = ${JSON.stringify(GEOCODE_RESULT)};
  const calls = (window.__mapsCalls = window.__mapsCalls || { maps: [], markers: [], geocode: [] });
  const toLiteral = (value) => {
    if (!value) return null;
    const lat = typeof value.lat === 'function' ? value.lat() : value.lat;
    const lng = typeof value.lng === 'function' ? value.lng() : value.lng;
    return lat == null || lng == null ? null : { lat: Number(lat), lng: Number(lng) };
  };
  const listener = () => ({ remove() {} });
  // Unknown members are no-op functions; "then" stays undefined so objects are not thenables.
  const lenient = (target) =>
    new Proxy(target, {
      get(obj, prop) {
        if (prop in obj || typeof prop === 'symbol' || prop === 'then') return obj[prop];
        return () => undefined;
      },
    });

  class LatLng {
    constructor(lat, lng) {
      const literal = typeof lat === 'object' && lat !== null ? toLiteral(lat) : { lat, lng };
      this._lat = Number(literal.lat);
      this._lng = Number(literal.lng);
    }
    lat() { return this._lat; }
    lng() { return this._lng; }
    toJSON() { return { lat: this._lat, lng: this._lng }; }
    equals(other) { return !!other && other.lat() === this._lat && other.lng() === this._lng; }
  }
  class LatLngBounds {
    extend() { return this; }
    getCenter() { return new LatLng(0, 0); }
    contains() { return false; }
    isEmpty() { return true; }
    union() { return this; }
  }
  class MVCObject {
    constructor() { this._values = {}; }
    addListener() { return listener(); }
    set(key, value) { this._values[key] = value; }
    get(key) { return this._values[key]; }
    setValues(values) { Object.assign(this._values, values || {}); }
    bindTo() {}
    notify() {}
  }
  class Map extends MVCObject {
    constructor(element, options) {
      super();
      this._div = element;
      this._record = { center: null, zoom: null };
      calls.maps.push(this._record);
      this.controls = {};
      this.data = lenient({ addListener: listener });
      this.overlayMapTypes = lenient({ push() {}, clear() {} });
      this.setOptions(options || {});
      return lenient(this);
    }
    setOptions(options) {
      if (options.center) this.setCenter(options.center);
      if (options.zoom != null) this.setZoom(options.zoom);
    }
    setCenter(center) { this._record.center = toLiteral(center); }
    panTo(center) { this.setCenter(center); }
    getCenter() { const c = this._record.center; return c ? new LatLng(c.lat, c.lng) : undefined; }
    setZoom(zoom) { this._record.zoom = Number(zoom); }
    getZoom() { return this._record.zoom; }
    getDiv() { return this._div; }
    getBounds() { return new LatLngBounds(); }
    fitBounds() {}
    panToBounds() {}
  }
  class Marker extends MVCObject {
    constructor(options) {
      super();
      this._index = calls.markers.push(null) - 1;
      this.setOptions(options || {});
      return lenient(this);
    }
    setOptions(options) { if (options.position) this.setPosition(options.position); }
    setPosition(position) { calls.markers[this._index] = toLiteral(position); }
    getPosition() { const p = calls.markers[this._index]; return p ? new LatLng(p.lat, p.lng) : undefined; }
    setMap() {}
    getMap() { return undefined; }
  }
  class Geocoder {
    geocode(request, callback) {
      calls.geocode.push(JSON.parse(JSON.stringify(request)));
      const results = [{ geometry: { location: new LatLng(geocodeResult.lat, geocodeResult.lng) } }];
      const answer = { results };
      if (callback) setTimeout(() => callback(results, 'OK'), 0);
      return Promise.resolve(answer);
    }
  }
  const event = lenient({
    addListener: listener,
    addListenerOnce: listener,
    addDomListener: listener,
    clearInstanceListeners() {},
    clearListeners() {},
    removeListener() {},
    trigger() {},
  });
  const enums = (names, value = (n) => n) => lenient(Object.fromEntries(names.map((n) => [n, value(n)])));
  window.google = window.google || {};
  window.google.maps = lenient({
    version: 'e2e-stub',
    Map, Marker, LatLng, LatLngBounds, Geocoder, MVCObject, event,
    GeocoderStatus: enums(['OK', 'ZERO_RESULTS', 'ERROR']),
    MapTypeId: enums(['ROADMAP', 'SATELLITE', 'HYBRID', 'TERRAIN'], (n) => n.toLowerCase()),
    ControlPosition: enums(['TOP_LEFT', 'TOP_RIGHT', 'BOTTOM_LEFT', 'BOTTOM_RIGHT', 'TOP_CENTER', 'BOTTOM_CENTER', 'LEFT_CENTER', 'RIGHT_CENTER']),
    Animation: enums(['BOUNCE', 'DROP']),
    Size: class Size { constructor(w, h) { this.width = w; this.height = h; } },
    Point: class Point { constructor(x, y) { this.x = x; this.y = y; } },
    places: lenient({ Autocomplete: class Autocomplete extends MVCObject {}, PlacesService: class PlacesService {} }),
    importLibrary: async () => window.google.maps,
  });
  const script = document.currentScript;
  const callbackName = script && new URL(script.src).searchParams.get('callback');
  if (callbackName && typeof window[callbackName] === 'function') {
    window[callbackName]();
  }
})();`;

/**
 * Route handler for `maps.googleapis.com` and `maps.gstatic.com`: the Maps JavaScript API
 * script gets the stub; anything else (tiles, images, other scripts) is aborted, as it was
 * before the stub existed.
 *
 * :param route: Intercepted Google Maps request.
 */
export async function serveMapsStub(route: Route): Promise<void> {
  const url = new URL(route.request().url());
  if (url.host === 'maps.googleapis.com' && url.pathname === '/maps/api/js') {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript; charset=utf-8',
      body: MAPS_STUB_SCRIPT,
    });
    return;
  }
  await route.abort();
}

/**
 * Read what the page asked the stubbed Google Maps for.
 *
 * :param page: Page that loaded the stub.
 * :return: Recorded maps, markers and geocoder requests (empty if Maps was never loaded).
 */
export async function readMapsCalls(page: Page): Promise<MapsCalls> {
  return page.evaluate(
    () => (window as unknown as { __mapsCalls?: MapsCalls }).__mapsCalls ?? { maps: [], markers: [], geocode: [] },
  );
}
