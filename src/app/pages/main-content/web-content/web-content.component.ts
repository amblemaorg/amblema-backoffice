import { Component, OnInit } from '@angular/core';

@Component({
    selector: 'app-web-content',
    template: `<router-outlet></router-outlet>`,
    standalone: false
})
export class WebContentComponent implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
