import React from 'react';
import { useSelector } from 'react-redux';
import { renderWithProviders } from 'test-utils';
import { getConfig } from '@edx/frontend-platform';

import { LicenseForm } from 'features/licenses/components/LicenseForm';
import { fireEvent, waitFor } from '@testing-library/react';
import { LicenseTypes } from 'features/shared/data/constants';

jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

jest.mock('@edx/frontend-platform', () => ({
  getConfig: jest.fn(() => ({
    SHOW_CATALOG_SELECTOR: true,
  })),
}));

jest.mock('react-select', () => function reactSelect({ options, currentValue, onChange }) {
  function handleChange(event) {
    const currentOption = options.find(
      (option) => String(option.value) === event.currentTarget.value,
    );
    onChange(currentOption);
  }

  return (
    <select data-testid="select" value={currentValue} onChange={handleChange}>
      {options.map(({ label, value }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
});

const mockStore = {
  institutions: {
    data: [{
      id: 1,
      name: 'Institution 1',
      active: true,
    }],
  },
  licenses: {
    eligibleCourses: [{
      value: 'coursev1',
      label: 'master course v1',
    }],
    form: {
      license: {
        id: 5,
        courses: [
          'master course',
        ],
      },
    },
    catalogs: {
      data: [
        {
          value: '123',
          label: 'full catalog',
        },
        {
          value: '111',
          label: 'demo catalog',
        },
      ],
    },
    offerings: {
      data: [
        { value: 7, label: 'Cyber Security Program' },
        { value: 8, label: 'Data Science Program' },
      ],
      status: 'successful',
    },
  },
};

const initialFormValues = {
  licenseName: '',
  institution: '',
  courses: [],
  status: 'active',
  courseAccessDuration: 180,
  catalogs: [],
};

describe('LicenseForm component', () => {
  test('Should render form fields', async () => {
    const { getByText } = renderWithProviders(
      <LicenseForm
        created
        errors={{}}
        setFields={() => {}}
        fields={initialFormValues}
      />,
      { preloadedState: mockStore },
    );

    const institutionSelector = getByText('Institution');
    const institutionOption = getByText('Institution 1');

    expect(getByText('License Name')).toBeInTheDocument();
    expect(institutionSelector).toBeInTheDocument();
    expect(institutionOption).toBeInTheDocument();

    fireEvent.click(institutionSelector);

    await waitFor(() => {
      expect(institutionOption).toBeInTheDocument();
      expect(getByText('master course v1')).toBeInTheDocument();
    });

    expect(getByText('Course access duration')).toBeInTheDocument();
    expect(getByText('Status')).toBeInTheDocument();

    const catalogSelector = getByText('Catalogs');
    const courseSelector = getByText('Master Courses');

    expect(catalogSelector).toBeInTheDocument();
    expect(courseSelector).toBeInTheDocument();

    fireEvent.click(catalogSelector);
    expect(getByText('full catalog')).toBeInTheDocument();
  });

  test('Edit mode', () => {
    const formValues = {
      licenseName: 'Demo License',
      institution: '2',
      courses: ['coursev1'],
      status: 'active',
      courseAccessDuration: 180,
      catalogs: [],
      licenseType: LicenseTypes.COURSES,
    };

    const { getByText, getByDisplayValue } = renderWithProviders(
      <LicenseForm
        created={false}
        errors={{}}
        setFields={() => {}}
        fields={formValues}
      />,
      { preloadedState: mockStore },
    );

    expect(getByText('License Name')).toBeInTheDocument();
    expect(getByDisplayValue('Demo License')).toBeInTheDocument();

    // Ensure that the selected course is displayed
    expect(getByText('Master Courses')).toBeInTheDocument();
    expect(getByText('master course v1')).toBeInTheDocument();
  });

  test('Edit mode with catalog', () => {
    const formValues = {
      licenseName: 'Demo License',
      institution: '2',
      courses: [],
      status: 'active',
      courseAccessDuration: 180,
      catalogs: ['123'],
      licenseType: LicenseTypes.CATALOG,
    };

    const { getByText } = renderWithProviders(
      <LicenseForm
        created={false}
        errors={{}}
        setFields={() => {}}
        fields={formValues}
      />,
      { preloadedState: mockStore },
    );

    // Ensure that the selected catalog is displayed
    expect(getByText('Catalogs')).toBeInTheDocument();
    expect(getByText('full catalog')).toBeInTheDocument();
  });

  test('Disable license name field according to catalog selected', async () => {
    const { getByText, getByTestId, getByRole } = renderWithProviders(
      <LicenseForm
        created
        errors={{}}
        setFields={() => {}}
        fields={initialFormValues}
      />,
      { preloadedState: mockStore },
    );

    const institutionSelector = getByText('Institution');
    const institutionOption = getByText('Institution 1');
    const licenseNameField = getByRole('textbox', { name: 'License Name' });

    expect(institutionSelector).toBeInTheDocument();
    expect(institutionOption).toBeInTheDocument();

    fireEvent.click(institutionSelector);

    await waitFor(() => {
      expect(institutionOption).toBeInTheDocument();
    });

    const catalogRadio = getByText('Catalogs');

    expect(catalogRadio).toBeInTheDocument();

    await waitFor(() => {
      fireEvent.click(catalogRadio);
    });

    fireEvent.change(getByTestId('select'), { target: { value: '123' } });

    expect(getByText('full catalog')).toBeInTheDocument();
    expect(licenseNameField).toBeDisabled();
  });

  test('Multiple catalog selector', async () => {
    getConfig.mockImplementation(() => ({
      MULTI_CATALOG_SELECTOR: true,
      SHOW_CATALOG_SELECTOR: true,
    }));

    const formValues = {
      licenseName: 'Demo License',
      institution: '2',
      courses: [],
      status: 'active',
      courseAccessDuration: 180,
      catalogs: ['123', '111'],
      licenseType: LicenseTypes.CATALOG,
    };

    const { getByText } = renderWithProviders(
      <LicenseForm
        created={false}
        errors={{}}
        setFields={() => {}}
        fields={formValues}
      />,
      { preloadedState: mockStore },
    );

    expect(getByText('Catalogs')).toBeInTheDocument();
    expect(getByText('full catalog')).toBeInTheDocument();
    expect(getByText('demo catalog')).toBeInTheDocument();
  });

  describe('Offering license', () => {
    const selectInstitution = async (getByText) => {
      fireEvent.click(getByText('Institution'));
      await waitFor(() => expect(getByText('Master Courses')).toBeInTheDocument());
    };

    test('hides the Offering option when PSS_ENABLE_OFFERINGS is disabled', async () => {
      getConfig.mockImplementation(() => ({ SHOW_CATALOG_SELECTOR: true }));

      const { getByText, queryByText } = renderWithProviders(
        <LicenseForm created errors={{}} setFields={() => {}} fields={initialFormValues} />,
        { preloadedState: mockStore },
      );

      await selectInstitution(getByText);

      expect(queryByText('Programs')).not.toBeInTheDocument();
    });

    test('shows the Offering option even when the catalog selector flag is disabled', async () => {
      getConfig.mockImplementation(() => ({ PSS_ENABLE_OFFERINGS: true }));

      const { getByText, queryByText } = renderWithProviders(
        <LicenseForm created errors={{}} setFields={() => {}} fields={initialFormValues} />,
        { preloadedState: mockStore },
      );

      await selectInstitution(getByText);

      expect(getByText('Programs')).toBeInTheDocument();
      expect(queryByText('Catalogs')).not.toBeInTheDocument();
    });

    test('selecting Offering resets the selection and shows the offerings instead of catalogs', async () => {
      getConfig.mockImplementation(() => ({ SHOW_CATALOG_SELECTOR: true, PSS_ENABLE_OFFERINGS: true }));
      const setFields = jest.fn();
      const fields = { ...initialFormValues, licenseName: 'Navy Cyber', courses: ['coursev1'] };

      const {
        getByText, getAllByText, getByTestId, getByRole, queryByText,
      } = renderWithProviders(
        <LicenseForm created errors={{}} setFields={setFields} fields={fields} />,
        { preloadedState: mockStore },
      );

      await selectInstitution(getByText);
      fireEvent.click(getByText('Programs'));

      expect(setFields).toHaveBeenCalledWith({
        ...fields,
        courses: [],
        catalogs: [],
        offerings: [],
        licenseType: LicenseTypes.OFFERING,
      });

      expect(getByText('Cyber Security Program')).toBeInTheDocument();
      expect(getByText('Data Science Program')).toBeInTheDocument();
      expect(queryByText('full catalog')).not.toBeInTheDocument();
      // Only the radio says "Programs" on create; the selector label is shown on edit only.
      expect(getAllByText('Programs')).toHaveLength(1);

      setFields.mockClear();
      fireEvent.change(getByTestId('select'), { target: { value: '8' } });

      expect(setFields).toHaveBeenCalledWith(expect.objectContaining({ offerings: [8] }));
      expect(getByRole('textbox', { name: 'License Name' })).not.toBeDisabled();
    });

    test('shows the offerings selector with the current Program when editing an Offering license', () => {
      getConfig.mockImplementation(() => ({ PSS_ENABLE_OFFERINGS: true }));
      const setFields = jest.fn();
      const fields = {
        ...initialFormValues,
        institution: '2',
        offerings: [7],
        licenseType: LicenseTypes.OFFERING,
      };

      const { getByTestId, getByText, queryByText } = renderWithProviders(
        <LicenseForm created={false} errors={{}} setFields={setFields} fields={fields} />,
        { preloadedState: mockStore },
      );

      expect(getByText('Programs')).toBeInTheDocument();
      expect(getByText('Cyber Security Program')).toBeInTheDocument();
      expect(queryByText('Catalogs')).not.toBeInTheDocument();

      fireEvent.change(getByTestId('select'), { target: { value: '8' } });

      expect(setFields).toHaveBeenCalledWith(expect.objectContaining({ offerings: [8] }));
    });

    test('clears the errors of the previous license type when the type changes', () => {
      getConfig.mockImplementation(() => ({ SHOW_CATALOG_SELECTOR: true, PSS_ENABLE_OFFERINGS: true }));
      const StatefulForm = () => {
        const [fields, setFields] = React.useState({ ...initialFormValues, institution: '1' });
        const errors = useSelector(state => state.licenses.form.errors);
        return <LicenseForm created errors={errors} setFields={setFields} fields={fields} />;
      };
      const store = {
        ...mockStore,
        licenses: {
          ...mockStore.licenses,
          form: {
            ...mockStore.licenses.form,
            errors: {
              licenseName: 'This field may not be blank.',
              courses: { id: 'Course course-v1:PX+01 is already assigned to another active license.' },
              nonFieldErrors: 'A license must have at least one course, catalog or program.',
            },
          },
        },
      };

      const { getByText, queryByText } = renderWithProviders(<StatefulForm />, { preloadedState: store });

      expect(getByText('Course course-v1:PX+01 is already assigned to another active license.')).toBeInTheDocument();

      fireEvent.click(getByText('Programs'));

      expect(queryByText('Course course-v1:PX+01 is already assigned to another active license.')).not.toBeInTheDocument();
      expect(queryByText('A license must have at least one course, catalog or program.')).not.toBeInTheDocument();
      expect(getByText('This field may not be blank.')).toBeInTheDocument();
    });

    test('displays the offerings error from the API', () => {
      const errors = {
        offerings: { id: 'The Program Cyber Security Program is already associated with another active license.' },
      };
      const fields = { ...initialFormValues, institution: '1', licenseType: LicenseTypes.OFFERING };

      const { getByText } = renderWithProviders(
        <LicenseForm created errors={errors} setFields={() => {}} fields={fields} />,
        { preloadedState: mockStore },
      );

      expect(
        getByText('The Program Cyber Security Program is already associated with another active license.'),
      ).toBeInTheDocument();
    });

    test('shows a spinner while the offerings are loading', async () => {
      getConfig.mockImplementation(() => ({ PSS_ENABLE_OFFERINGS: true }));
      const store = {
        ...mockStore,
        licenses: { ...mockStore.licenses, offerings: { data: [], status: 'in-progress' } },
      };

      const { getByText } = renderWithProviders(
        <LicenseForm created errors={{}} setFields={() => {}} fields={initialFormValues} />,
        { preloadedState: store },
      );

      await selectInstitution(getByText);
      fireEvent.click(getByText('Programs'));

      expect(getByText('loading offerings')).toBeInTheDocument();
    });

    describe('license name when switching options', () => {
      const StatefulForm = () => {
        const [fields, setFields] = React.useState({ ...initialFormValues, institution: '1' });
        return <LicenseForm created errors={{}} setFields={setFields} fields={fields} />;
      };

      const renderStatefulForm = () => {
        getConfig.mockImplementation(() => ({ SHOW_CATALOG_SELECTOR: true, PSS_ENABLE_OFFERINGS: true }));
        return renderWithProviders(<StatefulForm />, { preloadedState: mockStore });
      };

      test('keeps the name typed by the user when switching between Master Courses and Offering', () => {
        const { getByText, getByRole } = renderStatefulForm();
        const licenseName = getByRole('textbox', { name: 'License Name' });

        fireEvent.change(licenseName, { target: { name: 'licenseName', value: 'Navy Cyber' } });
        fireEvent.click(getByText('Programs'));
        expect(licenseName).toHaveValue('Navy Cyber');

        fireEvent.click(getByText('Master Courses'));
        expect(licenseName).toHaveValue('Navy Cyber');
      });

      test('keeps the typed name when going through Catalogs without choosing a catalog', () => {
        const { getByText, getByRole } = renderStatefulForm();
        const licenseName = getByRole('textbox', { name: 'License Name' });

        fireEvent.change(licenseName, { target: { name: 'licenseName', value: 'Navy Cyber' } });
        fireEvent.click(getByText('Catalogs'));
        fireEvent.click(getByText('Programs'));

        expect(licenseName).toHaveValue('Navy Cyber');
      });

      test('clears the catalog name when leaving the Catalogs option', () => {
        const { getByText, getByRole, getByTestId } = renderStatefulForm();
        const licenseName = getByRole('textbox', { name: 'License Name' });

        fireEvent.click(getByText('Catalogs'));
        fireEvent.change(getByTestId('select'), { target: { value: '123' } });
        expect(licenseName).toHaveValue('full catalog');

        fireEvent.click(getByText('Programs'));
        expect(licenseName).toHaveValue('');
        expect(licenseName).not.toBeDisabled();
      });
    });

    test('shows only the Programs selector when editing an Offering license that still has catalogs', () => {
      const fields = {
        ...initialFormValues,
        institution: '2',
        catalogs: ['123'],
        offerings: [7],
        licenseType: LicenseTypes.OFFERING,
      };

      const { getByText, queryByText, getAllByTestId } = renderWithProviders(
        <LicenseForm created={false} errors={{}} setFields={() => {}} fields={fields} />,
        { preloadedState: mockStore },
      );

      expect(getByText('Programs')).toBeInTheDocument();
      expect(getAllByTestId('select')).toHaveLength(1);
      expect(queryByText('Catalogs')).not.toBeInTheDocument();
      expect(queryByText('full catalog')).not.toBeInTheDocument();
    });

    test('displays license type and catalog errors from the API', () => {
      const errors = {
        licenseTypeError: ['A Catalog or Offering license must not have courses assigned.'],
        catalogs: { id: ['This catalog is already assigned to another active license.'] },
      };
      const fields = {
        ...initialFormValues,
        institution: '2',
        catalogs: ['123'],
        licenseType: LicenseTypes.OFFERING,
      };

      const { getByText } = renderWithProviders(
        <LicenseForm created={false} errors={errors} setFields={() => {}} fields={fields} />,
        { preloadedState: mockStore },
      );

      expect(getByText('A Catalog or Offering license must not have courses assigned.')).toBeInTheDocument();
      expect(getByText('This catalog is already assigned to another active license.')).toBeInTheDocument();
    });
  });
});
