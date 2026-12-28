import { describe, expect, it } from 'vitest';
import { wrap } from './draw';

const measure = (text: string) => text.length;

describe('wrap', () => {
	it('breaks between words at the width', () => {
		expect(wrap('one two three', 7, measure)).toEqual(['one two', 'three']);
	});

	it('keeps text that fits on one line', () => {
		expect(wrap('one two', 7, measure)).toEqual(['one two']);
	});

	it('gives a word wider than the line its own line', () => {
		expect(wrap('a enormous b', 4, measure)).toEqual(['a', 'enormous', 'b']);
	});
});
