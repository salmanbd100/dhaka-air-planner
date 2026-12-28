export const en = {
	title: 'Dhaka Air Planner',
	tagline: 'Hourly air quality for Dhaka and the best times to go outside.',
	description: 'Hourly air quality for Dhaka, with the best times to go outside.',
	language: 'Language',
	profileLabel: 'Advice for',
	profiles: {
		general: 'General',
		child: 'Child or elderly',
		asthma: 'Asthma',
		outdoor: 'Outdoor worker'
	},
	levels: { ok: 'OK to go out', care: 'Take care', stay: 'Stay in' },
	outdoorStay: 'Protect yourself',
	categories: {
		good: 'Good',
		moderate: 'Moderate',
		'unhealthy-sensitive': 'Unhealthy for sensitive groups',
		unhealthy: 'Unhealthy',
		'very-unhealthy': 'Very unhealthy',
		hazardous: 'Hazardous'
	},
	advice: {
		general: {
			good: 'A good time to be outside and to open the windows.',
			moderate: 'Fine for most people; if you are very sensitive, ease off long hard exercise.',
			'unhealthy-sensitive':
				'Fine for most people. Children, older people and anyone with asthma should cut back on time outdoors.',
			unhealthy: 'Limit exercise outdoors and consider a well-fitted mask.',
			'very-unhealthy': 'Avoid going out, keep windows closed and wear a mask if you must.',
			hazardous: 'Stay indoors if you can, with windows closed.'
		},
		child: {
			good: 'A good time to play or walk outside.',
			moderate: 'Fine to be outside; take breaks during active play.',
			'unhealthy-sensitive': 'Keep outdoor play short and choose quiet activities.',
			unhealthy: 'Stay indoors today, with windows closed.',
			'very-unhealthy': 'Stay indoors. If you must go out, keep it short and wear a mask.',
			hazardous: 'Stay indoors with windows closed. Do not go out unless you have to.'
		},
		asthma: {
			good: 'A good time to be outside.',
			moderate: 'Fine for most; keep your inhaler with you if you are very sensitive.',
			'unhealthy-sensitive': 'Cut back on time outdoors and keep your inhaler with you.',
			unhealthy: 'Stay indoors and follow your asthma plan.',
			'very-unhealthy': 'Stay indoors with windows closed and follow your asthma plan.',
			hazardous: 'Do not go out unless you have to. Follow your asthma plan.'
		},
		outdoor: {
			good: 'A good time for outdoor work.',
			moderate: 'Fine to work outside; take your usual breaks.',
			'unhealthy-sensitive': 'Take more breaks and wear a well-fitted mask for heavy work.',
			unhealthy: 'Wear a well-fitted mask, take breaks indoors and shorten shifts if you can.',
			'very-unhealthy': 'Wear a well-fitted mask, cut heavy work and shorten shifts.',
			hazardous: 'Postpone outdoor work if you can; otherwise wear a mask and keep it short.'
		}
	},
	aiLabel: 'Written by AI from this data.',
	shareImage: 'Share image',
	saveImage: 'Save image',
	shareGeneral: 'The image shows the General advice, not your selected profile.',
	shareFailed: 'Could not share the image. Please try again.',
	latest: 'Latest reading',
	dhakaTime: 'Dhaka time',
	fullStop: '.',
	sourceOpenAq: 'Median of low-cost sensors around Dhaka, via OpenAQ.',
	sourceOpenMeteo: 'A modelled estimate from Open-Meteo, not a measurement.',
	indicative: 'AQI is indicative: it applies the US EPA 24-hour scale to one hour.',
	outdated: 'Data may be outdated: the latest reading is more than 6 hours old.',
	savedCopy: 'Could not get the latest data, so this is an earlier copy.',
	unavailable: 'Air quality data is not available right now. Please try again later.',
	loading: 'Loading air quality data…',
	trend: 'Trend',
	range24h: '24 hours',
	range7d: '7 days',
	viewChart: 'View as chart',
	viewTable: 'View as table',
	category: 'Category',
	bestTime: 'Best time to go out',
	heatmapIntro: 'Average PM2.5 by weekday and hour (Dhaka time) over the last 30 days.',
	hour: 'Hour',
	noData: 'no data',
	blankCell: 'Blank: not enough data',
	trendSummary: (low: string, lowAt: string, high: string, highAt: string) =>
		`PM2.5 ranged from ${low} µg/m³ (${lowAt}) to ${high} µg/m³ (${highAt}).`,
	heatmapSummary: (
		best: { day: string; hour: string; value: string },
		worst: { day: string; hour: string; value: string }
	) =>
		`Usually cleanest on ${best.day} at ${best.hour} (${best.value} µg/m³) and most polluted on ${worst.day} at ${worst.hour} (${worst.value} µg/m³).`,
	noHistory: 'Not enough history yet to compare hours.',
	days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
	daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
	disclaimer: 'General guidance, not medical advice.',
	dataLabel: 'Data:',
	openAqCredit: '(AirGradient sensors; CC BY 4.0 and US Public Domain)',
	and: 'and',
	openMeteoCredit: '(CAMS model data, CC BY 4.0).'
};

export type Dictionary = typeof en;
