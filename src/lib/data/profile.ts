export interface Publication {
	title: string;
	venue: string;
	year: number;
	url?: string;
}

export interface TeachingExperience {
	course: string;
	term: string;
	role?: string;
}

export interface ProfileData {
	name: string;
	headline: string;
	institution: string;
	department: string;
	advisor: {
		name: string;
		url: string;
	};
	about: readonly string[];
	researchInterests: readonly string[];
	publications: readonly Publication[];
	teaching: readonly TeachingExperience[];
	githubUrl: string;
}

export const profile: ProfileData = {
	name: 'Jack Kingham',
	headline: 'PhD Student & Security Researcher',
	institution: 'Colorado School of Mines',
	department: 'Department of Computer Science',
	advisor: {
		name: 'Dr. Kelsey Fulton',
		url: 'https://kfulton121.github.io/'
	},
	about: [
		"Currently I'm a computer science PhD student at Colorado School of Mines, advised by Dr. Kelsey Fulton.",
		"I'm very interested in how developers interact with security; investigating the threats they face, choices they make, and the code they write."
	],
	researchInterests: [
		'Human Factors in Security',
		'Developer Security Practices',
		'Secure Software Engineering',
		'Systems Programming & Rust'
	],
	publications: [],
	teaching: [],
	githubUrl: 'https://github.com/wowjack'
};
