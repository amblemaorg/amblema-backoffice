import { Testimonial } from './testimonial.model';

export interface CoordinatorPage {
    backgroundImage: string;
    title: string;
    description: string;
    testimonials: Testimonial[];
    steps: string[];
}

export interface WebCoordinator {
    coordinatorPage: CoordinatorPage;
}
