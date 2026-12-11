/**
 * Find an offering option by its id.
 * Ids are compared as strings because the API and the form may hold them as numbers or strings.
 * @param {Array<{value: (number|string), label: string}>} offeringsList - The offering options.
 * @param {(number|string)} offeringId - The id of the offering to find.
 * @returns {({value: (number|string), label: string}|undefined)} - The matching offering, if any.
 */
export const findOfferingById = (offeringsList, offeringId) => (
  (offeringsList || []).find((offering) => String(offering.value) === String(offeringId))
);
