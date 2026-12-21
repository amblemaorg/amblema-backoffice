import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { WebBlogPage } from 'src/app/_models/web/web-blog-page.model';
import { environment } from 'src/environments/environment';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class WebBlogService {

  private readonly WEB_BLOG = 'webcontent?page=blogPage';

  constructor( private httpClient: HttpClient ) { }

  getContentWebBlog(): Observable<WebBlogPage> {
    return this.httpClient.get<WebBlogPage>(`${environment.api}${this.WEB_BLOG}`)
    .pipe(
      map( (data: any) => data )
    );
  }

  setContentWebBlog( data: WebBlogPage ): Observable<any> {
    return this.httpClient.post<WebBlogPage>(`${environment.api}${this.WEB_BLOG}`, data, {
      reportProgress: true,
      observe: 'events'
    });
  }
}
