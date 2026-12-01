import { Injectable } from '@angular/core';
import { defer, Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';

/** Same key and parameters the three AgmCoreModule.forRoot calls used. */
const MAPS_API_KEY = 'AIzaSyDTvLC-NQx9mMn4rpC0yQOjjLUmm3_uowI';
const MAPS_LIBRARIES = 'places';
const MAPS_REGION = 'Venezuela';
const MAPS_LANGUAGE = 'es';
/** Global callback the Maps script calls once loaded (no dots: Maps rejects dotted names). */
const MAPS_CALLBACK = 'amblemaGoogleMapsLoaded';

/**
 * Loads the Google Maps JavaScript API once for the whole app, replacing the lazy loader
 * of @agm/core. Every caller shares the same script tag and the same promise.
 */
@Injectable({
  providedIn: 'root',
})
export class GoogleMapsLoaderService {
  private loading: Promise<void> | null = null;

  /** Emits true once the API is available (for `*ngIf="loader.loaded$ | async"`). */
  readonly loaded$: Observable<boolean> = defer(() => this.load()).pipe(
    map(() => true),
    shareReplay(1)
  );

  /**
   * Inject the Maps script (only the first time) and resolve when it has loaded.
   *
   * :return: Promise resolved when `google.maps` is ready; rejected if the script fails.
   */
  load(): Promise<void> {
    if (this.loading) {
      return this.loading;
    }
    this.loading = new Promise<void>((resolve, reject) => {
      if ((window as any).google?.maps?.Map) {
        resolve();
        return;
      }
      (window as any)[MAPS_CALLBACK] = () => resolve();
      const params = new URLSearchParams({
        key: MAPS_API_KEY,
        libraries: MAPS_LIBRARIES,
        region: MAPS_REGION,
        language: MAPS_LANGUAGE,
        callback: MAPS_CALLBACK,
      });
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
      script.async = true;
      script.defer = true;
      script.onerror = (error) => {
        this.loading = null;
        reject(error);
      };
      document.body.appendChild(script);
    });
    return this.loading;
  }
}
