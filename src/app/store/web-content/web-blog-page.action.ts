import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { WebBlogPage } from '../../_models/web/web-blog-page.model';
import { WebBlogService } from '../../services/web-content/web-blog.service';

export class GetWebBlogPage {
  static readonly type = '[WebBlogPage] Get Web Blog Page';
}

export class SetWebBlogPage {
  static readonly type = '[WebBlogPage] Set Web Blog Page';
  constructor(public payload: WebBlogPage) { }
}

@State<WebBlogPage>({
  name: 'webblogpage',
  defaults: {
    blogPage: {
      backgroundImage: '',
      title: '',
      description: ''
    }
  }
})
@Injectable()
export class WebBlogPageState {

  @Selector()
  static blogPage(state: WebBlogPage) {
    return state.blogPage;
  }

  constructor(private webBlogService: WebBlogService) { }

  @Action(GetWebBlogPage)
  getWebBlogPage(ctx: StateContext<WebBlogPage>) {
    return this.webBlogService.getContentWebBlog().subscribe((response) => {
      if (response.blogPage) {
        ctx.setState({ blogPage: response.blogPage });
      }
    });
  }

  @Action(SetWebBlogPage)
  setWebBlogPage(ctx: StateContext<WebBlogPage>, action: SetWebBlogPage) {
    ctx.setState({
      ...ctx.getState(),
      blogPage: {
        ...ctx.getState().blogPage,
        backgroundImage: action.payload.blogPage.backgroundImage,
        title: action.payload.blogPage.title,
        description: action.payload.blogPage.description
      }
    });
  }
}
