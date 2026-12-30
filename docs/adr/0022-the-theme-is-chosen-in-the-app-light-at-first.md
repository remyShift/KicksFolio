# The theme is chosen in the app, light at first

The app followed the theme of the phone, and nothing in it could change that. It now starts in light, whatever the phone says, and the settings switch between light and dark. The choice is a preference of the device, like the language (ADR 0014).

## Considered Options

- **A third choice, "like the phone":** not for now. It was the old behaviour, and the owner asked for a light app that can be made dark.
- **Light only:** rejected. Every color already has its value in dark (ADR 0011).

## Consequences

- `app.json` keeps `userInterfaceStyle` on `automatic`: the native side has to allow both for the choice to apply.
- The app and the phone can now be in two different themes, so the app colors the status bar itself. An app built with the SDK of iOS 27 can only do it from its screens: `app.json` sets `UIViewControllerBasedStatusBarAppearance`, and `RootStack` gives the color.
