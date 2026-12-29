# Photos are shrunk on the phone, and sent before the item

A photo of a phone weighs several megabytes, and the host of the server refuses a request over 4.5. The phone makes every picture smaller as it is picked: 1,200 pixels at most, 800 when it is cropped, with `react-native-image-crop-picker`, which crops and shrinks in one step (`src/platform/pick-pictures.ts`). Each one is then sent alone, and the item names the ids it received. An item has three photos at most.

## Consequences

- The original of a photo picked in the library stays there. That of a photo taken from the app is not kept in it. A larger size later would only be for new photos.
- A photo that no item took is removed a day later, at the next photo of its owner.
- The server still checks the type and the size of what it receives, 2 MB at most: it does not trust the phone.
- `react-native-image-crop-picker` is native code, so the app cannot run in Expo Go. `expo-image-picker` stays, only to ask for the permissions.
