export const FIELD_HEIGHT = 40;
export const TEXT_AREA_HEIGHT = 135;

/** From the cursor to under the field, so that the keyboard hides none of it. */
export const FIELD_MARGIN = 37;
/** The same in a form with a text area, whose cursor starts on its first line. */
export const TEXT_AREA_MARGIN = FIELD_MARGIN + TEXT_AREA_HEIGHT - FIELD_HEIGHT;
