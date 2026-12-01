import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ReactiveFormsModule } from "@angular/forms";
import { QuillModule } from "ngx-quill";
import { TextareaEditorComponent } from "./textarea-editor.component";

@NgModule({
  declarations: [TextareaEditorComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    QuillModule.forRoot(),
  ],
  exports: [TextareaEditorComponent],
})
export class TextareaEditorModule {}
