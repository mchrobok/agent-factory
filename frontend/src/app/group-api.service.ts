import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

export interface Person {
  id: number;
  name: string;
  createdAt: string;
}

export interface CreatedGroup {
  id: string;
  name: string;
  /** Relative, e.g. `/g/{id}`. */
  shareUrl: string;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  createdAt: string;
  people: Person[];
}

/** RFC 7807 body; `code` is set on the remove-protection 409 (ADR-0007). */
export interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
}

export interface ApiError {
  /** 0 when the request never got a response. */
  status: number;
  code?: string;
  problem?: ProblemDetail;
}

export const PERSON_HAS_EXPENSES = 'PERSON_HAS_EXPENSES';

@Injectable({ providedIn: 'root' })
export class GroupApiService {
  private readonly http = inject(HttpClient);

  createGroup(name: string): Observable<CreatedGroup> {
    return this.mapErrors(this.http.post<CreatedGroup>('/api/groups', { name }));
  }

  getGroup(groupId: string): Observable<Group> {
    return this.mapErrors(this.http.get<Group>(this.groupUrl(groupId)));
  }

  listPeople(groupId: string): Observable<Person[]> {
    return this.mapErrors(this.http.get<Person[]>(this.peopleUrl(groupId)));
  }

  addPerson(groupId: string, name: string): Observable<Person> {
    return this.mapErrors(this.http.post<Person>(this.peopleUrl(groupId), { name }));
  }

  renamePerson(groupId: string, personId: number, name: string): Observable<Person> {
    return this.mapErrors(
      this.http.patch<Person>(`${this.peopleUrl(groupId)}/${personId}`, { name }),
    );
  }

  removePerson(groupId: string, personId: number): Observable<void> {
    return this.mapErrors(this.http.delete<void>(`${this.peopleUrl(groupId)}/${personId}`));
  }

  private groupUrl(groupId: string): string {
    return `/api/groups/${encodeURIComponent(groupId)}`;
  }

  private peopleUrl(groupId: string): string {
    return `${this.groupUrl(groupId)}/people`;
  }

  private mapErrors<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      catchError((response: HttpErrorResponse) => {
        const body: unknown = response.error;
        const problem =
          response.status && body && typeof body === 'object' ? (body as ProblemDetail) : undefined;
        const error: ApiError = { status: response.status, code: problem?.code, problem };
        return throwError(() => error);
      }),
    );
  }
}
