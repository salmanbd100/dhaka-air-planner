import { HeatmapChart, LineChart } from 'echarts/charts';
import {
	GridComponent,
	MarkAreaComponent,
	TooltipComponent,
	VisualMapComponent
} from 'echarts/components';
import { use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';

use([
	LineChart,
	HeatmapChart,
	GridComponent,
	MarkAreaComponent,
	TooltipComponent,
	VisualMapComponent,
	SVGRenderer
]);

export { init } from 'echarts/core';
