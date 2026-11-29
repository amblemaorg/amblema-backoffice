import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-web-hero-form',
  templateUrl: './hero-form.component.html'
})
export class HeroFormComponent {

  @Input() control: FormGroup;
  @Input() imageId: string;
  @Input() titleMax: number = 200;
  @Input() descriptionMax: number = 500;
  @Input() submitted: boolean = false;
}
