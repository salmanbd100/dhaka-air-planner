import type { CardContent } from './content';

const SIZE = 1080;
const MARGIN = 70;
const WIDTH = SIZE - 2 * MARGIN;
const INK = '#18181b';
const MUTED = '#52525b';
// Bangla has marks above and below the line, so lines need more room than Latin text.
const LINE = 1.4;

export function wrap(text: string, maxWidth: number, measure: (text: string) => number): string[] {
	const lines: string[] = [];
	for (const word of text.split(' ')) {
		const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
		if (lines.length && measure(longer) <= maxWidth) lines[lines.length - 1] = longer;
		else lines.push(word);
	}
	return lines;
}

function draw(ctx: CanvasRenderingContext2D, card: CardContent) {
	const setFont = (size: number, weight = 400) => {
		ctx.font = `${weight} ${size}px system-ui, sans-serif`;
	};
	const measure = (text: string) => ctx.measureText(text).width;

	/** Sets the largest font at which the text fits the box, and returns its lines. */
	const fit = (text: string, weight: number, from: number, to: number, height: number) => {
		for (let size = from; ; size -= 2) {
			setFont(size, weight);
			const lines = wrap(text, WIDTH, measure);
			const fits = lines.length * size * LINE <= height && lines.every((l) => measure(l) <= WIDTH);
			if (fits || size <= to) return { lines, size };
		}
	};
	const lines = (text: string[], top: number, size: number) =>
		text.forEach((line, i) => ctx.fillText(line, MARGIN, top + size + i * size * LINE));

	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, SIZE, SIZE);

	ctx.fillStyle = INK;
	setFont(44, 600);
	ctx.fillText(card.title, MARGIN, 88);
	ctx.fillStyle = MUTED;
	setFont(32);
	ctx.fillText(card.date, MARGIN, 138);

	ctx.fillStyle = card.colour;
	ctx.fillRect(0, 175, SIZE, 385);
	ctx.fillStyle = card.ink;
	setFont(180, 700);
	ctx.fillText(card.aqi, MARGIN, 355);
	const aqiWidth = measure(card.aqi);
	setFont(48, 600);
	ctx.fillText('AQI', MARGIN + aqiWidth + 24, 355);
	const category = fit(card.category, 600, 56, 32, 56 * LINE);
	ctx.fillText(category.lines[0], MARGIN, 450);
	setFont(38);
	ctx.fillText(card.pm25, MARGIN, 520);

	ctx.fillStyle = MUTED;
	setFont(22);
	const notes = wrap(card.notes.join(' '), WIDTH, measure);
	const notesTop = 975 - notes.length * 22 * LINE;
	lines(notes, notesTop, 22);
	ctx.fillStyle = INK;
	setFont(34, 600);
	ctx.fillText(card.host, MARGIN, 1035);

	setFont(56, 700);
	ctx.fillText(card.verdict, MARGIN, 645);
	const adviceTop = 670;
	const advice = fit(card.advice, 400, 44, 26, notesTop - adviceTop - 20);
	lines(advice.lines, adviceTop, advice.size);
}

export function renderCard(card: CardContent): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SIZE;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Canvas is not available');
	draw(ctx, card);
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Could not make the image'))),
			'image/png'
		)
	);
}
