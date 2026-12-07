import { Component, OnInit } from '@angular/core';

@Component({
    selector: 'app-steps',
    template: `<router-outlet></router-outlet>`,
    standalone: false
})

export class StepsComponent implements OnInit {
    constructor() { }
    ngOnInit() { }
}
