import { react } from '@storyverse/eslint-config';
export default [...react('web'), { ignores: ['public/mockServiceWorker.js'] }];
