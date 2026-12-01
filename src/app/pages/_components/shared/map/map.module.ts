import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeoMapComponent } from './geo-map/geo-map.component';
import { GoogleMapsModule } from '@angular/google-maps';

@NgModule({
  declarations: [GeoMapComponent],
  imports: [
    CommonModule,
    GoogleMapsModule,
  ],
  exports: [GeoMapComponent],
})
export class MapModule {}
