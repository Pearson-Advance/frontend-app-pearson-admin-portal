import { findOfferingById } from 'features/licenses/data/utils';

describe('findOfferingById', () => {
  const offeringsList = [
    { value: 7, label: 'Cloud Program' },
    { value: 8, label: 'Data Program' },
  ];

  test('finds the offering by a numeric id', () => {
    expect(findOfferingById(offeringsList, 8)).toEqual({ value: 8, label: 'Data Program' });
  });

  test('finds the offering by a string id', () => {
    expect(findOfferingById(offeringsList, '7')).toEqual({ value: 7, label: 'Cloud Program' });
  });

  test('returns undefined when the id is missing or not found', () => {
    expect(findOfferingById(offeringsList, 99)).toBeUndefined();
    expect(findOfferingById(offeringsList, undefined)).toBeUndefined();
    expect(findOfferingById(undefined, 7)).toBeUndefined();
  });
});
