import { Component, OnInit } from '@angular/core';
import { AbstractReactive } from '../../../abstract-reactive';

@Component({
    selector: 'app-form-file-step',
    templateUrl: './form-file-step.component.html',
    styleUrls: ['./form-file-step.component.scss'],
    standalone: false
})
export class FormFileStepComponent extends AbstractReactive implements OnInit {

  ngOnInit() {
  }

}
