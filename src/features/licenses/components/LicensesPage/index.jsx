import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getConfig } from '@edx/frontend-platform';
import { Add } from '@openedx/paragon/icons';
import {
  Container, ActionRow, Button,
} from '@openedx/paragon';
import { LicenseTable } from 'features/licenses/components/LicenseTable';
import { changeTab } from 'features/shared/data/slices';
import { TabIndex, LicenseTypes, RequestStatus } from 'features/shared/data/constants';
import { Modal } from 'features/shared/components/Modal';
import { LicenseForm } from 'features/licenses/components/LicenseForm';
import {
  fetchLicenses, createLicense, editLicense, fetchCatalogs, cancelFetchLicenses, cancelFetchCatalogs,
  fetchOfferings, cancelFetchOfferings,
} from 'features/licenses/data';
import { fetchInstitutions } from 'features/institutions/data';
import { has } from 'lodash';

import { openLicenseModal, closeLicenseModal, resetStatus } from 'features/licenses/data/slices';

const initialFormValues = {
  licenseName: '',
  institution: '',
  courses: [],
  status: 'active',
  courseAccessDuration: 180,
  catalogs: [],
  offerings: [],
  licenseType: LicenseTypes.COURSES,
};

const LicensesPage = () => {
  const dispatch = useDispatch();
  const [fields, setFields] = useState(initialFormValues);
  const { selectedInstitution } = useSelector(state => state.page.globalFilters);
  const { data, form, status: licensesStatus } = useSelector(state => state.licenses);
  const [isRequestInProgress, setIsRequestInProgress] = useState(false);
  const create = !has(form.license, 'id');
  const isOfferingLicense = fields.licenseType === LicenseTypes.OFFERING;
  // Fields that must have at least one value before a license of each type can be submitted.
  const requiredSelectionByType = {
    [LicenseTypes.COURSES]: fields.courses,
    [LicenseTypes.CATALOG]: fields.catalogs,
    [LicenseTypes.OFFERING]: fields.offerings,
  };
  const isMissingSelection = !(requiredSelectionByType[fields.licenseType] || []).length;

  const showCatalogSelector = getConfig().SHOW_CATALOG_SELECTOR || false;
  const isOfferingsEnabled = getConfig().PSS_ENABLE_OFFERINGS || false;
  const shouldFetchCatalogs = showCatalogSelector || isOfferingsEnabled;

  useEffect(() => {
    dispatch(changeTab(TabIndex.LICENSES));
    dispatch(fetchLicenses(selectedInstitution));
    dispatch(fetchInstitutions());
    if (shouldFetchCatalogs) {
      dispatch(fetchCatalogs());
    }
    return () => {
      dispatch(cancelFetchLicenses());
      if (shouldFetchCatalogs) {
        dispatch(cancelFetchCatalogs());
      }
      dispatch(resetStatus());
    };
  }, [dispatch, selectedInstitution, shouldFetchCatalogs]);

  // Offerings do not depend on the selected institution, so they are fetched only once.
  useEffect(() => {
    if (!isOfferingsEnabled) { return undefined; }

    dispatch(fetchOfferings());
    return () => {
      dispatch(cancelFetchOfferings());
    };
  }, [dispatch, isOfferingsEnabled]);

  useEffect(() => {
    if (!create) {
      setFields({
        licenseName: form.license.licenseName,
        status: form.license.status,
        courses: (form.license.courses || []).map(course => course.id),
        license: form.license.id,
        institution: form.license.institution,
        catalogs: form.license.catalogs || [],
        offerings: form.license.offerings || [],
        licenseType: form.license.licenseType,
      });
    }
  }, [create, form]);

  const handleCloseModal = () => {
    setFields(initialFormValues);
    dispatch(closeLicenseModal());
  };

  const handleOpenModal = () => {
    setFields(initialFormValues);
    dispatch(openLicenseModal());
  };

  const handleSubmit = async () => {
    setIsRequestInProgress(true);

    if (isRequestInProgress) {
      return null;
    }

    if (create) {
      const newLicenseData = {
        licenseName: fields.licenseName,
        institution: parseInt(fields.institution, 10),
        courses: fields.courses,
        courseAccessDuration: fields.courseAccessDuration,
        status: fields.status,
        catalogs: isOfferingLicense ? [] : fields.catalogs,
        licenseType: fields.licenseType,
        offerings: isOfferingLicense ? fields.offerings : [],
      };
      await dispatch(
        createLicense(newLicenseData),
      );
    } else {
      const editData = {
        licenseName: fields.licenseName,
        licenseId: parseInt(fields.license, 10),
        status: fields.status,
        courses: fields.courses,
        catalogs: fields.catalogs,
        licenseType: fields.licenseType,
        ...(isOfferingLicense && { offerings: fields.offerings }),
      };
      await dispatch(
        editLicense(editData),
      );
    }

    return setIsRequestInProgress(false);
  };

  return (
    <Container className="py-4 px-3 px-md-3">
      <Modal
        title={!create ? `Edit license for ${fields.institution.name} Institution:` : 'Add license:  '}
        isOpen={form.isOpen}
        handleCloseModal={handleCloseModal}
        handlePrimaryAction={handleSubmit}
        size="lg"
        isDisabledPrimaryAction={isRequestInProgress || isMissingSelection}
      >
        <LicenseForm
          created={create}
          courses_selected={[]}
          fields={fields}
          setFields={setFields}
          errors={form.errors}
        />
      </Modal>
      <ActionRow className="pb-4">
        <Button variant="outline-primary" onClick={handleOpenModal} iconBefore={Add}>Add license</Button>
      </ActionRow>
      <LicenseTable data={data} isLoading={licensesStatus === RequestStatus.IN_PROGRESS} />
    </Container>
  );
};

export { LicensesPage };
