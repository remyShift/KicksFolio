/** Reads a picture of the device, or downloads it. */
export type ReadPicture = (address: string) => Promise<ArrayBuffer>;
