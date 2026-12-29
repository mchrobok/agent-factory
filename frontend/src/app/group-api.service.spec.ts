import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { ApiError, GroupApiService } from './group-api.service';

const ID = '7Qk3-ab9F2xLmNpQrStUvWx';
const PERSON = { id: 1, name: 'Anna', createdAt: '2000-01-02T03:04:05Z' };
const GROUP = { id: ID, name: 'Spain trip', createdAt: PERSON.createdAt, people: [PERSON] };

describe('GroupApiService', () => {
  let api: GroupApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(GroupApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const calls: [string, () => Observable<unknown>, string, string, unknown, unknown, number][] = [
    [
      'S1 createGroup',
      () => api.createGroup('Spain trip'),
      'POST',
      '/api/groups',
      { name: 'Spain trip' },
      { id: ID, name: 'Spain trip', shareUrl: `/g/${ID}`, createdAt: PERSON.createdAt },
      201,
    ],
    ['S2 getGroup', () => api.getGroup(ID), 'GET', `/api/groups/${ID}`, null, GROUP, 200],
    [
      'S3 listPeople',
      () => api.listPeople(ID),
      'GET',
      `/api/groups/${ID}/people`,
      null,
      [PERSON],
      200,
    ],
    [
      'S4 addPerson',
      () => api.addPerson(ID, 'Anna'),
      'POST',
      `/api/groups/${ID}/people`,
      { name: 'Anna' },
      PERSON,
      201,
    ],
    [
      'S5 renamePerson',
      () => api.renamePerson(ID, 1, 'Ania'),
      'PATCH',
      `/api/groups/${ID}/people/1`,
      { name: 'Ania' },
      { ...PERSON, name: 'Ania' },
      200,
    ],
    [
      'S6 removePerson',
      () => api.removePerson(ID, 1),
      'DELETE',
      `/api/groups/${ID}/people/1`,
      null,
      null,
      204,
    ],
  ];

  it.each(calls)('%s', (_, call, method, url, body, response, status) => {
    const next = vi.fn();
    const complete = vi.fn();
    call().subscribe({ next, complete });

    const request = http.expectOne(url);
    expect(request.request.method).toBe(method);
    expect(request.request.body).toEqual(body);
    request.flush(response as object, { status, statusText: 'OK' });

    expect(next).toHaveBeenCalledWith(response);
    expect(complete).toHaveBeenCalled();
  });

  const failure = (call: Observable<unknown>, status: number, body: object) => {
    const error = vi.fn<(error: ApiError) => void>();
    call.subscribe({ error });
    http.expectOne(() => true).flush(body, { status, statusText: 'Error' });
    return error.mock.calls[0][0];
  };

  it('S7 passes a 400 with its ProblemDetail to the caller', () => {
    const problem = { title: 'Bad Request', status: 400, detail: 'Invalid request content.' };

    for (const call of [api.createGroup(''), api.addPerson(ID, ''), api.renamePerson(ID, 1, '')]) {
      expect(failure(call, 400, problem)).toEqual({ status: 400, code: undefined, problem });
    }
  });

  it('S8 preserves a 404', () => {
    for (const call of [
      api.getGroup(ID),
      api.addPerson(ID, 'A'),
      api.renamePerson(ID, 1, 'A'),
      api.removePerson(ID, 1),
    ]) {
      expect(failure(call, 404, { status: 404 }).status).toBe(404);
    }
  });

  it('S9 preserves status and code of the reserved 409', () => {
    const error = failure(api.removePerson(ID, 1), 409, {
      status: 409,
      code: 'PERSON_HAS_EXPENSES',
    });

    expect(error.status).toBe(409);
    expect(error.code).toBe('PERSON_HAS_EXPENSES');
  });

  it('S10 emits a network error once, without retrying', () => {
    const error = vi.fn();
    api.getGroup(ID).subscribe({ error });

    http.expectOne(`/api/groups/${ID}`).error(new ProgressEvent('error'));

    expect(error).toHaveBeenCalledExactlyOnceWith({
      status: 0,
      code: undefined,
      problem: undefined,
    });
  });
});
