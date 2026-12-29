/** Points per second. */
const FLICK = 500;

/** Where a row is once the finger moved: between closed (0) and open (`-openWidth`). */
export function follow(start: number, moved: number, openWidth: number) {
	'worklet';
	return Math.min(0, Math.max(-openWidth, start + moved));
}

/** Whether a row let go at `position` opens, or closes. */
export function staysOpen(position: number, speed: number, openWidth: number) {
	'worklet';
	if (Math.abs(speed) > FLICK) return speed < 0;
	return position < -openWidth / 2;
}
