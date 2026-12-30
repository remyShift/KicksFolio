# How the app shows things is kept on the phone

The language, the unit of the sizes, the currency, the display (cards or list) and the theme are preferences of the device, not of the account. They live in `src/platform/preferences/`, in a Zustand store saved on the phone, and the server does not keep them: the size of an item travels in both units and a price in dollars (ADR 0003), so each phone shows them its own way. The first time, the language is the one of the phone, and the unit and the currency follow it: EU and euros in French, US and dollars otherwise. They are then stored, so that changing the language later does not change them.

## Consequences

- The size of a profile is the exception: the server keeps it in one unit, with the name of that unit, and the app converts it.
- The preferences work before signing in, for a visitor who opens a share link too.
- They do not follow an account to another phone.
- The server only learns the language of a device, with its requests and when it registers for notifications, to write an email, a notification or a page in it.
