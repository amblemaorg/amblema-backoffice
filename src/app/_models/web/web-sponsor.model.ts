import { Testimonial } from './testimonial.model';

export interface SponsorPage {
    backgroundImage: string;
    title: string;
    description: string;
    testimonials: Testimonial[];
    steps: string[];
    sponsors: SponsorList[];
}

export interface WebSponsor {
    sponsorPage: SponsorPage;
}


export interface SponsorList {
    id: string;
    name: string;
    image: string;
    webSite: string;
    position: number;
}
