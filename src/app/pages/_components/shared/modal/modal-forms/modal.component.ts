import { Component } from '@angular/core';
import { AbstractModalComponent } from '../abstract.modal.component';

@Component({
    selector: 'app-modal',
    templateUrl: './modal.component.html',
    standalone: false
})
export class ModalComponent extends AbstractModalComponent {
}
