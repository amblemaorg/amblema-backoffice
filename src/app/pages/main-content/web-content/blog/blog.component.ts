import { Component, OnInit, OnDestroy } from '@angular/core';
import { ACTION } from '../../../../_helpers/text-content/text-crud';
import { Post } from 'src/app/_models/web/blog.model';
import { Select, Store } from '@ngxs/store';
import {
  PostsState,
  SetPost,
  UpdatePost,
  DeletePost,
  GetPosts
} from 'src/app/store/web-content/blog.action';
import { Observable, Subscription } from 'rxjs';
import { BsModalService } from 'ngx-bootstrap/modal';
import { DialogConfirmationComponent } from 'src/app/pages/_components/shared/dialog/dialog-confirmation/dialog-confirmation.component';
import { BlogService } from 'src/app/services/web-content/blog.service';
import { WebBlogService } from 'src/app/services/web-content/web-blog.service';
import { WebBlogPage } from 'src/app/_models/web/web-blog-page.model';
import {
  WebBlogPageState,
  GetWebBlogPage,
  SetWebBlogPage
} from 'src/app/store/web-content/web-blog-page.action';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { HttpEvent, HttpEventType } from '@angular/common/http';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
declare var $: any;

@Component({
  selector: 'app-blog',
  templateUrl: './blog.component.html',
  styleUrls: ['./blog.component.scss'],
})
export class BlogComponent implements OnInit, OnDestroy {
  // -- State manager --
  @Select(PostsState.posts) data$: Observable<Post[]>;
  @Select(WebBlogPageState.blogPage) heroData$: Observable<WebBlogPage['blogPage']>;
  subscription: Subscription;
  heroSubscription: Subscription;
  heroSaveSubscription: Subscription;
  heroHydrated = false;
  heroSubmitted = false;
  showProgress = false;

  formBlogPage: FormGroup = new FormGroup({
    backgroundImage: new FormControl('', [Validators.required]),
    title: new FormControl('', [Validators.required, Validators.maxLength(200)]),
    description: new FormControl('', [
      Validators.required,
      Validators.maxLength(500),
    ]),
  });

  posts: Post[];
  query;

  filterPost: any = { tag: '', title: '' };
  // -- Form settings --
  ID_FORM = 'modal-form-blog';
  ACTION = ACTION;
  MODE = ACTION.CREATE;
  postSelected: Post;

  pageOfItems: Array<any>;

  constructor(
    private blogService: BlogService,
    private webBlogService: WebBlogService,
    private modalServicesBs: BsModalService,
    private toastr: CustomToastrService,
    private store: Store
  ) { }

  ngOnInit() {
    this.store.dispatch(new GetPosts());
    this.subscription = this.data$.subscribe((response) => {
      this.posts = response;
    });

    this.store.dispatch(new GetWebBlogPage());
    this.heroSubscription = this.heroData$.subscribe((response) => {
      const hasHero = !!(
        response &&
        (response.backgroundImage || response.title || response.description)
      );

      // El selector emite el estado inicial vacío antes de que llegue el GET.
      if (!this.heroHydrated && hasHero && !this.formBlogPage.dirty) {
        this.heroHydrated = true;
        this.formBlogPage.patchValue(response);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe(); // <-- Destroy
    }
    if (this.heroSubscription) {
      this.heroSubscription.unsubscribe();
    }
    if (this.heroSaveSubscription) {
      this.heroSaveSubscription.unsubscribe();
    }
  }

  // -- Hero actions --

  onSaveHero() {
    this.heroSubmitted = true;
    if (this.formBlogPage.invalid) {
      return;
    }

    this.heroSaveSubscription = this.store
      .dispatch(new SetWebBlogPage({ blogPage: this.formBlogPage.value }))
      .subscribe((response: any) => {
        this.showProgress = true;

        this.heroSaveSubscription = this.webBlogService
          .setContentWebBlog(response.webblogpage)
          .subscribe(
            (event: HttpEvent<any>) => {
              switch (event.type) {
                case HttpEventType.Response:
                  setTimeout(() => {
                    this.showProgress = false;
                  }, 2500);
                  this.toastr.updateSuccess(
                    'Actualizacion',
                    'Contenido de la página blog guardado.'
                  );
                  break;
              }
            },
            (err: any) => {
              this.showProgress = false;
              this.toastr.error('Error', 'No se ha completado el registro.');
            }
          );
      });
  }

  // -- Post actions --

  onRegisterPost(post: Post) {
    this.store.dispatch(new SetPost(post));
  }

  // -- Event selected a post --
  onEditPost(post: Post) {
    this.MODE = ACTION.EDIT;
    this.postSelected = post;
    $('#modal-form-blog').modal('show');
  }

  onDeletePost(post: Post) {
    // -- Instance delete

    const modal = this.modalServicesBs.show(
      DialogConfirmationComponent,
      Object.assign({}, { class: 'modal-dialog-centered' })
    );

    // -- Set up modal
    (modal.content as DialogConfirmationComponent).showConfirmationModal(
      'Eliminar publicación',
      '¿Desea eliminar la publicación seleccionada?'
    );

    this.subscription = (modal.content as DialogConfirmationComponent).onClose.subscribe(
      (result) => {
        if (result === true) {
          this.blogService.deletePost(post.id).subscribe(
            (response) => {
              (modal.content as DialogConfirmationComponent).hideConfirmationModal();

              this.store.dispatch(new DeletePost(post));
            },
            (err: any) => {
              (modal.content as DialogConfirmationComponent).errorDelete(err);
            }
          );
        }
      }
    );
  }

  // -- Send post edited --
  onEditPostForm(post: Post[]) {
    this.store.dispatch(new UpdatePost(post[0], post[1]));
  }

  onChangePage(pageOfItems: Array<any>) {
    // update current page of items
    this.pageOfItems = pageOfItems;
  }
}
