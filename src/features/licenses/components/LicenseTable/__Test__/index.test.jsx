/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import { Factory } from 'rosie';

import { LicenseTable } from 'features/licenses/components/LicenseTable';
import { getColumns } from 'features/licenses/components/LicenseTable/columns';
import 'features/licenses/data/__factories__';
import { RequestStatus, MAX_TABLE_RECORDS } from 'features/shared/data/constants';

import { initializeStore } from 'store';
import { renderWithProvidersAndIntl } from 'test-utils';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Unit tests for Licenses data table.', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  test('render LicensesTable with no data', () => {
    const store = initializeStore();

    const component = renderWithProvidersAndIntl(<LicenseTable />, {
      store,
    });

    expect(component.container).toHaveTextContent('No results found');
  });

  test('render LicensesTable with data', () => {
    const data = Factory.build('licenseList');

    const store = initializeStore({
      licenses: {
        status: RequestStatus.IN_PROGRESS,
        data,
        pageSize: MAX_TABLE_RECORDS,
        pageIndex: 0,
        catalogs: { data: [] },
      },
    });

    const component = renderWithProvidersAndIntl(<LicenseTable data={data} />, {
      store,
    });

    const tableRows = component.container.querySelectorAll('tr');

    expect(component.container).toHaveTextContent('course-v1:PX+01+2021');
    expect(component.container).toHaveTextContent('course-v1:PX+02+2021');
    expect(component.container).not.toHaveTextContent('No results found');
    expect(tableRows).toHaveLength(3);
  });

  test('render seat-usage columns (Enrolled, Pending, Remaining)', () => {
    const data = Factory.build('licenseList');

    const store = initializeStore({
      licenses: {
        status: RequestStatus.IN_PROGRESS,
        data,
        pageSize: MAX_TABLE_RECORDS,
        pageIndex: 0,
        catalogs: { data: [] },
      },
    });

    const component = renderWithProvidersAndIntl(<LicenseTable data={data} />, {
      store,
    });

    expect(component.container).toHaveTextContent('Enrolled');
    expect(component.container).toHaveTextContent('Pending');
    expect(component.container).toHaveTextContent('Remaining');
  });

  test('seat-usage cells fall back to 0 when the value is missing', () => {
    const license = Factory.build('license', {
      numberOfStudents: undefined,
      numberOfPendingStudents: null,
      remaining: undefined,
    });

    const store = initializeStore({
      licenses: {
        status: RequestStatus.IN_PROGRESS,
        data: [license],
        pageSize: MAX_TABLE_RECORDS,
        pageIndex: 0,
        catalogs: { data: [] },
      },
    });

    const component = renderWithProvidersAndIntl(<LicenseTable data={[license]} />, {
      store,
    });

    const dataCells = component.container.querySelectorAll('tbody td');
    const cellTexts = Array.from(dataCells).map((cell) => cell.textContent);

    expect(cellTexts).toContain('0');
  });

  test('render LicensesTable with catalog', () => {
    const license = Factory.build('license', {
      licenseType: 'catalog',
      catalogs: ['catalog1'],
    });

    const store = initializeStore({
      licenses: {
        status: RequestStatus.IN_PROGRESS,
        data: [license],
        pageSize: MAX_TABLE_RECORDS,
        pageIndex: 0,
        catalogs: {
          data: [{ value: 'catalog1', label: 'demo catalog' }],
        },
      },
    });

    const component = renderWithProvidersAndIntl(<LicenseTable data={[license]} />, {
      store,
    });

    expect(component.container).toHaveTextContent('demo catalog');
  });

  test('render the license type and the catalogs of an Offering license', () => {
    const license = Factory.build('license', {
      licenseType: 'offering',
      catalogs: ['catalog1'],
    });

    const store = initializeStore({
      licenses: {
        status: RequestStatus.IN_PROGRESS,
        data: [license],
        pageSize: MAX_TABLE_RECORDS,
        pageIndex: 0,
        catalogs: {
          data: [{ value: 'catalog1', label: 'demo catalog' }],
        },
      },
    });

    const component = renderWithProvidersAndIntl(<LicenseTable data={[license]} />, {
      store,
    });

    expect(component.getByRole('columnheader', { name: /License Type/ })).toBeInTheDocument();
    expect(component.container).toHaveTextContent('Offering');
    expect(component.container).toHaveTextContent('demo catalog');
  });

  describe('column filters', () => {
    const catalogsList = [{ value: 'catalog1', label: 'Cyber catalog' }];
    const columns = getColumns({ handleShowDetails: jest.fn(), handleEditModal: jest.fn(), catalogsList });
    const getFilter = (id) => columns.find((column) => (column.id || column.accessor) === id).filter;
    const rows = [
      { original: { licenseType: 'courses', courses: [{ id: 'course-v1:PX+01', displayName: 'Course' }] } },
      { original: { licenseType: 'catalog', catalogs: ['catalog2'] } },
      { original: { licenseType: 'offering', catalogs: ['catalog1'] } },
    ];

    test('license type filter matches the displayed label', () => {
      expect(getFilter('licenseType')(rows, [], 'offer')).toEqual([rows[2]]);
    });

    test('catalogs filter matches Offering licenses by catalog name', () => {
      expect(getFilter('masterCoursesOrCatalogs')(rows, [], 'cyber')).toEqual([rows[2]]);
    });
  });
});
