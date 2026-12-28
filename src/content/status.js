// What I'm doing right now, in one place. Home, Work, About and /now all read
// from here, so when the internship starts (or ends) this is the only file to edit.
//
// state: 'incoming' | 'current' | 'past'

export const status = {
    asOf: '2026-12-28',
    next: {
        state: 'incoming',
        role: 'Software Engineering Intern',
        org: 'Dassault Systèmes SOLIDWORKS',
        place: 'Waltham, MA',
        when: 'Jan – Apr 2027',
        // Shown as written. Nothing here about what the work will be: it hasn't started.
        line: 'Joining Dassault Systèmes SOLIDWORKS as a Software Engineering Intern this winter.',
    },
    // Ongoing work, by slug in src/content/projects.js.
    current: ['arch-lab', 'ml4ed', 'robotics'],
};

export const statusLabel = {
    incoming: 'Incoming',
    current: 'Now',
    past: 'Past',
};
