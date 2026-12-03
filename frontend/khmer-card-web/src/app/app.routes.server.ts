import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Pages that depend on a route parameter and on the logged-in user are rendered in the browser
  {
    path: 'room/:roomId',
    renderMode: RenderMode.Client,
  },
  {
    path: 'game/:roomId',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
