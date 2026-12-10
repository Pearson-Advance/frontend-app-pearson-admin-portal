/* eslint-disable react/prop-types */
import React from 'react';
import {
  IconButton, OverlayTrigger, Tooltip, Badge,
} from '@openedx/paragon';
import { BookOpen, Edit } from '@openedx/paragon/icons';
import { filter as lodashFilter } from 'lodash';

import {
  LicenseTypes, LicenseTypeLabels, CATALOG_BASED_LICENSE_TYPES,
} from 'features/shared/data/constants';
import { findOfferingById } from 'features/licenses/data/utils';

const getLicenseTypeLabel = (licenseType) => LicenseTypeLabels[licenseType] || licenseType || '';

/**
 * Get the names of the Programs (offerings) of a license from their ids.
 * Ids without a matching offering are kept so the license still shows something.
 */
const getProgramNames = (offeringIds = [], offeringsList = []) => offeringIds.map(
  (offeringId) => findOfferingById(offeringsList, offeringId)?.label || String(offeringId),
);

export const getColumns = ({
  handleShowDetails, handleEditModal, catalogsList = [], offeringsList = [],
}) => [
  {
    Header: 'License Name',
    accessor: 'licenseName',
    disableFilters: true,
  },
  {
    Header: 'Institution',
    accessor: 'institution',
    id: 'institution',
    disableFilters: true,
    Cell: ({ row }) => row.original?.institution?.name || '',
  },
  {
    Header: 'License Type',
    accessor: 'licenseType',
    filter: (rows, columnIds, filterValue) => {
      if (!filterValue) { return rows; }
      const searchValue = filterValue.toLowerCase();
      return rows.filter(
        (row) => getLicenseTypeLabel(row.original.licenseType).toLowerCase().includes(searchValue),
      );
    },
    Cell: ({ value }) => getLicenseTypeLabel(value),
  },
  {
    Header: 'Master Courses / Catalogs / Programs',
    accessor: 'courses',
    id: 'masterCoursesOrCatalogs',
    filter: (rows, columnIds, filterValue) => {
      if (!filterValue) { return rows; }
      const searchValue = filterValue.toLowerCase();
      return rows.filter((row) => {
        const {
          courses = [], catalogs = [], offerings = [], licenseType,
        } = row.original;
        if (licenseType === LicenseTypes.COURSES) {
          return courses.some(
            (course) => (course.id || '').toLowerCase().includes(searchValue)
              || (course.displayName || '').toLowerCase().includes(searchValue),
          );
        }
        if (CATALOG_BASED_LICENSE_TYPES.includes(licenseType)) {
          const matchesCatalog = catalogs.some((catalogId) => {
            const catalogItem = catalogsList.find((c) => c.value === catalogId);
            const catalogName = catalogItem?.label || '';
            return catalogId.toLowerCase().includes(searchValue)
              || catalogName.toLowerCase().includes(searchValue);
          });
          const matchesProgram = getProgramNames(offerings, offeringsList)
            .some((programName) => programName.toLowerCase().includes(searchValue));
          return matchesCatalog || matchesProgram;
        }
        return false;
      });
    },
    disableSortBy: true,
    Cell: ({ row }) => {
      const {
        licenseType, courses = [], catalogs = [], offerings = [],
      } = row.original;

      if (CATALOG_BASED_LICENSE_TYPES.includes(licenseType)) {
        const elements = catalogs.map((catalog) => lodashFilter(catalogsList, { value: catalog }));
        const programNames = licenseType === LicenseTypes.OFFERING ? getProgramNames(offerings, offeringsList) : [];
        return (
          <>
            {elements.map((el) => (
              <Badge
                key={el?.[0]?.value || el?.[0]?.label || Math.random()}
                variant="light"
                className="mr-2 p-2 mb-2"
              >
                {el?.[0]?.label || ''}
              </Badge>
            ))}
            {programNames.map((programName, index) => (
              <Badge
                key={`program-${offerings[index]}`}
                variant="primary"
                className="mr-2 p-2 mb-2"
                data-testid="program-badge"
              >
                {programName}
              </Badge>
            ))}
          </>
        );
      }
      if (licenseType === LicenseTypes.COURSES) {
        return (
          <ul style={{ listStyleType: 'none', paddingLeft: 0 }}>
            {courses.map((course) => (
              <li key={course.id}>
                {`${course.id} - ${course.displayName}`}
              </li>
            ))}
          </ul>
        );
      }

      return null;
    },
  },
  {
    Header: 'Purchased seats',
    accessor: 'purchasedSeats',
    disableFilters: true,
  },
  {
    Header: 'Enrolled',
    accessor: 'numberOfStudents',
    disableSortBy: true,
    disableFilters: true,
    Cell: ({ value }) => value ?? 0,
  },
  {
    Header: 'Pending',
    accessor: 'numberOfPendingStudents',
    disableSortBy: true,
    disableFilters: true,
    Cell: ({ value }) => value ?? 0,
  },
  {
    Header: 'Remaining',
    accessor: 'remaining',
    disableSortBy: true,
    disableFilters: true,
    Cell: ({ value }) => value ?? 0,
  },
  {
    Header: 'Course access duration',
    accessor: 'courseAccessDuration',
    disableSortBy: true,
    disableFilters: true,
  },
  {
    Header: 'Status',
    accessor: 'status',
    disableSortBy: true,
  },
  {
    Header: 'Actions',
    accessor: 'id',
    disableFilters: true,
    disableSortBy: true,
    Cell: ({ row }) => (
      <>
        <OverlayTrigger
          placement="top"
          overlay={<Tooltip id={`license-view-${row.values.id}`} variant="light">View details</Tooltip>}
        >
          <IconButton
            alt="View"
            iconAs={BookOpen}
            onClick={() => handleShowDetails(row.values.id)}
          />
        </OverlayTrigger>
        <OverlayTrigger
          placement="top"
          overlay={<Tooltip id={`license-edit-${row.values.id}`} variant="light">Edit</Tooltip>}
        >
          <IconButton
            alt="Edit"
            iconAs={Edit}
            onClick={() => {
              const editData = {
                id: row.values.id,
                licenseName: row.values.licenseName,
                institution: row.original.institution,
                courses: row.original.courses,
                status: row.values.status,
                catalogs: row.original.catalogs,
                offerings: row.original.offerings,
                licenseType: row.original.licenseType,
              };
              handleEditModal(editData);
            }}
          />
        </OverlayTrigger>
      </>
    ),
  },
];
