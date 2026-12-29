export interface ShowcaseProject {
	slug: string;
	title: string;
	summary: string;
	description: string;
	repoUrl: string;
	runnerPath: string;
	tags: readonly string[];
}

export const showcases: readonly ShowcaseProject[] = [
	{
		slug: 'bevy_boids',
		title: 'Boids Flocking Simulation',
		summary: 'Emergent 2D flocking behavior driven by separation, alignment, and cohesion rules.',
		description:
			'Real-time flocking simulation written in Rust with the Bevy game engine and compiled to WebAssembly.',
		repoUrl: 'https://github.com/wowjack/bevyboids',
		runnerPath: '/wasm/bevy_boids/index.html',
		tags: ['Rust', 'Bevy', 'WebAssembly', 'Simulation']
	},
	{
		slug: 'pathfinding',
		title: 'A* Pathfinding',
		summary: 'Interactive grid-based A* search and obstacle navigation visualizer.',
		description:
			'Visual demonstration of the A* pathfinding algorithm implemented in Rust using Bevy and running in the browser via WebAssembly.',
		repoUrl: 'https://github.com/wowjack/Pathfinding',
		runnerPath: '/wasm/pathfinding/index.html',
		tags: ['Rust', 'Bevy', 'WebAssembly', 'Algorithms']
	},
	{
		slug: 'mandelbrot',
		title: 'Mandelbrot Set Explorer',
		summary: 'Interactive fractal renderer for exploring the Mandelbrot set in the browser.',
		description:
			'Mandelbrot fractal visualization built with Rust and Bevy, compiled to WebAssembly for interactive browser exploration.',
		repoUrl: 'https://github.com/wowjack/mandelbrot_bevy',
		runnerPath: '/wasm/mandelbrot/index.html',
		tags: ['Rust', 'Bevy', 'WebAssembly', 'Fractals']
	}
];

export function getShowcaseBySlug(slug: string): ShowcaseProject | undefined {
	return showcases.find((item) => item.slug === slug);
}
