export const allCategories = [
	'Agentic Workflows',
	'Angular',
	'Architecture',
	'AWS',
	'DevOps',
	'Engineering Leadership',
	'GraphQL',
	'JavaScript',
	'Microservices',
	'Node.js',
	'Open Source',
	'Project Management',
	'Ruby on Rails',
	'ReactJS',
	'REST',
	'Serverless',
	'TypeScript',
] as const;

export type Category = (typeof allCategories)[number];

export const categorySlug = (category: Category) =>
	category.toLowerCase().replaceAll('.', '').replaceAll(' ', '-');
