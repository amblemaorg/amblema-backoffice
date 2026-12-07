import { Component, OnInit, Input } from '@angular/core';
import { AbstractReactive } from '../../abstract-reactive';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { PositioningService } from 'ngx-bootstrap/positioning';
import { defineLocale, esLocale } from 'ngx-bootstrap/chronos';

@Component({
    selector: 'app-datepicker',
    templateUrl: './datepicker.component.html',
    styleUrls: ['./datepicker.component.scss'],
    standalone: false
})
export class DatepickerComponent extends AbstractReactive implements OnInit {

  @Input() today: boolean | null = true;
  maxDate = new Date();

  constructor(
    private localService: BsLocaleService,
    private positioningService: PositioningService,
  ) {
    super();
  }

  ngOnInit(): void {
    defineLocale('es', esLocale);
    this.localService.use('es');
  }

  /**
   * Re-enable ``adaptivePosition`` (flip above the input when there is no room below).
   *
   * After ngx-bootstrap 12 (seen in 19) the calendar container provides its own ``PositioningService``,
   * so the flip options it sets never reach the root service that actually positions it,
   * and ``adaptivePosition`` is ignored. Up to 12 the container shared the root service.
   * The options are set on the root service, as the container did before, and the
   * position is recalculated.
   */
  applyAdaptivePosition(): void {
    this.positioningService.setOptions({
      modifiers: {
        flip: { enabled: true },
        preventOverflow: { enabled: true },
      },
      allowedPositions: ['top', 'bottom'],
    });
    this.positioningService.calcPosition();
  }
}
