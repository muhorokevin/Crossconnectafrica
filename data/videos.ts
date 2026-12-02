// Short service videos shown on the home page ("See us in action") and in the gallery.
// Files live in public/videos (720x1280 web MP4 + a cover frame).

export type VideoService = 'team' | 'first_aid' | 'fire' | 'assessment';

export interface ServiceVideo {
  id: string;
  title: string;
  subtitle: string;
  service: VideoService;
  duration: string;
  src: string;
  poster: string;
  // Programme to preselect on the quote page
  programId: string;
}

export const VIDEO_SERVICES: { id: VideoService | 'all'; label: string }[] = [
  { id: 'all', label: 'All videos' },
  { id: 'team', label: 'Team building' },
  { id: 'first_aid', label: 'First aid & CPR' },
  { id: 'fire', label: 'Fire & gas safety' },
  { id: 'assessment', label: 'Site checks' }
];

export const SERVICE_LABEL: Record<VideoService, string> = {
  team: 'Team building',
  first_aid: 'First aid & CPR',
  fire: 'Fire & gas safety',
  assessment: 'Site check'
};

export const SERVICE_VIDEOS: ServiceVideo[] = [
  {
    id: 'unaitas-sacco-team-day',
    title: 'Unaitas Sacco Mlolongo team building',
    subtitle: 'Mlolongo branch staff, 22 November',
    service: 'team',
    duration: '0:57',
    src: '/videos/unaitas-sacco-team-day.mp4',
    poster: '/videos/unaitas-sacco-team-day.jpg',
    programId: 'tb_corporate_fullday'
  },
  {
    id: 'unaitas-ndunyu-lessons',
    title: 'What the games taught Unaitas Sacco Ndunyu',
    subtitle: 'Trust, coordination and never giving up',
    service: 'team',
    duration: '1:40',
    src: '/videos/unaitas-ndunyu-lessons.mp4',
    poster: '/videos/unaitas-ndunyu-lessons.jpg',
    programId: 'tb_corporate_fullday'
  },
  {
    id: 'unaitas-ndunyu-team-day',
    title: 'Unaitas Sacco Ndunyu team day',
    subtitle: 'Games, training and time to unwind at Mimosa Park',
    service: 'team',
    duration: '1:15',
    src: '/videos/unaitas-ndunyu-team-day.mp4',
    poster: '/videos/unaitas-ndunyu-team-day.jpg',
    programId: 'tb_corporate_fullday'
  },
  {
    id: 'cpr-what-would-you-do',
    title: 'Someone collapses. What do you do first?',
    subtitle: 'A one-minute CPR lesson',
    service: 'first_aid',
    duration: '1:07',
    src: '/videos/cpr-what-would-you-do.mp4',
    poster: '/videos/cpr-what-would-you-do.jpg',
    programId: 'first_aid'
  },
  {
    id: 'fire-safety-schools',
    title: 'Fire safety in schools',
    subtitle: 'Why every school needs a fire plan',
    service: 'fire',
    duration: '1:23',
    src: '/videos/fire-safety-schools.mp4',
    poster: '/videos/fire-safety-schools.jpg',
    programId: 'fire_safety_training'
  },
  {
    id: 'little-lions-team-day',
    title: 'Little Lions School team day',
    subtitle: 'Githegi Bay & Boat Club, Ruiru',
    service: 'team',
    duration: '1:02',
    src: '/videos/little-lions-team-day.mp4',
    poster: '/videos/little-lions-team-day.jpg',
    programId: 'tb_corporate_fullday'
  },
  {
    id: 'nyama-site-assessment',
    title: 'Getting a restaurant ready',
    subtitle: 'A pre-training site check',
    service: 'assessment',
    duration: '0:48',
    src: '/videos/nyama-site-assessment.mp4',
    poster: '/videos/nyama-site-assessment.jpg',
    programId: 'readiness_assessment'
  },
  {
    id: 'cpr-women',
    title: 'Women are less likely to get CPR',
    subtitle: 'What bystanders need to know',
    service: 'first_aid',
    duration: '1:31',
    src: '/videos/cpr-women.mp4',
    poster: '/videos/cpr-women.jpg',
    programId: 'first_aid'
  },
  {
    id: 'sheen-cleaners-team-day',
    title: 'Sheen Cleaners team building',
    subtitle: 'An outdoor staff team day',
    service: 'team',
    duration: '0:54',
    src: '/videos/sheen-cleaners-team-day.mp4',
    poster: '/videos/sheen-cleaners-team-day.jpg',
    programId: 'tb_corporate_fullday'
  },
  {
    id: 'gas-safety-work',
    title: 'Smell gas at work? Do this first',
    subtitle: 'Gas leak safety for staff',
    service: 'fire',
    duration: '1:11',
    src: '/videos/gas-safety-work.mp4',
    poster: '/videos/gas-safety-work.jpg',
    programId: 'fire_safety_training'
  }
];
