import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormBuilder } from '@angular/forms';

@Component({
    selector: 'app-content-text',
    templateUrl: './content-text.component.html',
    standalone: false
})
export class ContentTextComponent implements OnInit {
  @Input() about?: number;
  @Input() enviroment?: number;
  @Input() reading?: number;
  @Input() math?: number;
  @Input() aulaActiva?: number;

  @Input() data: any = {}; // <-- To update
  @Input() form: UntypedFormGroup;

  ngOnInit(): void {
    if (this.data) {
      this.form.patchValue(this.data);
    }
  }

  constructor(private formBuilder: UntypedFormBuilder) {}
}
