import { Component, Input, OnInit } from '@angular/core';
import { NbDialogRef } from '@nebular/theme';
import { YearbookOrderItem, YearbookOrderService } from 'src/app/services/yearbook-order.service';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';

@Component({
  selector: 'app-yearbook-description-modal',
  templateUrl: './yearbook-description-modal.component.html',
  styleUrls: ['./yearbook-description-modal.component.scss']
})
export class YearbookDescriptionModalComponent implements OnInit {

  @Input() lapse: string;
  @Input() item: YearbookOrderItem;
  @Input() canEdit = false;

  description = '';
  saving = false;
  quillEditor: any;

  readonly quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['link'],
      ['clean'],
    ],
  };

  constructor(
    protected dialogRef: NbDialogRef<YearbookDescriptionModalComponent>,
    private yearbookOrderService: YearbookOrderService,
    private toastr: CustomToastrService
  ) {}

  ngOnInit() {
    this.description = this.item && this.item.description ? this.item.description : '';
  }

  get maxLength(): number {
    return this.item && this.item.type === 'graphic' ? 800 : 1300;
  }

  get plainTextLength(): number {
    if (this.quillEditor && this.quillEditor.getText) {
      const text = this.quillEditor.getText();
      return text ? Math.max(0, text.length - 1) : 0;
    }
    if (!this.description) {
      return 0;
    }
    return this.description.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length;
  }

  get exceedsLimit(): boolean {
    return this.plainTextLength > this.maxLength;
  }

  onEditorCreated(editor: any) {
    this.quillEditor = editor;
  }

  cancel() {
    if (!this.saving) {
      this.dialogRef.close(null);
    }
  }

  save() {
    if (!this.canEdit || this.saving || this.exceedsLimit) {
      return;
    }
    this.saving = true;
    const html = this.plainTextLength === 0 ? '' : (this.description || '');
    this.yearbookOrderService.saveYearbookDescription(this.lapse, this.item.key, html).subscribe(
      res => {
        this.saving = false;
        this.toastr.updateSuccess('Correcto', 'Descripción AmbLeMario guardada');
        this.dialogRef.close(res);
      },
      err => {
        this.saving = false;
        const msg = err && err.error && err.error.message
          ? err.error.message
          : 'No se pudo guardar la descripción';
        this.toastr.error('Error', msg);
      }
    );
  }
}
