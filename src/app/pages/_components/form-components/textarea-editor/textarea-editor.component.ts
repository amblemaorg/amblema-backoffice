import {
  AfterContentChecked,
  ChangeDetectorRef,
  Component,
  Input,
  ViewChild,
} from "@angular/core";
import { AbstractControl, ValidatorFn, Validators } from "@angular/forms";
import { QuillEditorComponent } from "ngx-quill";
import { quillHtmlValueGetter } from "src/app/_helpers/quill-value.helper";
import { StringHelper } from "src/app/_helpers/string.helper";
import { AbstractReactive } from "../abstract-reactive";

/**
 * Toolbar of the reduced editor. Passed per editor (``[modules]``): since ngx-quill 14
 * the Quill service lives in the root injector and ignores ``QuillModule.forRoot`` config
 * given in a lazy-loaded module.
 */
export const TEXTAREA_EDITOR_MODULES = {
  toolbar: [
    ["bold", "italic", "underline", "strike"],
    // [{ list: "ordered" }, { list: "bullet" }],
    // [{ header: [2, 3, 4, 5, 6, false] }],
    ["link"],
    ["blockquote"],
  ],
};

@Component({
    selector: "app-textarea-editor",
    templateUrl: "./textarea-editor.component.html",
    styleUrls: ["./textarea-editor.component.scss"],
    standalone: false
})
export class TextareaEditorComponent
  extends AbstractReactive
  implements AfterContentChecked
{
  @Input() state: boolean | null = false;
  @Input() maxLength: number | null = null;
  @Input() styles = { "min-height": "250px" };
  @ViewChild("quillEditor") quillEditor: QuillEditorComponent;

  readonly modules = TEXTAREA_EDITOR_MODULES;
  readonly valueGetter = quillHtmlValueGetter;

  length = 0;
  value = "";
  show = false;

  constructor(private cd: ChangeDetectorRef) {
    super();
  }

  async ngOnInit() {
    if (this.control) {
      this.show = true;

      if (this.maxLength > 0) {
        this.control.setValidators(this.maxLengthValidator(this.maxLength)); // added validator about maxLength custom to quill
        this.control.valueChanges.subscribe((valueChanges) => {
          this.value = this.control.value ? this.control.value : "";
          this.length = StringHelper.replaceHtmlTags(this.value).length; // set length to small counter
          // ngx-quill 30 no longer runs model updates in zone.run() with markForCheck(), and
          // Quill's listeners live outside the Angular zone: schedule the counter refresh.
          this.cd.markForCheck();

          if (this.quillEditor) {
            // that avoids entering more characters if user has reached the limit
            // elementRef is private in ngx-quill 23; same host element as before.
            (this.quillEditor as any).elementRef.nativeElement.addEventListener(
              "keypress",
              (event) => {
                if (this.length + 1 <= this.maxLength) {
                  return true;
                }

                event.preventDefault();

                return false;
              }
            );
          }
        });
      }
    }
  }

  ngAfterContentChecked() {}

  private maxLengthValidator(maxLength: number): ValidatorFn {
    return (control: AbstractControl): { [key: string]: boolean } | null => {
      if (
        // (control.value !== undefined || control.value !== null) &&
        StringHelper.replaceHtmlTags(control.value).length > maxLength
      ) {
        return { planeTextMaxLength: true };
      }
      return null;
    };
  }
}
