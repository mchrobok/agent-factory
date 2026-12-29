import { Routes } from '@angular/router';
import { CreateGroup } from './create-group/create-group';
import { GroupView } from './group-view/group-view';

export const routes: Routes = [
  { path: '', component: CreateGroup },
  { path: 'g/:id', component: GroupView },
  { path: '**', redirectTo: '' },
];
