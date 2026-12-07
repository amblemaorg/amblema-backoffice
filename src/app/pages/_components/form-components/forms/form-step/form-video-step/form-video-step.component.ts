import { Component, OnInit } from '@angular/core';
import { AbstractReactive } from '../../../abstract-reactive';

@Component({
    selector: 'app-form-video-step',
    templateUrl: './form-video-step.component.html',
    styleUrls: ['./form-video-step.component.scss'],
    standalone: false
})
export class FormVideoStepComponent extends AbstractReactive implements OnInit {

  ngOnInit() {
  }

}
