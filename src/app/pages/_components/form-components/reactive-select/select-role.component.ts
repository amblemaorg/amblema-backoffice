import { Component, OnInit } from '@angular/core';
import { AbstractReactiveSelect } from './abstract-reactive-select';
import { Select, Store } from '@ngxs/store';
import { Observable } from 'rxjs';
import { Validators } from '@angular/forms';
import { RolesState, GetRoles } from 'src/app/store/role.action';
import { Role } from 'src/app/_models/permission.model';

@Component({
    selector: 'app-select-role',
    template: `
        <div class="form-group">
          <label for="role" class="label">Rol</label>
          <select
            name="role"
            id="role"
            class="form-control form-group"
            [formControl]="control"
            (change)="onChange($event.target.value)">
            <option disabled selected [value]="null">- Seleccione un rol -</option>
            @for (item of role$ | async; track item) {
              <option [value]="item.id">{{ item.name }}</option>
            }
          </select>
          <app-reactive-validation [validationErrors]="validationErrors"></app-reactive-validation>
        </div>
        `,
    standalone: false
})
export class SelectRoleComponent extends AbstractReactiveSelect implements OnInit {
    @Select(RolesState.roles) role$: Observable<Role[]>;

    constructor(private store: Store) {
        super();
    }

    ngOnInit(): void {
        this.control.setValidators([Validators.required]);
        this.control.setValue(null);
        
        const roles = this.store.selectSnapshot(RolesState.roles);
        if (!roles || roles.length === 0) {
            this.store.dispatch(new GetRoles());
        }
    }
}
