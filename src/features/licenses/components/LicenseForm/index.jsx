import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Form,
  Icon,
  PageBanner,
  Spinner,
  Tooltip,
  OverlayTrigger,
} from '@openedx/paragon';
import { has } from 'lodash';
import PropTypes from 'prop-types';
import Select, { components } from 'react-select';
import { getConfig } from '@edx/frontend-platform';
import { WarningFilled } from '@openedx/paragon/icons';

import { fetchEligibleCourses } from 'features/licenses/data';
import { clearLicenseFormErrors } from 'features/licenses/data/slices';
import { findOfferingById } from 'features/licenses/data/utils';
import {
  RequestStatus, maxLabelLength, LicenseTypes,
} from 'features/shared/data/constants';
import { activeInstitutions } from 'features/institutions/data/selector';

import 'features/licenses/components/LicenseForm/index.scss';

const CustomMultiValue = (props) => {
  const { label } = props.data;

  if (label.length > maxLabelLength) {
    return (
      <OverlayTrigger
        key="top"
        placement="top"
        overlay={(
          <Tooltip>
            {label}
          </Tooltip>
        )}
      >
        <span className="custom-container-selector">
          <components.MultiValueContainer {...props} />
        </span>
      </OverlayTrigger>
    );
  }

  return (
    <components.MultiValueContainer {...props} />
  );
};

const selectorOptions = {
  courses: 'courses',
  catalogs: 'catalogs',
  offering: 'offering',
};

const optionLicenseTypes = {
  [selectorOptions.courses]: LicenseTypes.COURSES,
  [selectorOptions.catalogs]: LicenseTypes.CATALOG,
  [selectorOptions.offering]: LicenseTypes.OFFERING,
};

const getErrorText = (error) => (Array.isArray(error) ? error.join(' ') : error);

// Errors that depend on the license type and its selection; they no longer apply once the type changes.
const typeRelatedErrorKeys = ['nonFieldErrors', 'licenseTypeError', 'licenseType', 'courses', 'catalogs', 'offerings'];

export const LicenseForm = ({
  created, fields, setFields, errors,
}) => {
  const dispatch = useDispatch();
  const data = useSelector(activeInstitutions);
  const { eligibleCourses, status: courseStatus, catalogs } = useSelector(state => state.licenses);
  const { data: catalogsList, status: catalogStatus } = catalogs;
  const { data: offeringsList = [], status: offeringsStatus } = useSelector(state => state.licenses.offerings) || {};
  const licenseBeingEdited = useSelector(state => state.licenses.form.license);
  const isInstitutionSelected = !Number.isNaN(fields.institution) && fields.institution !== '';

  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedCatalogs, setSelectedCatalogs] = useState([]);
  const [optionSelection, setOptionSelection] = useState(created ? selectorOptions.courses : '');

  const showCatalogSelector = getConfig().SHOW_CATALOG_SELECTOR || false;
  const isOfferingsEnabled = getConfig().PSS_ENABLE_OFFERINGS || false;
  const isMultiCatalogSelector = getConfig().MULTI_CATALOG_SELECTOR || false;

  const isCatalogOption = optionSelection === selectorOptions.catalogs;
  // The offerings selector is shown when Offering is chosen on create, or when editing an Offering license.
  const isOfferingOption = created
    ? optionSelection === selectorOptions.offering
    : fields.licenseType === LicenseTypes.OFFERING;
  const selectedOffering = findOfferingById(offeringsList, fields.offerings?.[0]) || null;
  const hasSelectionErrors = (has(errors, 'courses') && has(errors.courses, 'id'))
    || has(errors, 'catalogs') || has(errors, 'offerings');
  // An Offering license only shows the Programs selector, also on edit (even if it still has catalogs).
  const showCatalogsLabel = !created && fields.licenseType === LicenseTypes.CATALOG;
  const hasCatalogSelected = !isOfferingOption && (selectedCatalogs.length > 0 || isCatalogOption);
  // Catalog licenses take the catalog name; the other types keep the name typed by the user.
  const disableLicenseNameInput = created && !isMultiCatalogSelector && isCatalogOption;
  const isNameFromCatalog = disableLicenseNameInput && selectedCatalogs.length > 0;

  const handleInputChange = (e) => {
    setFields({
      ...fields,
      [e.target.name]: e.target.value,
    });
  };

  const handleOptionChange = (option) => {
    if (!optionLicenseTypes[option]) { return; }

    setSelectedCourses([]);
    setSelectedCatalogs([]);
    dispatch(clearLicenseFormErrors(typeRelatedErrorKeys));
    setFields({
      ...fields,
      courses: [],
      catalogs: [],
      offerings: [],
      licenseType: optionLicenseTypes[option],
      ...(isNameFromCatalog && { licenseName: '' }),
    });
    setOptionSelection(option);
  };

  const handleSelectCourseChange = (selected) => {
    setFields({
      ...fields,
      courses: selected.map(course => (course.value)),
    });
  };

  const handleFetchEligibleCourses = () => {
    const params = {};

    if (!created) {
      params.license_id = licenseBeingEdited.id;
    } else if (isInstitutionSelected) {
      params.institution_id = fields.institution;
    } else {
      return;
    }

    dispatch(fetchEligibleCourses(params));
  };

  useEffect(() => {
    handleFetchEligibleCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields.institution, created]);

  useEffect(() => {
    const filteredCourses = eligibleCourses.filter(course => fields.courses.includes(course.value));
    const filteredCatalogs = catalogsList.filter(catalog => fields.catalogs.includes(catalog.value));

    setSelectedCourses(filteredCourses);
    setSelectedCatalogs(filteredCatalogs);
  }, [fields.courses, fields.catalogs, eligibleCourses, catalogsList]);

  useEffect(() => {
    if (!isMultiCatalogSelector && selectedCatalogs.length > 0 && created && isCatalogOption) {
      setFields({
        ...fields,
        licenseName: selectedCatalogs[0].label,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCatalogs, created, isMultiCatalogSelector, isCatalogOption]);

  return (
    <>
      {has(errors, 'nonFieldErrors')
        && (
          <Form.Group>
            <PageBanner
              variant="warning"
            >
              <Icon src={WarningFilled} className="mr-2" /> {errors.nonFieldErrors}
            </PageBanner>
          </Form.Group>
        )}
      {(has(errors, 'licenseTypeError') || has(errors, 'licenseType'))
        && (
          <Form.Group>
            <PageBanner variant="warning">
              <Icon src={WarningFilled} className="mr-2" />
              {getErrorText(errors.licenseTypeError || errors.licenseType)}
            </PageBanner>
          </Form.Group>
        )}
      <Form.Group isInvalid={has(errors, 'licenseName')}>
        <Form.Label>License Name</Form.Label>
        <Form.Control
          name="licenseName"
          maxLength="255"
          value={fields.licenseName}
          onChange={handleInputChange}
          disabled={disableLicenseNameInput}
        />
        {errors.licenseName && <Form.Control.Feedback type="invalid">{errors.licenseName}</Form.Control.Feedback>}
      </Form.Group>
      {created
        && (
          <Form.Group>
            <Form.Control
              name="institution"
              floatingLabel="Institution"
              as="select"
              required
              isInvalid={has(errors, 'institution') && has(errors.institution, 'id')}
              onChange={handleInputChange}
              data-testid="institution-select"
            >
              <option value="">Choose...</option>
              {data.map(institution => <option key={`institution-${institution.id}`} value={institution.id}> {institution.name} </option>)}
            </Form.Control>
            {errors.institution && errors.institution.id && <Form.Control.Feedback type="invalid">{errors.institution.id}</Form.Control.Feedback>}
          </Form.Group>
        )}
      {(isInstitutionSelected || licenseBeingEdited.id)
        && (
          <>
            {
              (created && (showCatalogSelector || isOfferingsEnabled)) && (
                <Form.Group>
                  <Form.RadioSet
                    name="option-selector"
                    onChange={(e) => handleOptionChange(e.target.value)}
                    defaultValue={optionSelection}
                    isInline
                  >
                    <Form.Radio value={selectorOptions.courses}>Master Courses</Form.Radio>
                    {showCatalogSelector && (
                      <Form.Radio value={selectorOptions.catalogs}>Catalogs</Form.Radio>
                    )}
                    {isOfferingsEnabled && (
                      <Form.Radio value={selectorOptions.offering}>Programs</Form.Radio>
                    )}
                  </Form.RadioSet>
                </Form.Group>
              )
            }
            <Form.Group
              isInvalid={hasSelectionErrors}
              className="mb-3 mr-2"
            >
              {courseStatus !== RequestStatus.IN_PROGRESS || catalogStatus !== RequestStatus.IN_PROGRESS
                ? (
                  <>
                    {!created && fields.licenseType === LicenseTypes.COURSES && (
                      <Form.Label>Master Courses</Form.Label>
                    )}
                    {(selectedCourses.length > 0 || optionSelection === selectorOptions.courses) && (
                      <Select
                        isMulti
                        options={eligibleCourses}
                        value={selectedCourses}
                        name="courses"
                        className="basic-multi-select mb-3"
                        placeholder="Select Master Courses..."
                        maxMenuHeight={licenseBeingEdited.id ? 150 : 200}
                        onChange={handleSelectCourseChange}
                        components={{ MultiValueContainer: CustomMultiValue }}
                      />
                    )}
                    {isOfferingOption && (
                      offeringsStatus === RequestStatus.IN_PROGRESS
                        ? <Spinner animation="border" className="mie-3" screenReaderText="loading offerings" />
                        : (
                          <>
                            {!created && <Form.Label htmlFor="offering-select">Programs</Form.Label>}
                            <Select
                              inputId="offering-select"
                              options={offeringsList}
                              value={selectedOffering}
                              name="offerings"
                              className="basic-multi-select mb-3"
                              placeholder="Select Program..."
                              onChange={option => setFields({ ...fields, offerings: option ? [option.value] : [] })}
                            />
                            {offeringsStatus === RequestStatus.FAILED && (
                              <Form.Control.Feedback type="invalid">
                                Offerings could not be loaded. Please try again later.
                              </Form.Control.Feedback>
                            )}
                          </>
                        )
                    )}
                    {showCatalogsLabel && (
                      <Form.Label>Catalogs</Form.Label>
                    )}
                    {hasCatalogSelected && (
                      <Select
                        isMulti={isMultiCatalogSelector}
                        options={catalogsList}
                        value={selectedCatalogs}
                        name="catalogs"
                        className="basic-multi-select"
                        placeholder="Select Catalog"
                        onChange={option => setFields({
                          ...fields,
                          catalogs: isMultiCatalogSelector ? option.map(catalog => (catalog.value)) : [option.value],
                        })}
                        components={{ MultiValueContainer: CustomMultiValue }}
                      />
                    )}
                  </>
                )
                : (
                  <Spinner animation="border" className="mie-3" screenReaderText="loading" />
                )}
              {errors.courses && errors.courses.id && <Form.Control.Feedback type="invalid">{errors.courses.id}</Form.Control.Feedback>}
              {errors.catalogs && (
                <Form.Control.Feedback type="invalid">
                  {getErrorText(errors.catalogs.id || errors.catalogs)}
                </Form.Control.Feedback>
              )}
              {errors.offerings && (
                <Form.Control.Feedback type="invalid">
                  {getErrorText(errors.offerings.id || errors.offerings)}
                </Form.Control.Feedback>
              )}
            </Form.Group>
          </>
        )}
      <br />
      {created
        && (
          <Form.Group>
            <Form.Control
              name="courseAccessDuration"
              floatingLabel="Course access duration"
              value={fields.courseAccessDuration}
              onChange={handleInputChange}
            />
            {errors.courseAccessDuration && <Form.Control.Feedback type="invalid">{errors.courseAccessDuration}</Form.Control.Feedback>}
          </Form.Group>
        )}
      <Form.Group>
        <Form.Control
          as="select"
          name="status"
          floatingLabel="Status"
          value={fields.status}
          isInvalid={Object.prototype.hasOwnProperty.call(errors, 'status')}
          onChange={handleInputChange}
        >
          <option value="active">active</option>
          <option value="disabled">disabled</option>
        </Form.Control>
        {errors.status && <Form.Control.Feedback type="invalid">{errors.status}</Form.Control.Feedback>}
      </Form.Group>
      <br />
    </>
  );
};

LicenseForm.propTypes = {
  created: PropTypes.bool.isRequired,
  fields: PropTypes.shape({
    licenseName: PropTypes.string,
    institution: PropTypes.string,
    courses: PropTypes.instanceOf(Array),
    courseAccessDuration: PropTypes.number,
    status: PropTypes.string,
    catalogs: PropTypes.instanceOf(Array),
    licenseType: PropTypes.string,
    offerings: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
  }).isRequired,
  setFields: PropTypes.func.isRequired,
  errors: PropTypes.shape({
    licenseName: PropTypes.string,
    institution: PropTypes.shape({
      id: PropTypes.string,
    }),
    courses: PropTypes.shape({
      id: PropTypes.string,
    }),
    courseAccessDuration: PropTypes.number,
    status: PropTypes.string,
    nonFieldErrors: PropTypes.string,
    licenseTypeError: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    licenseType: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    catalogs: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.arrayOf(PropTypes.string),
      PropTypes.shape({ id: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]) }),
    ]),
    offerings: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.arrayOf(PropTypes.string),
      PropTypes.shape({ id: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]) }),
    ]),
  }).isRequired,
};

CustomMultiValue.propTypes = {
  data: PropTypes.shape({
    label: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
  }).isRequired,
};
